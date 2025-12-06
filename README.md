# 视频下载器 - Video Downloader

一个支持多平台的视频下载网站应用，基于 Next.js + FastAPI + yt-dlp 构建。

## ✨ 功能特性

- 🌍 支持 1000+ 视频平台（YouTube、Bilibili、抖音、Twitter等）
- 🎨 现代化UI设计，响应式布局
- ⚡ 快速视频信息提取
- 📊 多种视频格式和画质选择
- 🔒 安全可靠，不存储用户数据

## 🛠️ 技术栈

**前端:**
- Next.js 14 (React)
- TypeScript
- Tailwind CSS
- Axios

**后端:**
- Python 3.11+
- FastAPI
- yt-dlp
- Redis (缓存)

## 📦 安装与运行

### 方式一: 本地开发

#### 1. 克隆项目
```bash
git clone <your-repo-url>
cd video-downloader
```

#### 2. 后端设置
```bash
cd backend

# 创建虚拟环境
python -m venv venv

# 激活虚拟环境
# macOS/Linux:
source venv/bin/activate
# Windows:
# venv\Scripts\activate

# 安装依赖
pip install -r requirements.txt

# 运行后端服务
python -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

后端服务将运行在 http://localhost:8000
API文档地址: http://localhost:8000/docs

#### 3. 前端设置
```bash
cd frontend

# 安装依赖
npm install

# 运行开发服务器
npm run dev
```

前端应用将运行在 http://localhost:3000

### 方式二: Docker 部署

```bash
# 构建并启动所有服务
docker-compose up -d

# 查看日志
docker-compose logs -f

# 停止服务
docker-compose down
```

## 📝 API 文档

### 获取视频信息
```http
POST /api/video/info
Content-Type: application/json

{
  "url": "https://www.youtube.com/watch?v=xxxxx"
}
```

**响应:**
```json
{
  "success": true,
  "data": {
    "title": "视频标题",
    "duration": 120,
    "thumbnail": "https://...",
    "uploader": "上传者",
    "view_count": 10000,
    "formats": [...]
  }
}
```

### 获取支持的平台
```http
GET /api/platforms
```

## 🎯 使用方法

1. 打开应用 http://localhost:3000
2. 在输入框中粘贴视频URL
3. 点击"获取信息"按钮
4. 查看视频信息并选择下载格式
5. 点击"下载"按钮（功能开发中）

## 📁 项目结构

```
video-downloader/
├── frontend/                # Next.js 前端
│   ├── app/
│   │   ├── page.tsx        # 主页面
│   │   ├── layout.tsx      # 布局
│   │   └── globals.css     # 全局样式
│   ├── package.json
│   └── ...
├── backend/                 # FastAPI 后端
│   ├── app/
│   │   ├── main.py         # 主应用
│   │   └── __init__.py
│   ├── requirements.txt
│   ├── Dockerfile
│   └── ...
├── docker-compose.yml
├── .gitignore
└── README.md
```

## ⚙️ 环境变量

创建 `.env` 文件（参考 `.env.example`）:

```env
# 后端
REDIS_URL=redis://localhost:6379

# 前端
NEXT_PUBLIC_API_URL=http://localhost:8000
```

## 🚀 部署

### Vercel (前端)
1. 导入 GitHub 仓库到 Vercel
2. 设置根目录为 `frontend`
3. 配置环境变量 `NEXT_PUBLIC_API_URL`
4. 部署

### Railway/Render (后端)
1. 连接 GitHub 仓库
2. 选择 `backend` 目录
3. 配置启动命令: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
4. 部署

## ⚠️ 免责声明

本项目仅供个人学习和研究使用，请勿用于商业用途。使用本工具下载视频时，请遵守相关平台的服务条款和版权法律。下载的内容版权归原作者所有。

## 🤝 贡献

欢迎提交 Issue 和 Pull Request！

## 📄 许可证

MIT License

## 🙏 致谢

- [yt-dlp](https://github.com/yt-dlp/yt-dlp) - 强大的视频下载工具
- [FastAPI](https://fastapi.tiangolo.com/) - 现代化的 Python Web 框架
- [Next.js](https://nextjs.org/) - React 应用框架

## 📮 联系方式

如有问题或建议，请提交 Issue。

---

⭐ 如果这个项目对你有帮助，请给个 Star！
