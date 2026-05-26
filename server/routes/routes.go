package routes

import (
	"github.com/gin-gonic/gin"
	"poster-server/handlers"
	"poster-server/middleware"
)

func Register(r *gin.Engine) {
	api := r.Group("/api")
	{
		api.GET("/health", func(c *gin.Context) {
			c.JSON(200, gin.H{"code": 200, "msg": "ok", "data": nil})
		})

		api.POST("/register", handlers.Register)
		api.POST("/login", handlers.Login)

		auth := api.Group("")
		auth.Use(middleware.AuthRequired())
		{
			auth.GET("/posters", handlers.GetPosters)
			auth.POST("/posters", handlers.CreatePoster)
			auth.GET("/posters/:id", handlers.GetPoster)
			auth.PUT("/posters/:id", handlers.UpdatePoster)
			auth.DELETE("/posters/:id", handlers.DeletePoster)

			auth.POST("/upload", handlers.UploadImage)
			auth.GET("/uploads", handlers.GetUserUploads)
			auth.GET("/uploads/trash", handlers.GetTrashedUploads)
			auth.POST("/uploads/oss", handlers.RegisterOssUpload)
			auth.POST("/uploads/:id/migrate-to-oss", handlers.MigrateUploadToOss)
			auth.POST("/uploads/:id/restore", handlers.RestoreUpload)
			auth.DELETE("/uploads/:id/permanent", handlers.PermanentDeleteUpload)
			auth.DELETE("/uploads/:id", handlers.DeleteUpload)

			auth.POST("/oss/sts", handlers.GetOssSts)
			auth.POST("/oss/sign-url", handlers.GetOssSignUrl)
			auth.POST("/oss/sign-urls", handlers.BatchSignOssUrls)

			auth.POST("/ai/generate", handlers.GenerateAiImage)
			auth.GET("/ai/task/:taskId", handlers.PollAiTask)

			auth.GET("/settings", handlers.GetSettings)
			auth.PUT("/settings", handlers.UpdateSettings)
		}
	}
}
