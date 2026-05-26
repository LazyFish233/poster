package handlers

import (
	"bytes"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"os"
	"path/filepath"
	"strings"
	"time"

	"poster-server/config"
	"poster-server/models"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

const qwenImageSyncURL = "https://dashscope.aliyuncs.com/api/v1/services/aigc/multimodal-generation/generation"

func GenerateAiImage(c *gin.Context) {
	if config.BailianApiKey == "" {
		c.JSON(http.StatusBadRequest, gin.H{"code": 400, "msg": "AI 功能未配置，请设置 BAILIAN_API_KEY 或在服务配置中填写百炼 API Key", "data": nil})
		return
	}

	userID := c.GetUint("userID")
	if !allowAiGenerate(userID) {
		c.JSON(http.StatusTooManyRequests, gin.H{"code": 429, "msg": "AI 生图请求过于频繁，请稍后再试", "data": nil})
		return
	}

	var req struct {
		Prompt         string `json:"prompt" binding:"required"`
		Style          string `json:"style"`
		Size           string `json:"size"`
		NegativePrompt string `json:"negativePrompt"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"code": 400, "msg": err.Error(), "data": nil})
		return
	}

	promptText := strings.TrimSpace(req.Prompt)
	if req.Style != "" && req.Style != "不限" {
		promptText = fmt.Sprintf("%s，风格：%s", promptText, req.Style)
	}

	sizeMap := map[string]string{
		"1:1":  "2048*2048",
		"4:3":  "2368*1728",
		"3:4":  "1728*2368",
		"16:9": "2688*1536",
		"9:16": "1536*2688",
	}
	size := sizeMap[req.Size]
	if size == "" {
		size = "2048*2048"
	}

	parameters := map[string]interface{}{
		"size":          size,
		"prompt_extend": true,
		"watermark":     false,
	}
	if strings.TrimSpace(req.NegativePrompt) != "" {
		parameters["negative_prompt"] = req.NegativePrompt
	}

	body := map[string]interface{}{
		"model": config.BailianAiModel,
		"input": map[string]interface{}{
			"messages": []map[string]interface{}{
				{
					"role": "user",
					"content": []map[string]interface{}{
						{"text": promptText},
					},
				},
			},
		},
		"parameters": parameters,
	}

	bodyBytes, err := json.Marshal(body)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"code": 500, "msg": "创建 AI 请求失败", "data": nil})
		return
	}

	httpReq, err := http.NewRequest("POST", qwenImageSyncURL, bytes.NewReader(bodyBytes))
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"code": 500, "msg": "创建 AI 请求失败", "data": nil})
		return
	}
	httpReq.Header.Set("Content-Type", "application/json")
	httpReq.Header.Set("Authorization", "Bearer "+config.BailianApiKey)

	client := &http.Client{Timeout: 180 * time.Second}
	resp, err := client.Do(httpReq)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"code": 500, "msg": "请求 AI 服务失败: " + err.Error(), "data": nil})
		return
	}
	defer resp.Body.Close()

	respBody, err := io.ReadAll(resp.Body)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"code": 500, "msg": "读取 AI 响应失败", "data": nil})
		return
	}
	if resp.StatusCode < 200 || resp.StatusCode >= 300 {
		c.JSON(http.StatusBadGateway, gin.H{
			"code": 502,
			"msg":  "AI 服务返回错误: " + parseDashScopeError(respBody),
			"data": nil,
		})
		return
	}

	imgURL, err := extractQwenImageURL(respBody)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"code": 500, "msg": err.Error(), "data": nil})
		return
	}

	upload, err := persistAiImage(userID, imgURL)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"code": 500,
			"msg":  "保存 AI 图片失败: " + err.Error(),
			"data": gin.H{"url": imgURL},
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{"code": 200, "data": gin.H{
		"url":    upload.URL,
		"status": "SUCCEEDED",
		"upload": upload,
	}})
}

// PollAiTask is kept for async model compatibility; current GenerateAiImage uses sync API.
func PollAiTask(c *gin.Context) {
	c.JSON(http.StatusNotImplemented, gin.H{
		"code": 501,
		"msg":  "当前 AI 模型使用同步接口，不支持任务轮询",
		"data": nil,
	})
}

func extractQwenImageURL(respBody []byte) (string, error) {
	var result map[string]interface{}
	if err := json.Unmarshal(respBody, &result); err != nil {
		return "", fmt.Errorf("AI 响应格式错误")
	}

	output, ok := result["output"].(map[string]interface{})
	if !ok {
		return "", fmt.Errorf("AI 响应格式错误: %s", parseDashScopeError(respBody))
	}

	choices, _ := output["choices"].([]interface{})
	if len(choices) == 0 {
		return "", fmt.Errorf("AI 未返回图片: %s", parseDashScopeError(respBody))
	}

	choice, _ := choices[0].(map[string]interface{})
	message, _ := choice["message"].(map[string]interface{})
	content, _ := message["content"].([]interface{})
	for _, item := range content {
		part, _ := item.(map[string]interface{})
		if imageURL, ok := part["image"].(string); ok && imageURL != "" {
			return imageURL, nil
		}
	}

	return "", fmt.Errorf("AI 响应中未找到图片地址")
}

func parseDashScopeError(respBody []byte) string {
	var result map[string]interface{}
	if err := json.Unmarshal(respBody, &result); err != nil {
		return "AI 服务响应异常"
	}
	if msg, ok := result["message"].(string); ok && msg != "" {
		if code, ok := result["code"].(string); ok && code != "" {
			return code + ": " + msg
		}
		return msg
	}
	return "AI 服务响应异常"
}

func persistAiImage(userID uint, remoteURL string) (models.Upload, error) {
	if remoteURL == "" {
		return models.Upload{}, fmt.Errorf("图片地址为空")
	}

	data, ext, err := downloadImageBytesSafe(remoteURL)
	if err != nil {
		return models.Upload{}, fmt.Errorf("下载 AI 图片失败: %w", err)
	}

	if objectKey, err := putBytesToOss(userID, data, ext); err == nil {
		signedURL, signErr := signOssURL(objectKey)
		if signErr == nil {
			upload := models.Upload{
				UserID:    userID,
				URL:       signedURL,
				ObjectKey: objectKey,
				Filename:  "ai-generated" + ext,
				Source:    "ai-oss",
			}
			if result := models.DB.Create(&upload); result.Error != nil {
				return models.Upload{}, fmt.Errorf("保存上传记录失败: %w", result.Error)
			}
			attachOssThumbnail(data, userID, &upload)
			prepareUploadForResponse(&upload)
			return upload, nil
		}
	}

	localURL, err := saveLocalAiFile(data, ext)
	if err != nil {
		return models.Upload{}, fmt.Errorf("保存到本地失败: %w", err)
	}

	upload := models.Upload{
		UserID:   userID,
		URL:      localURL,
		Filename: "ai-generated" + ext,
		Source:   "ai-local",
	}
	if result := models.DB.Create(&upload); result.Error != nil {
		return models.Upload{}, fmt.Errorf("保存上传记录失败: %w", result.Error)
	}
	attachLocalThumbnail(data, &upload)
	prepareUploadForResponse(&upload)
	return upload, nil
}

func saveLocalAiFile(data []byte, ext string) (string, error) {
	if ext == "" {
		ext = ".png"
	}
	localURL, err := saveLocalUploadFile(data, ext)
	if err != nil {
		return "", err
	}
	// Rename to ai- prefix for clarity
	oldPath := filepath.Join(config.UploadDir, filepath.Base(localURL))
	newName := fmt.Sprintf("ai-%s%s", uuid.New().String()[:8], ext)
	newPath := filepath.Join(config.UploadDir, newName)
	if err := os.Rename(oldPath, newPath); err != nil {
		return localURL, nil
	}
	return "/uploads/" + newName, nil
}
