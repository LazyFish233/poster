package handlers

import (
	"net/http"
	"strings"

	"github.com/gin-gonic/gin"
	"poster-server/config"
	"poster-server/models"
)

func GetSettings(c *gin.Context) {
	var settings []models.Setting
	models.DB.Find(&settings)

	// Sensitive keys that must be masked
	sensitiveKeys := map[string]bool{
		"oss_access_secret": true,
		"oss_access_key":    true,
		"bailian_api_key":   true,
	}

	result := map[string]string{}
	for _, s := range settings {
		if sensitiveKeys[s.Key] {
			result[s.Key] = maskSecret(s.Value)
		} else {
			result[s.Key] = s.Value
		}
	}

	// Merge with env config (env takes precedence, masked for secrets)
	defaults := map[string]string{
		"oss_region":       config.OssRegion,
		"oss_sts_region":   config.OssStsRegion,
		"oss_bucket":       config.OssBucket,
		"oss_access_key":   maskSecret(config.OssAccessKey),
		"oss_sts_role_arn": config.OssStsRoleArn,
		"bailian_api_key":  maskSecret(config.BailianApiKey),
	}
	for k, v := range defaults {
		if _, exists := result[k]; !exists && v != "" {
			result[k] = v
		}
	}

	c.JSON(http.StatusOK, gin.H{
		"code": 200,
		"data": gin.H{
			"settings": result,
			"writable": config.AllowSettingsWrite,
		},
	})
}

func UpdateSettings(c *gin.Context) {
	if !config.AllowSettingsWrite {
		c.JSON(http.StatusForbidden, gin.H{
			"code": 403,
			"msg":  "设置已通过环境变量管理，API 写入已禁用。如需启用请设置 ALLOW_SETTINGS_WRITE=true",
			"data": nil,
		})
		return
	}
	var req map[string]string
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"code": 400, "msg": err.Error(), "data": nil})
		return
	}

	allowedKeys := map[string]bool{
		"oss_region": true, "oss_sts_region": true, "oss_bucket": true, "oss_access_key": true,
		"oss_access_secret": true, "oss_sts_role_arn": true, "bailian_api_key": true,
	}

	for key, value := range req {
		if !allowedKeys[key] {
			continue
		}
		value = strings.TrimSpace(value)
		if isSensitiveKey(key) && isMaskedSecret(value) {
			continue
		}
		if value == "" {
			continue
		}
		var setting models.Setting
		result := models.DB.Where("key = ?", key).First(&setting)
		if result.Error != nil {
			setting = models.Setting{Key: key, Value: value}
			models.DB.Create(&setting)
		} else {
			models.DB.Model(&setting).Update("value", value)
		}

		// Update runtime config
		switch key {
		case "oss_region":
			config.OssRegion = value
		case "oss_sts_region":
			config.OssStsRegion = value
		case "oss_bucket":
			config.OssBucket = value
		case "oss_access_key":
			config.OssAccessKey = value
		case "oss_access_secret":
			config.OssAccessSecret = value
		case "oss_sts_role_arn":
			config.OssStsRoleArn = value
		case "bailian_api_key":
			config.BailianApiKey = value
		}
	}

	c.JSON(http.StatusOK, gin.H{"code": 200, "msg": "设置已更新"})
}

func maskSecret(s string) string {
	if s == "" {
		return ""
	}
	if len(s) <= 6 {
		return "***"
	}
	return s[:3] + "***" + s[len(s)-3:]
}

func isSensitiveKey(key string) bool {
	return key == "oss_access_secret" || key == "oss_access_key" || key == "bailian_api_key"
}

func isMaskedSecret(value string) bool {
	return strings.Contains(value, "***")
}
