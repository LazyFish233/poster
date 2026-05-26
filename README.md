# 在线海报设计器

基于 React + Fabric.js + Go 的在线海报编辑器，支持文本/形状/图片编辑、OSS 直传、AI 生图、撤销重做、自动保存与 Docker 单容器部署。

## 项目信息

| 项目 | 内容 |
|------|------|
| 姓名 | 刘博宇 |
| 学校 | 武汉科技大学 |
| 学号 | 202313407152 |

## 功能概览

- [x] 登录/注册系统（JWT 认证，30 天有效期）
- [x] 三栏编辑器布局（左侧素材面板 + 中间画布区 + 右侧属性面板）
- [x] 画布功能（自定义尺寸、锁定宽高比、纯色/贴图背景、重置背景）
- [x] 文本元素（添加/编辑文本、字体/字号/颜色/样式/对齐/间距/透明度/阴影）
- [x] 形状元素（基础/节日/其它分类、SVG 形状、背景色/描边/阴影）
- [x] 图片元素（预设图库、本地上传、替换/翻转/描边/阴影）
- [x] 元素通用操作（选中框、拖拽移动、缩放、旋转、智能对齐辅助线）
- [x] 右键菜单（图层上移/下移/置顶/置底、删除）
- [x] 排版功能（水平/垂直居中对齐等）
- [x] 撤销与重做（操作历史记录，按钮状态管理）
- [x] 下载导出（PNG 格式，2 倍分辨率）
- [x] 自动保存（定时保存 canvas JSON 到后端）
- [x] 阿里云 OSS 前端直传（STS 临时凭证、私有读取）
- [x] AI 生成图片（阿里云百炼通义万相模型）
- [x] 服务配置页面（OSS / AI 参数配置）
- [x] 漫画风 UI 设计

## 核心技术实现

- 三栏布局：左侧素材面板、中间画布、右侧属性面板
- 画布：自定义尺寸、锁定宽高比、纯色/贴图背景
- 文本：字体、字号、颜色、样式、对齐、间距、透明度、阴影
- 形状：SVG 形状库，支持填充、描边、阴影
- 图片：预设图库、本地上传、OSS 直传、替换/翻转/描边/阴影
- 通用操作：拖拽、缩放、旋转、智能对齐辅助线、右键图层菜单
- 撤销/重做（debounce 历史栈）、画布缩放、PNG 导出（2× 分辨率）
- 自动保存：canvas JSON 防抖写入后端

### 素材管理

- 图片分页列表 + 虚拟滚动（`@tanstack/react-virtual`）
- 缩略图与原图分离（本地/OSS 均支持 120×120 缩略图）
- 图片懒加载（`loading="lazy"`）
- 本地图片一键迁移至 OSS
- **回收站**：软删除 → 恢复 / 彻底删除（含确认框）

### 云服务

- **阿里云 OSS**：STS 临时凭证前端直传，私有 Bucket 签名 URL 读取
- **阿里云百炼**：通义万相同步生图（`qwen-image-2.0`），后端代理 + 限流
- OSS 未配置时自动降级为本地上传

### 安全与部署

- JWT 认证（bcrypt 密码、30 天有效期）
- 生产环境强制强 `JWT_SECRET`
- 上传白名单校验（jpg/png/gif/webp + 魔数检测）
- 服务配置默认只读（通过 `.env` 管理密钥）
- Docker 多阶段构建、非 root 运行、健康检查

## 技术栈

| 层级 | 技术 |
|------|------|
| 前端 | React 19、TypeScript、Vite 8、Tailwind CSS v4、fabric.js v6、ali-oss |
| 后端 | Go 1.26、Gin、GORM、SQLite（glebarez/sqlite） |
| 部署 | Docker Compose、Alpine 运行时 |
| 外部服务 | 阿里云 OSS、阿里云百炼 DashScope |

## 项目结构

```
poster/
├── client/                 # React 前端
│   └── src/
│       ├── pages/          # Login、Editor
│       ├── components/     # 画布、面板、工具栏
│       ├── hooks/          # useHistory、usePaginatedUploads
│       └── utils/          # canvasOss、exportPng、bindCanvasEvents
├── server/                 # Go 后端
│   ├── handlers/           # auth、poster、upload、ai、settings
│   ├── config/             # 环境变量与启动校验
│   └── routes/             # API 路由
├── data/                   # Docker 持久化（poster.db、uploads/）
├── Dockerfile              # 多阶段：Node 构建前端 + Go 编译
├── docker-compose.yml
└── .env                    # 环境变量（勿提交 Git）
```

## 环境变量

