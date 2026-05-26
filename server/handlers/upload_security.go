package handlers

import (
	"bytes"
	"fmt"
	"io"
	"net"
	"net/url"
	"os"
	"path/filepath"
	"strings"

	"poster-server/config"
	"poster-server/models"
)

var allowedImageExts = map[string]string{
	".jpg":  "image/jpeg",
	".jpeg": "image/jpeg",
	".png":  "image/png",
	".gif":  "image/gif",
	".webp": "image/webp",
}

func normalizeImageExt(ext string) string {
	ext = strings.ToLower(ext)
	if ext == ".jpeg" {
		return ".jpg"
	}
	return ext
}

func detectImageExt(data []byte) (string, error) {
	if len(data) < 12 {
		return "", fmt.Errorf("文件过小")
	}
	switch {
	case bytes.HasPrefix(data, []byte{0xFF, 0xD8, 0xFF}):
		return ".jpg", nil
	case bytes.HasPrefix(data, []byte{0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A}):
		return ".png", nil
	case bytes.HasPrefix(data, []byte("GIF87a")) || bytes.HasPrefix(data, []byte("GIF89a")):
		return ".gif", nil
	case bytes.HasPrefix(data, []byte("RIFF")) && len(data) >= 12 && string(data[8:12]) == "WEBP":
		return ".webp", nil
	default:
		return "", fmt.Errorf("不支持的图片格式")
	}
}

func validateImageBytes(data []byte) (string, error) {
	ext, err := detectImageExt(data)
	if err != nil {
		return "", err
	}
	if _, ok := allowedImageExts[ext]; !ok {
		return "", fmt.Errorf("不支持的图片格式")
	}
	return ext, nil
}

func validateSavedImageFile(path string) error {
	data, err := os.ReadFile(path)
	if err != nil {
		return err
	}
	if _, err := validateImageBytes(data); err != nil {
		os.Remove(path)
		return err
	}
	return nil
}

func isAllowedUploadExt(ext string) bool {
	_, ok := allowedImageExts[normalizeImageExt(ext)]
	return ok
}

func removeLocalUploadFile(urlPath string) {
	if !strings.HasPrefix(urlPath, "/uploads/") {
		return
	}
	localPath := filepath.Join(config.UploadDir, filepath.Base(urlPath))
	os.Remove(localPath)
}

func removeLocalThumbFile(thumbURL string) {
	if !strings.HasPrefix(thumbURL, "/uploads/thumbs/") {
		return
	}
	localPath := filepath.Join(config.UploadDir, "thumbs", filepath.Base(thumbURL))
	os.Remove(localPath)
}

func removeUploadStorage(upload *models.Upload) {
	if strings.HasPrefix(upload.URL, "/uploads/") {
		removeLocalUploadFile(upload.URL)
	}
	if strings.HasPrefix(upload.ThumbURL, "/uploads/thumbs/") {
		removeLocalThumbFile(upload.ThumbURL)
	}
	if upload.ObjectKey != "" {
		if bucket, err := getOssBucket(); err == nil {
			bucket.DeleteObject(upload.ObjectKey)
		}
	}
	if upload.ThumbObjectKey != "" {
		if bucket, err := getOssBucket(); err == nil {
			bucket.DeleteObject(upload.ThumbObjectKey)
		}
	}
}

func isSafeExternalURL(rawURL string) bool {
	parsed, err := url.Parse(rawURL)
	if err != nil || parsed.Scheme != "http" && parsed.Scheme != "https" {
		return false
	}
	host := parsed.Hostname()
	if host == "" {
		return false
	}
	if strings.EqualFold(host, "localhost") || host == "127.0.0.1" || host == "::1" {
		return false
	}
	if ip := net.ParseIP(host); ip != nil {
		if ip.IsLoopback() || ip.IsPrivate() || ip.IsLinkLocalUnicast() || ip.IsLinkLocalMulticast() {
			return false
		}
	}
	return true
}

func downloadImageBytesSafe(rawURL string) ([]byte, string, error) {
	if !isSafeExternalURL(rawURL) {
		return nil, "", fmt.Errorf("不允许的图片地址")
	}
	return downloadImageBytes(rawURL)
}

func readLimitedBody(r io.Reader, max int64) ([]byte, error) {
	return io.ReadAll(io.LimitReader(r, max))
}
