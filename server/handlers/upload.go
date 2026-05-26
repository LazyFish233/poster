package handlers

import (
	"bytes"
	"fmt"
	"io"
	"net/http"
	"os"
	"path/filepath"
	"strconv"
	"strings"
	"time"

	"github.com/aliyun/alibaba-cloud-sdk-go/services/sts"
	"github.com/aliyun/aliyun-oss-go-sdk/oss"
	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"gorm.io/gorm"
	"poster-server/config"
	"poster-server/models"
)

func UploadImage(c *gin.Context) {
	userID := c.GetUint("userID")

	file, err := c.FormFile("file")
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"code": 400, "msg": "未找到文件", "data": nil})
		return
	}

	clientExt := normalizeImageExt(filepath.Ext(file.Filename))
	if !isAllowedUploadExt(clientExt) {
		c.JSON(http.StatusBadRequest, gin.H{"code": 400, "msg": "仅支持 jpg/png/gif/webp 图片", "data": nil})
		return
	}

	if err := os.MkdirAll(config.UploadDir, 0755); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"code": 500, "msg": "创建目录失败", "data": nil})
		return
	}

	src, err := file.Open()
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"code": 400, "msg": "读取文件失败", "data": nil})
		return
	}
	defer src.Close()

	data, err := readLimitedBody(src, 20<<20)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"code": 400, "msg": "读取文件失败", "data": nil})
		return
	}

	ext, err := validateImageBytes(data)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"code": 400, "msg": "无效的图片文件", "data": nil})
		return
	}

	newName := fmt.Sprintf("%s%s", uuid.New().String()[:8], ext)
	savePath := filepath.Join(config.UploadDir, newName)
	if err := os.WriteFile(savePath, data, 0644); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"code": 500, "msg": "保存文件失败", "data": nil})
		return
	}

	upload := models.Upload{
		UserID:   userID,
		URL:      "/uploads/" + newName,
		Filename: file.Filename,
		Source:   "local",
	}
	if result := models.DB.Create(&upload); result.Error != nil {
		os.Remove(savePath)
		c.JSON(http.StatusInternalServerError, gin.H{"code": 500, "msg": "保存上传记录失败", "data": nil})
		return
	}

	attachLocalThumbnail(data, &upload)

	prepareUploadForResponse(&upload)
	c.JSON(http.StatusOK, gin.H{"code": 200, "data": upload})
}

type paginatedUploadsResponse struct {
	Items    []models.Upload `json:"items"`
	Total    int64           `json:"total"`
	Page     int             `json:"page"`
	PageSize int             `json:"pageSize"`
	HasMore  bool            `json:"hasMore"`
}

func parsePageParams(c *gin.Context) (page, pageSize int) {
	page = 1
	pageSize = 20
	if p := c.Query("page"); p != "" {
		if v, err := strconv.Atoi(p); err == nil && v > 0 {
			page = v
		}
	}
	if ps := c.Query("pageSize"); ps != "" {
		if v, err := strconv.Atoi(ps); err == nil && v > 0 && v <= 100 {
			pageSize = v
		}
	}
	return
}

func applySourceFilter(query *gorm.DB, source string) *gorm.DB {
	switch source {
	case "local":
		return query.Where("source = ?", "local")
	case "oss":
		return query.Where("source = ?", "oss")
	case "ai-local":
		return query.Where("source IN ?", []string{"ai", "ai-local"})
	case "ai-oss":
		return query.Where("source = ?", "ai-oss")
	default:
		return query
	}
}