| 变量 | 说明 | 默认值 / 备注 |
|------|------|---------------|
| `PORT` | 服务端口 | `8080` |
| `JWT_SECRET` | JWT 签名密钥 | **至少 32 位随机字符串**；Docker 必填 |
| `ALLOW_WEAK_JWT` | 本地开发跳过强密钥校验 | `false`，**生产禁止** |
| `REQUIRE_STRONG_JWT` | 强制强密钥（Docker 已启用） | Docker 内置 `true` |
| `GIN_MODE` | Gin 模式 | Docker 为 `release` |
| `CORS_ORIGINS` | 允许的前端来源，逗号分隔 | `http://localhost:5173,...` |
| `ALLOW_SETTINGS_WRITE` | 是否允许 API 写入全局密钥 | `false`（推荐用 `.env`） |
| `DB_PATH` | SQLite 路径 | 本地 `cd server` 时为 `./data/poster.db`；Docker 为 `/app/data/poster.db` |
| `UPLOAD_DIR` | 本地上传目录 | `./data/uploads` |
| `FRONTEND_DIST` | 前端构建产物路径 | `../client/dist` |
| `OSS_REGION` | OSS 地域 | 如 `oss-cn-beijing` |
| `OSS_STS_REGION` | STS 地域 | 如 `cn-beijing`；空则从 OSS_REGION 推导 |
| `OSS_BUCKET` | Bucket 名称 | 建议私有读写 |
| `OSS_ACCESS_KEY` | RAM AccessKey ID | |
| `OSS_ACCESS_SECRET` | RAM AccessKey Secret | |
| `OSS_STS_ROLE_ARN` | STS 角色 ARN | |
| `BAILIAN_API_KEY` | 百炼 API Key | |
| `BAILIAN_AI_MODEL` | 生图模型 | `qwen-image-2.0` |

生成 JWT 密钥示例（PowerShell）：

```powershell
[Convert]::ToBase64String((1..48 | ForEach-Object { Get-Random -Maximum 256 }))
```

## 快速开始

### 方式一：Docker 部署（推荐）

```bash
# 1. 配置 .env（必须设置 JWT_SECRET ≥ 32 位，以及 OSS/AI 密钥）
# 2. 构建并启动
docker compose up -d --build

# 查看日志
docker compose logs -f poster
```

- 访问：**http://localhost:8080**
- 数据持久化：`poster/data/`（`poster.db`、`uploads/`）
- 健康检查：`GET /api/health`

**常见问题**

| 现象 | 处理 |
|------|------|
| 容器反复重启 | 检查 `JWT_SECRET` 长度是否 ≥ 32 |
| 8080 端口占用 | 修改 `.env` 中 `PORT=8081`，映射改为 `8081:8080` |
| `go mod download` 失败 | Dockerfile 已配置国内 GOPROXY 与重试 |
| Linux 卷权限错误 | `sudo chown -R 10001:10001 data/` |

### 方式二：本地开发

```bash
# 后端（在 server/ 目录，数据写入 server/data/）
cd server
# 可选：export ALLOW_WEAK_JWT=true  或设置强 JWT_SECRET
go run .

# 前端（新终端）
cd client
npm install
npm run dev
```

- 前端：http://localhost:5173（Vite 代理 `/api` → `:8080`）
- 后端：http://localhost:8080

### 方式三：本地生产构建

```bash
cd client && npm run build
cd ../server && go run .
# 访问 http://localhost:8080
```

## 阿里云 OSS 配置

1. 创建**私有读写** Bucket，记录 `OSS_REGION`、`OSS_BUCKET`
2. 创建 RAM 用户，授予 STS AssumeRole 权限
3. 创建 STS 角色，授权 Bucket 的 `oss:PutObject`、`oss:GetObject`
4. 将 AccessKey、Role ARN 填入 `.env`
5. **配置 Bucket 跨域（CORS）**（浏览器直传与 canvas 加载图片必需）：

| 配置项 | 建议值 |
|--------|--------|
| 来源 Origin | `http://localhost:5173`、`http://localhost:8080`、生产域名 |
| 方法 | `GET, PUT, POST, HEAD` |
| Headers | `*` |
| 暴露 Headers | `ETag` |

上传流程：前端请求 `/api/oss/sts` → ali-oss 直传 → `/api/oss/sign-url` 获取签名 URL 读取。

## 百炼 AI 生图配置

1. 在 DashScope 控制台开通通义万相模型
2. 设置 `BAILIAN_API_KEY`
3. 前端提交 prompt → 后端同步调用百炼 API → 返回图片并保存到本地/OSS

## API 概览

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `/api/register`、`/api/login` | 注册 / 登录 |
| CRUD | `/api/posters` | 海报增删改查 |
| POST | `/api/upload` | 本地上传（类型校验） |
| GET | `/api/uploads?page=&source=` | 分页素材列表 |
| GET | `/api/uploads/trash` | 回收站列表 |
| DELETE | `/api/uploads/:id` | 移入回收站 |
| DELETE | `/api/uploads/:id/permanent` | 彻底删除 |
| POST | `/api/uploads/:id/restore` | 从回收站恢复 |
| POST | `/api/oss/sts` | 获取 STS 临时凭证 |
| POST | `/api/ai/generate` | AI 生图 |
| GET | `/api/settings` | 查看配置（只读） |

## 核心实现说明

### 画布与历史

- fabric.js v6 管理元素；`useHistory` 基于 JSON 快照栈实现 undo/redo
- 非 100% 缩放时序列化/导出前临时还原逻辑尺寸，避免尺寸错误
- undo/redo 后同步 React 画布 settings 与 OSS 签名 URL 刷新

### 性能优化

- 历史 push 300ms debounce，跳过重复快照
- 对齐辅助线 rAF 节流、对象 bounds 缓存
- 图片列表虚拟滚动 + 分页 API，ImagePanel 懒挂载

### 安全

- 上传扩展名白名单 + 魔数校验；`/uploads` 静态文件强制 `image/*`
- AI 生图每用户 5 次/分钟限流；错误响应不泄露原始 body
- SSRF 防护：AI 下载图片禁止内网地址



课程作业项目，仅供学习使用。
