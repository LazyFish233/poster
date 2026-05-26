package handlers

import (
	"net/http"
	"os"
	"path/filepath"
	"strings"

	"github.com/gin-gonic/gin"
	"poster-server/config"
)

func RegisterUploadRoutes(r *gin.Engine) {
	r.GET("/uploads/*filepath", serveUploadFile)
}

func serveUploadFile(c *gin.Context) {
	rel := strings.TrimPrefix(c.Param("filepath"), "/")
	if rel == "" || strings.Contains(rel, "..") {
		c.Status(http.StatusNotFound)
		return
	}
	ext := normalizeImageExt(filepath.Ext(rel))
	contentType, ok := allowedImageExts[ext]
	if !ok {
		c.Status(http.StatusNotFound)
		return
	}

	fullPath := filepath.Join(config.UploadDir, filepath.FromSlash(rel))
	absUpload, _ := filepath.Abs(config.UploadDir)
	absFile, err := filepath.Abs(fullPath)
	if err != nil || !strings.HasPrefix(absFile, absUpload+string(os.PathSeparator)) {
		c.Status(http.StatusNotFound)
		return
	}

	if _, err := os.Stat(absFile); err != nil {
		c.Status(http.StatusNotFound)
		return
	}

	c.Header("Content-Type", contentType)
	c.Header("X-Content-Type-Options", "nosniff")
	c.Header("Content-Disposition", "inline")
	c.File(absFile)
}