func GetUserUploads(c *gin.Context) {
	userID := c.GetUint("userID")
	page, pageSize := parsePageParams(c)
	source := strings.TrimSpace(c.Query("source"))

	baseQuery := models.DB.Model(&models.Upload{}).Where("user_id = ?", userID)
	baseQuery = applySourceFilter(baseQuery, source)

	var total int64
	baseQuery.Count(&total)

	var uploads []models.Upload
	offset := (page - 1) * pageSize
	baseQuery.Order("created_at desc").Offset(offset).Limit(pageSize).Find(&uploads)

	for i := range uploads {
		prepareUploadForResponse(&uploads[i])
	}

	hasMore := int64(page*pageSize) < total
	c.JSON(http.StatusOK, gin.H{
		"code": 200,
		"data": paginatedUploadsResponse{
			Items:    uploads,
			Total:    total,
			Page:     page,
			PageSize: pageSize,
			HasMore:  hasMore,
		},
	})
}

func MigrateUploadToOss(c *gin.Context) {
	userID := c.GetUint("userID")
	uploadID := c.Param("id")

	var upload models.Upload
	if err := models.DB.Where("id = ? AND user_id = ?", uploadID, userID).First(&upload).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"code": 404, "msg": "上传记录不存在", "data": nil})
		return
	}

	if isOssSource(upload.Source) {
		c.JSON(http.StatusBadRequest, gin.H{"code": 400, "msg": "该图片已在 OSS 中", "data": nil})
		return
	}

	data, ext, err := loadUploadImageBytes(&upload)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"code": 500, "msg": "读取图片失败: " + err.Error(), "data": nil})
		return
	}

	objectKey, err := putBytesToOss(userID, data, ext)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"code": 500, "msg": "上传到 OSS 失败: " + err.Error(), "data": nil})
		return
	}

	signedURL, err := signOssURL(objectKey)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"code": 500, "msg": "生成访问地址失败", "data": nil})
		return
	}

	oldURL := upload.URL
	oldThumbURL := upload.ThumbURL

	newSource := "oss"
	if isAiSource(upload.Source) {
		newSource = "ai-oss"
	}

	upload.ObjectKey = objectKey
	upload.URL = signedURL
	upload.Source = newSource
	if err := models.DB.Save(&upload).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"code": 500, "msg": "更新记录失败", "data": nil})
		return
	}

	if upload.ThumbObjectKey == "" {
		attachThumbnailFromObjectKey(userID, objectKey, &upload)
	}

	removeLocalUploadFile(oldURL)
	removeLocalThumbFile(oldThumbURL)

	prepareUploadForResponse(&upload)
	c.JSON(http.StatusOK, gin.H{"code": 200, "data": upload})
}

func DeleteUpload(c *gin.Context) {
	userID := c.GetUint("userID")
	uploadID := c.Param("id")

	var upload models.Upload
	if err := models.DB.Where("id = ? AND user_id = ?", uploadID, userID).First(&upload).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"code": 404, "msg": "上传记录不存在", "data": nil})
		return
	}

	if err := models.DB.Delete(&upload).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"code": 500, "msg": "删除失败", "data": nil})
		return
	}

	removeUploadStorage(&upload)

	c.JSON(http.StatusOK, gin.H{"code": 200, "msg": "已删除", "data": nil})
}

func PermanentDeleteUpload(c *gin.Context) {
	userID := c.GetUint("userID")
	uploadID := c.Param("id")

	var upload models.Upload
	if err := models.DB.Unscoped().
		Where("id = ? AND user_id = ? AND deleted_at IS NOT NULL", uploadID, userID).
		First(&upload).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"code": 404, "msg": "回收站中未找到该图片", "data": nil})
		return
	}

	removeUploadStorage(&upload)

	if err := models.DB.Unscoped().Delete(&upload).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"code": 500, "msg": "彻底删除失败", "data": nil})
		return
	}

	c.JSON(http.StatusOK, gin.H{"code": 200, "msg": "已彻底删除", "data": nil})
}

