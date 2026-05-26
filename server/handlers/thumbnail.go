package handlers

import (
	"bytes"
	"fmt"
	"image"
	_ "image/gif"
	"image/jpeg"
	_ "image/png"
	"io"
	"os"
	"path/filepath"
	"time"

	"github.com/google/uuid"
	_ "golang.org/x/image/webp"
	"poster-server/config"
	"poster-server/models"
)

const (
	thumbSize       = 120
	maxImagePixels  = 4096 * 4096
	maxImageReadLen = 20 << 20
)

func decodeImageLimited(data []byte) (image.Image, error) {
	cfg, _, err := image.DecodeConfig(bytes.NewReader(data))
	if err != nil {
		return nil, fmt.Errorf("decode image: %w", err)
	}
	if cfg.Width <= 0 || cfg.Height <= 0 {
		return nil, fmt.Errorf("invalid image dimensions")
	}
	if int64(cfg.Width)*int64(cfg.Height) > maxImagePixels {
		return nil, fmt.Errorf("image too large")
	}
	src, _, err := image.Decode(bytes.NewReader(data))
	if err != nil {
		return nil, fmt.Errorf("decode image: %w", err)
	}
	return src, nil
}

func generateThumbnailJPEG(imageData []byte, width, height int) ([]byte, error) {
	src, err := decodeImageLimited(imageData)
	if err != nil {
		return nil, err
	}
	resized := resizeNearest(src, width, height)
	var buf bytes.Buffer
	if err := jpeg.Encode(&buf, resized, &jpeg.Options{Quality: 82}); err != nil {
		return nil, fmt.Errorf("encode thumbnail: %w", err)
	}
	return buf.Bytes(), nil
}

func resizeNearest(src image.Image, width, height int) image.Image {
	dst := image.NewRGBA(image.Rect(0, 0, width, height))
	bounds := src.Bounds()
	sw, sh := bounds.Dx(), bounds.Dy()
	if sw < 1 {
		sw = 1
	}
	if sh < 1 {
		sh = 1
	}
	for y := 0; y < height; y++ {
		for x := 0; x < width; x++ {
			sx := bounds.Min.X + x*sw/width
			sy := bounds.Min.Y + y*sh/height
			dst.Set(x, y, src.At(sx, sy))
		}
	}
	return dst
}

func saveLocalThumbnail(thumbData []byte) (string, error) {
	thumbDir := filepath.Join(config.UploadDir, "thumbs")
	if err := os.MkdirAll(thumbDir, 0755); err != nil {
		return "", err
	}
	name := fmt.Sprintf("%s.jpg", uuid.New().String()[:12])
	savePath := filepath.Join(thumbDir, name)
	if err := os.WriteFile(savePath, thumbData, 0644); err != nil {
		return "", err
	}
	return "/uploads/thumbs/" + name, nil
}

func putThumbToOss(userID uint, thumbData []byte) (string, error) {
	bucket, err := getOssBucket()
	if err != nil {
		return "", err
	}
	objectKey := fmt.Sprintf("%sthumbs/%d-%s.jpg", userUploadPrefix(userID), time.Now().UnixMilli(), uuid.New().String()[:8])
	if err := bucket.PutObject(objectKey, bytes.NewReader(thumbData)); err != nil {
		return "", err
	}
	return objectKey, nil
}

func attachLocalThumbnail(imageData []byte, upload *models.Upload) {
	thumbData, err := generateThumbnailJPEG(imageData, thumbSize, thumbSize)
	if err != nil {
		return
	}
	thumbURL, err := saveLocalThumbnail(thumbData)
	if err != nil {
		return
	}
	upload.ThumbURL = thumbURL
	models.DB.Model(upload).Update("thumb_url", thumbURL)
}

func attachOssThumbnail(imageData []byte, userID uint, upload *models.Upload) {
	thumbData, err := generateThumbnailJPEG(imageData, thumbSize, thumbSize)
	if err != nil {
		return
	}
	thumbKey, err := putThumbToOss(userID, thumbData)
	if err != nil {
		return
	}
	upload.ThumbObjectKey = thumbKey
	if url, err := signOssURL(thumbKey); err == nil {
		upload.ThumbURL = url
	}
	models.DB.Model(upload).Updates(map[string]interface{}{
		"thumb_object_key": thumbKey,
		"thumb_url":        upload.ThumbURL,
	})
}

func attachThumbnailFromObjectKey(userID uint, objectKey string, upload *models.Upload) {
	bucket, err := getOssBucket()
	if err != nil {
		return
	}
	reader, err := bucket.GetObject(objectKey)
	if err != nil {
		return
	}
	defer reader.Close()
	data, err := io.ReadAll(io.LimitReader(reader, maxImageReadLen))
	if err != nil {
		return
	}
	attachOssThumbnail(data, userID, upload)
}

func refreshOssThumbURL(upload *models.Upload) {
	if upload.ThumbObjectKey != "" {
		if url, err := signOssURL(upload.ThumbObjectKey); err == nil {
			upload.ThumbURL = url
		}
	}
}

func prepareUploadForResponse(upload *models.Upload) {
	refreshOssUploadURL(upload)
	refreshOssThumbURL(upload)
	if upload.ThumbURL == "" {
		upload.ThumbURL = upload.URL
	}
}
