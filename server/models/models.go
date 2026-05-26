package models

import (
	"time"

	"github.com/glebarez/sqlite"
	"gorm.io/gorm"
	"poster-server/config"
)

var DB *gorm.DB

type User struct {
	ID        uint      `gorm:"primaryKey" json:"id"`
	Username  string    `gorm:"uniqueIndex;size:50" json:"username"`
	Password  string    `json:"-"`
	CreatedAt time.Time `json:"createdAt"`
}

type Poster struct {
	ID         uint      `gorm:"primaryKey" json:"id"`
	UserID     uint      `gorm:"index" json:"userId"`
	Title      string    `gorm:"size:200" json:"title"`
	CanvasJSON string    `gorm:"type:text" json:"canvasJSON"`
	Width      int       `gorm:"default:600" json:"width"`
	Height     int       `gorm:"default:800" json:"height"`
	CreatedAt  time.Time `json:"createdAt"`
	UpdatedAt  time.Time `json:"updatedAt"`
}

type Upload struct {
	ID             uint           `gorm:"primaryKey" json:"id"`
	UserID         uint           `gorm:"index" json:"userId"`
	URL            string         `json:"url"`
	ThumbURL       string         `json:"thumbUrl"`
	ObjectKey      string         `gorm:"size:500" json:"objectKey"`
	ThumbObjectKey string         `gorm:"size:500" json:"thumbObjectKey"`
	Filename       string         `json:"filename"`
	Source         string         `gorm:"size:20;default:'local'" json:"source"`
	CreatedAt      time.Time      `json:"createdAt"`
	DeletedAt      gorm.DeletedAt `gorm:"index" json:"-"`
}

type Setting struct {
	ID    uint   `gorm:"primaryKey" json:"id"`
	Key   string `gorm:"uniqueIndex;size:100" json:"key"`
	Value string `gorm:"type:text" json:"value"`
}

func InitDB() {
	var err error
	DB, err = gorm.Open(sqlite.Open(config.DBPath), &gorm.Config{})
	if err != nil {
		panic("failed to connect to database: " + err.Error())
	}
	DB.AutoMigrate(&User{}, &Poster{}, &Upload{}, &Setting{})
}