func GetTrashedUploads(c *gin.Context) {
	userID := c.GetUint("userID")
	page, pageSize := parsePageParams(c)

	baseQuery := models.DB.Unscoped().Model(&models.Upload{}).
		Where("user_id = ? AND deleted_at IS NOT NULL", userID)

	var total int64
	baseQuery.Count(&total)

	var uploads []models.Upload
	offset := (page - 1) * pageSize
	baseQuery.Order("deleted_at desc").Offset(offset).Limit(pageSize).Find(&uploads)

	for i := range uploads {
		prepareUploadForResponse(&uploads[i])
	}

	hasMore := int64(page*pageSize) < total
	c.JSON(http.StatusOK, gin.H{
		"code": 200,
		"data": paginatedUploadsResponse{
			Items:    uploads,
			Total:    total,
			Page:     page,
			PageSize: pageSize,
			HasMore:  hasMore,
		},
	})
}

func RestoreUpload(c *gin.Context) {
	userID := c.GetUint("userID")
	uploadID := c.Param("id")

	var upload models.Upload
	if err := models.DB.Unscoped().
		Where("id = ? AND user_id = ? AND deleted_at IS NOT NULL", uploadID, userID).
		First(&upload).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"code": 404, "msg": "回收站中未找到该图片", "data": nil})
		return
	}

	if err := models.DB.Unscoped().Model(&upload).Update("deleted_at", nil).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"code": 500, "msg": "恢复失败", "data": nil})
		return
	}

	if err := models.DB.First(&upload, upload.ID).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"code": 500, "msg": "读取恢复记录失败", "data": nil})
		return
	}
	prepareUploadForResponse(&upload)
	c.JSON(http.StatusOK, gin.H{"code": 200, "data": upload})
}

func GetOssSts(c *gin.Context) {
	if config.OssRegion == "" || config.OssBucket == "" || config.OssAccessKey == "" || config.OssAccessSecret == "" || config.OssStsRoleArn == "" {
		c.JSON(http.StatusBadRequest, gin.H{"code": 400, "msg": "OSS 未配置，请在设置中配置 OSS 参数", "data": nil})
		return
	}

	userID := c.GetUint("userID")
	client, err := sts.NewClientWithAccessKey(stsRegion(), config.OssAccessKey, config.OssAccessSecret)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"code": 500, "msg": "初始化 STS 客户端失败: " + err.Error(), "data": nil})
		return
	}

	req := sts.CreateAssumeRoleRequest()
	req.Scheme = "https"
	req.RoleArn = config.OssStsRoleArn
	req.RoleSessionName = fmt.Sprintf("poster-user-%d-%s", userID, uuid.New().String()[:8])
	req.DurationSeconds = "900"
	req.Policy = buildOssUploadPolicy(userID)

	resp, err := client.AssumeRole(req)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"code": 500, "msg": "获取 OSS 临时凭证失败: " + err.Error(), "data": nil})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"code": 200,
		"data": gin.H{
			"accessKeyId":     resp.Credentials.AccessKeyId,
			"accessKeySecret": resp.Credentials.AccessKeySecret,
			"securityToken":   resp.Credentials.SecurityToken,
			"region":          config.OssRegion,
			"bucket":          config.OssBucket,
			"expiration":      resp.Credentials.Expiration,
			"prefix":          fmt.Sprintf("uploads/user-%d/", userID),
		},
	})
}

func GetOssSignUrl(c *gin.Context) {
	var req struct {
		ObjectKey string `json:"objectKey" binding:"required"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"code": 400, "msg": err.Error(), "data": nil})
		return
	}

	if !isSafeObjectKey(req.ObjectKey) || !isUserObjectKey(c.GetUint("userID"), req.ObjectKey) {
		c.JSON(http.StatusBadRequest, gin.H{"code": 400, "msg": "非法 OSS 对象路径", "data": nil})
		return
	}

	url, err := signOssURL(req.ObjectKey)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"code": 500, "msg": "生成签名访问地址失败", "data": nil})
		return
	}
	c.JSON(http.StatusOK, gin.H{"code": 200, "data": gin.H{"url": url}})
}

func BatchSignOssUrls(c *gin.Context) {
	var req struct {
		ObjectKeys []string `json:"objectKeys" binding:"required"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"code": 400, "msg": err.Error(), "data": nil})
		return
	}

	userID := c.GetUint("userID")
	result := map[string]string{}
	keys := req.ObjectKeys
	if len(keys) > 50 {
		keys = keys[:50]
	}
	for _, key := range keys {
		if !isSafeObjectKey(key) || !isUserObjectKey(userID, key) {
			continue
		}
		if url, err := signOssURL(key); err == nil {
			result[key] = url
		}
	}
	c.JSON(http.StatusOK, gin.H{"code": 200, "data": result})
}

