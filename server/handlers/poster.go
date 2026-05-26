package handlers

import (
	"net/http"
	"strconv"

	"github.com/gin-gonic/gin"
	"poster-server/models"
)

func GetPosters(c *gin.Context) {
	userID := c.GetUint("userID")
	var posters []models.Poster
	models.DB.Where("user_id = ?", userID).Order("updated_at desc").Find(&posters)
	c.JSON(http.StatusOK, gin.H{"code": 200, "data": posters})
}

func GetPoster(c *gin.Context) {
	userID := c.GetUint("userID")
	id, ok := parsePosterID(c)
	if !ok {
		return
	}
	var poster models.Poster
	if result := models.DB.Where("id = ? AND user_id = ?", id, userID).First(&poster); result.Error != nil {
		c.JSON(http.StatusNotFound, gin.H{"code": 404, "msg": "海报不存在", "data": nil})
		return
	}
	c.JSON(http.StatusOK, gin.H{"code": 200, "data": poster})
}

func CreatePoster(c *gin.Context) {
	userID := c.GetUint("userID")
	var req struct {
		Title      string `json:"title"`
		CanvasJSON string `json:"canvasJSON"`
		Width      int    `json:"width"`
		Height     int    `json:"height"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"code": 400, "msg": err.Error(), "data": nil})
		return
	}

	if req.Title == "" {
		req.Title = "未命名海报"
	}
	if req.Width == 0 {
		req.Width = 600
	}
	if req.Height == 0 {
		req.Height = 800
	}

	poster := models.Poster{
		UserID:     userID,
		Title:      req.Title,
		CanvasJSON: req.CanvasJSON,
		Width:      req.Width,
		Height:     req.Height,
	}
	if result := models.DB.Create(&poster); result.Error != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"code": 500, "msg": "创建失败", "data": nil})
		return
	}
	c.JSON(http.StatusOK, gin.H{"code": 200, "data": poster})
}

func UpdatePoster(c *gin.Context) {
	userID := c.GetUint("userID")
	id, ok := parsePosterID(c)
	if !ok {
		return
	}

	var poster models.Poster
	if result := models.DB.Where("id = ? AND user_id = ?", id, userID).First(&poster); result.Error != nil {
		c.JSON(http.StatusNotFound, gin.H{"code": 404, "msg": "海报不存在", "data": nil})
		return
	}

	var req struct {
		Title      *string `json:"title"`
		CanvasJSON *string `json:"canvasJSON"`
		Width      *int    `json:"width"`
		Height     *int    `json:"height"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"code": 400, "msg": err.Error(), "data": nil})
		return
	}

	updates := map[string]interface{}{}
	if req.Title != nil {
		updates["title"] = *req.Title
	}
	if req.CanvasJSON != nil {
		updates["canvas_json"] = *req.CanvasJSON
	}
	if req.Width != nil {
		updates["width"] = *req.Width
	}
	if req.Height != nil {
		updates["height"] = *req.Height
	}

	models.DB.Model(&poster).Updates(updates)
	models.DB.First(&poster, poster.ID)
	c.JSON(http.StatusOK, gin.H{"code": 200, "data": poster})
}

func DeletePoster(c *gin.Context) {
	userID := c.GetUint("userID")
	id, ok := parsePosterID(c)
	if !ok {
		return
	}
	result := models.DB.Where("id = ? AND user_id = ?", id, userID).Delete(&models.Poster{})
	if result.RowsAffected == 0 {
		c.JSON(http.StatusNotFound, gin.H{"code": 404, "msg": "海报不存在", "data": nil})
		return
	}
	c.JSON(http.StatusOK, gin.H{"code": 200, "msg": "删除成功"})
}

func parsePosterID(c *gin.Context) (int, bool) {
	id, err := strconv.Atoi(c.Param("id"))
	if err != nil || id <= 0 {
		c.JSON(http.StatusBadRequest, gin.H{"code": 400, "msg": "非法海报 ID", "data": nil})
		return 0, false
	}
	return id, true
}
