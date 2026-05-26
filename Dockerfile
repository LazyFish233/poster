# syntax=docker/dockerfile:1

FROM node:22-alpine AS frontend-build
WORKDIR /app/client
COPY client/package.json client/package-lock.json ./
RUN npm ci
COPY client/ ./
RUN npm run build

FROM golang:1.26-alpine AS backend-build
WORKDIR /app/server
ENV GOPROXY=https://goproxy.cn,https://goproxy.io,direct \
    GOSUMDB=sum.golang.google.cn
COPY server/go.mod server/go.sum ./
RUN --mount=type=cache,target=/go/pkg/mod \
    set -e; \
    for i in 1 2 3 4 5; do \
      go mod download && exit 0; \
      echo "go mod download failed, retry $$i/5"; \
      sleep 5; \
    done; \
    exit 1
COPY server/ ./
RUN --mount=type=cache,target=/go/pkg/mod \
    --mount=type=cache,target=/root/.cache/go-build \
    CGO_ENABLED=0 GOOS=linux go build -ldflags="-s -w" -o /poster-server .

FROM alpine:3.20
RUN apk add --no-cache ca-certificates tzdata wget \
  && adduser -D -u 10001 appuser
WORKDIR /app

COPY --from=backend-build /poster-server ./poster-server
COPY --from=frontend-build /app/client/dist ./client/dist

RUN mkdir -p /app/data/uploads/thumbs \
  && chown -R appuser:appuser /app

ENV PORT=8080 \
  GIN_MODE=release \
  DB_PATH=/app/data/poster.db \
  UPLOAD_DIR=/app/data/uploads \
  FRONTEND_DIST=/app/client/dist

EXPOSE 8080
VOLUME ["/app/data"]

USER appuser
CMD ["./poster-server"]
