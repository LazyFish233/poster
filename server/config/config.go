package config

import (
	"fmt"
	"os"
	"strings"

	"gorm.io/gorm"
)

const defaultWeakJWT = "poster-secret-key-2026"

var (
	Port               = getEnv("PORT", "8080")
	JWTSecret          = getEnv("JWT_SECRET", defaultWeakJWT)
	DBPath             = getEnv("DB_PATH", "./data/poster.db")
	UploadDir          = getEnv("UPLOAD_DIR", "./data/uploads")
	FrontendDist       = getEnv("FRONTEND_DIST", "../client/dist")
	OssRegion          = getEnv("OSS_REGION", "")
	OssStsRegion       = getEnv("OSS_STS_REGION", "")
	OssBucket          = getEnv("OSS_BUCKET", "")
	OssAccessKey       = getEnv("OSS_ACCESS_KEY", "")
	OssAccessSecret    = getEnv("OSS_ACCESS_SECRET", "")
	OssStsRoleArn      = getEnv("OSS_STS_ROLE_ARN", "")
	BailianApiKey      = getEnv("BAILIAN_API_KEY", "")
	BailianAiModel     = getEnv("BAILIAN_AI_MODEL", "qwen-image-2.0")
	CorsOrigins        = parseCSVEnv("CORS_ORIGINS", "http://localhost:5173,http://localhost:4173,http://localhost:8080")
	AllowSettingsWrite = getEnvBool("ALLOW_SETTINGS_WRITE", false)
	AllowWeakJWT       = getEnvBool("ALLOW_WEAK_JWT", false)
)

func getEnv(key, fallback string) string {
	if val := os.Getenv(key); val != "" {
		return val
	}
	return fallback
}

func getEnvBool(key string, fallback bool) bool {
	val := strings.TrimSpace(os.Getenv(key))
	if val == "" {
		return fallback
	}
	switch strings.ToLower(val) {
	case "1", "true", "yes", "on":
		return true
	case "0", "false", "no", "off":
		return false
	default:
		return fallback
	}
}

func parseCSVEnv(key, fallback string) []string {
	raw := getEnv(key, fallback)
	parts := strings.Split(raw, ",")
	out := make([]string, 0, len(parts))
	for _, p := range parts {
		if s := strings.TrimSpace(p); s != "" {
			out = append(out, s)
		}
	}
	return out
}

// Validate rejects unsafe production configuration at startup.
func Validate() error {
	requireStrong := os.Getenv("GIN_MODE") == "release" || getEnvBool("REQUIRE_STRONG_JWT", false)
	if AllowWeakJWT && !requireStrong {
		return nil
	}
	if JWTSecret == defaultWeakJWT {
		return fmt.Errorf("JWT_SECRET must be set to a strong random value (or set ALLOW_WEAK_JWT=true for local dev)")
	}
	if len(JWTSecret) < 32 {
		return fmt.Errorf("JWT_SECRET must be at least 32 characters (or set ALLOW_WEAK_JWT=true for local dev)")
	}
	return nil
}

// LoadFromDB fills empty config fields from the settings table (env vars take precedence).
func LoadFromDB(db *gorm.DB) {
	var settings []struct {
		Key   string
		Value string
	}
	db.Table("settings").Find(&settings)
	for _, s := range settings {
		switch s.Key {
		case "oss_region":
			if OssRegion == "" {
				OssRegion = s.Value
			}
		case "oss_sts_region":
			if OssStsRegion == "" {
				OssStsRegion = s.Value
			}
		case "oss_bucket":
			if OssBucket == "" {
				OssBucket = s.Value
			}
		case "oss_access_key":
			if OssAccessKey == "" {
				OssAccessKey = s.Value
			}
		case "oss_access_secret":
			if OssAccessSecret == "" {
				OssAccessSecret = s.Value
			}
		case "oss_sts_role_arn":
			if OssStsRoleArn == "" {
				OssStsRoleArn = s.Value
			}
		case "bailian_api_key":
			if BailianApiKey == "" {
				BailianApiKey = s.Value
			}
		}
	}
}