func RegisterOssUpload(c *gin.Context) {
	userID := c.GetUint("userID")
	var req struct {
		ObjectKey string `json:"objectKey" binding:"required"`
		URL       string `json:"url" binding:"required"`
		Filename  string `json:"filename" binding:"required"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"code": 400, "msg": err.Error(), "data": nil})
		return
	}
	if !isSafeObjectKey(req.ObjectKey) || !isUserObjectKey(userID, req.ObjectKey) {
		c.JSON(http.StatusBadRequest, gin.H{"code": 400, "msg": "非法 OSS 对象路径", "data": nil})
		return
	}

	upload := models.Upload{
		UserID:    userID,
		URL:       req.URL,
		ObjectKey: req.ObjectKey,
		Filename:  req.Filename,
		Source:    "oss",
	}
	if result := models.DB.Create(&upload); result.Error != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"code": 500, "msg": "保存上传记录失败", "data": nil})
		return
	}

	attachThumbnailFromObjectKey(userID, req.ObjectKey, &upload)
	prepareUploadForResponse(&upload)
	c.JSON(http.StatusOK, gin.H{"code": 200, "data": upload})
}

func signOssURL(objectKey string) (string, error) {
	bucket, err := getOssBucket()
	if err != nil {
		return "", err
	}
	return bucket.SignURL(objectKey, oss.HTTPGet, int64(2*time.Hour/time.Second))
}

func getOssBucket() (*oss.Bucket, error) {
	if config.OssRegion == "" || config.OssBucket == "" || config.OssAccessKey == "" || config.OssAccessSecret == "" {
		return nil, fmt.Errorf("OSS 未配置，请在设置中配置 OSS 参数")
	}
	client, err := oss.New(ossEndpoint(), config.OssAccessKey, config.OssAccessSecret)
	if err != nil {
		return nil, fmt.Errorf("初始化 OSS 客户端失败")
	}
	bucket, err := client.Bucket(config.OssBucket)
	if err != nil {
		return nil, fmt.Errorf("获取 OSS Bucket 失败")
	}
	return bucket, nil
}

func ossEndpoint() string {
	region := strings.TrimSpace(config.OssRegion)
	if strings.HasPrefix(region, "http://") || strings.HasPrefix(region, "https://") {
		return region
	}
	return fmt.Sprintf("https://%s.aliyuncs.com", region)
}

func stsRegion() string {
	if region := strings.TrimSpace(config.OssStsRegion); region != "" {
		return region
	}
	region := strings.TrimSpace(config.OssRegion)
	return strings.TrimPrefix(region, "oss-")
}

func buildOssUploadPolicy(userID uint) string {
	prefix := fmt.Sprintf("uploads/user-%d/*", userID)
	return fmt.Sprintf(`{
  "Version": "1",
  "Statement": [{
    "Effect": "Allow",
    "Action": ["oss:PutObject", "oss:GetObject"],
    "Resource": ["acs:oss:*:*:%s/%s"]
  }]
}`, config.OssBucket, prefix)
}

func isSafeObjectKey(key string) bool {
	return key != "" && !strings.HasPrefix(key, "/") && !strings.Contains(key, "..") && !strings.Contains(key, "\\")
}

func isUserObjectKey(userID uint, key string) bool {
	prefix := fmt.Sprintf("uploads/user-%d/", userID)
	return strings.HasPrefix(key, prefix)
}

func userUploadPrefix(userID uint) string {
	return fmt.Sprintf("uploads/user-%d/", userID)
}

func saveLocalUploadFile(data []byte, ext string) (string, error) {
	if err := os.MkdirAll(config.UploadDir, 0755); err != nil {
		return "", err
	}
	validExt, err := validateImageBytes(data)
	if err != nil {
		return "", err
	}
	if ext != "" {
		ext = normalizeImageExt(ext)
		if isAllowedUploadExt(ext) {
			validExt = ext
		}
	}
	newName := fmt.Sprintf("%s%s", uuid.New().String()[:8], validExt)
	savePath := filepath.Join(config.UploadDir, newName)
	if err := os.WriteFile(savePath, data, 0644); err != nil {
		return "", err
	}
	return "/uploads/" + newName, nil
}

func isOssSource(source string) bool {
	return source == "oss" || source == "ai-oss"
}

func isAiSource(source string) bool {
	return source == "ai" || source == "ai-local" || source == "ai-oss"
}

func refreshOssUploadURL(upload *models.Upload) {
	if isOssSource(upload.Source) && upload.ObjectKey != "" {
		if url, err := signOssURL(upload.ObjectKey); err == nil {
			upload.URL = url
		}
	}
}

func putBytesToOss(userID uint, data []byte, ext string) (string, error) {
	bucket, err := getOssBucket()
	if err != nil {
		return "", err
	}
	if ext == "" {
		ext = ".png"
	}
	objectKey := fmt.Sprintf("%s%d-%s%s", userUploadPrefix(userID), time.Now().UnixMilli(), uuid.New().String()[:8], ext)
	if err := bucket.PutObject(objectKey, bytes.NewReader(data)); err != nil {
		return "", err
	}
	return objectKey, nil
}

func loadUploadImageBytes(upload *models.Upload) ([]byte, string, error) {
	if strings.HasPrefix(upload.URL, "/uploads/") {
		localPath := filepath.Join(config.UploadDir, filepath.Base(upload.URL))
		data, err := os.ReadFile(localPath)
		if err != nil {
			return nil, "", err
		}
		return data, filepath.Ext(localPath), nil
	}
	return downloadImageBytes(upload.URL)
}

func downloadImageBytes(rawURL string) ([]byte, string, error) {
	client := &http.Client{Timeout: 60 * time.Second}
	resp, err := client.Get(rawURL)
	if err != nil {
		return nil, "", err
	}
	defer resp.Body.Close()
	if resp.StatusCode < 200 || resp.StatusCode >= 300 {
		return nil, "", fmt.Errorf("下载图片失败: HTTP %d", resp.StatusCode)
	}
	data, err := io.ReadAll(resp.Body)
	if err != nil {
		return nil, "", err
	}
	ext := imageExtFromURL(rawURL)
	if ext == "" {
		ext = imageExtFromContentType(resp.Header.Get("Content-Type"))
	}
	if ext == "" {
		ext = ".png"
	}
	return data, ext, nil
}

func imageExtFromURL(rawURL string) string {
	path := rawURL
	if idx := strings.Index(rawURL, "?"); idx >= 0 {
		path = rawURL[:idx]
	}
	ext := strings.ToLower(filepath.Ext(path))
	if ext == ".jpg" || ext == ".jpeg" || ext == ".png" || ext == ".webp" || ext == ".gif" {
		return ext
	}
	return ""
}

func imageExtFromContentType(contentType string) string {
	switch strings.ToLower(strings.TrimSpace(strings.Split(contentType, ";")[0])) {
	case "image/jpeg":
		return ".jpg"
	case "image/png":
		return ".png"
	case "image/webp":
		return ".webp"
	case "image/gif":
		return ".gif"
	default:
		return ""
	}
}
