from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, HttpUrl
from typing import Optional
import yt_dlp
import logging
import tempfile
import os
from pathlib import Path

# 配置日志
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(
    title="Video Downloader API",
    description="视频下载服务API - 支持多平台视频下载",
    version="1.0.0"
)

# CORS配置 - 允许前端访问
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class VideoInfoRequest(BaseModel):
    url: HttpUrl


class VideoInfoResponse(BaseModel):
    success: bool
    data: Optional[dict] = None
    error: Optional[str] = None


@app.get("/")
def root():
    """API根路径"""
    return {
        "message": "Video Downloader API",
        "version": "1.0.0",
        "docs": "/docs"
    }


@app.get("/health")
def health_check():
    """健康检查端点"""
    return {"status": "healthy"}


@app.post("/api/video/info", response_model=VideoInfoResponse)
async def get_video_info(request: VideoInfoRequest):
    """
    获取视频信息
    
    支持的平台:
    - YouTube
    - Bilibili
    - Twitter/X
    - TikTok
    - Instagram
    等1000+网站
    """
    try:
        url_str = str(request.url)
        logger.info(f"正在获取视频信息: {url_str}")
        
        ydl_opts = {
            'quiet': True,
            'no_warnings': True,
            'extract_flat': False,
            'format': 'best',
            'no_check_certificate': True,
        }
        
        with yt_dlp.YoutubeDL(ydl_opts) as ydl:
            info = ydl.extract_info(url_str, download=False)
            
            if not info:
                raise HTTPException(status_code=400, detail="无法获取视频信息")
            
            # 提取格式信息
            formats = []
            if 'formats' in info:
                for f in info.get('formats', []):
                    # 只保留有视频流的格式
                    if f.get('vcodec') != 'none':
                        format_info = {
                            'format_id': f.get('format_id'),
                            'ext': f.get('ext'),
                            'resolution': f.get('resolution', 'N/A'),
                            'filesize': f.get('filesize'),
                            'fps': f.get('fps'),
                            'vcodec': f.get('vcodec'),
                            'acodec': f.get('acodec'),
                        }
                        formats.append(format_info)
            
            # 限制返回的格式数量
            formats = formats[:15]
            
            video_data = {
                'title': info.get('title', 'Unknown'),
                'duration': info.get('duration', 0),
                'thumbnail': info.get('thumbnail'),
                'uploader': info.get('uploader', 'Unknown'),
                'view_count': info.get('view_count', 0),
                'description': info.get('description', '')[:500],  # 限制描述长度
                'upload_date': info.get('upload_date'),
                'webpage_url': info.get('webpage_url'),
                'formats': formats,
                'platform': info.get('extractor', 'Unknown'),
            }
            
            logger.info(f"成功获取视频信息: {video_data['title']}")
            
            return VideoInfoResponse(
                success=True,
                data=video_data
            )
            
    except yt_dlp.utils.DownloadError as e:
        logger.error(f"yt-dlp下载错误: {str(e)}")
        return VideoInfoResponse(
            success=False,
            error=f"无法解析视频URL: {str(e)}"
        )
    except Exception as e:
        logger.error(f"获取视频信息失败: {str(e)}")
        return VideoInfoResponse(
            success=False,
            error=f"获取视频信息失败: {str(e)}"
        )


@app.get("/api/platforms")
def get_supported_platforms():
    """获取支持的平台列表"""
    return {
        "platforms": [
            {"name": "YouTube", "domain": "youtube.com"},
            {"name": "Bilibili", "domain": "bilibili.com"},
            {"name": "Twitter/X", "domain": "twitter.com, x.com"},
            {"name": "TikTok", "domain": "tiktok.com"},
            {"name": "Instagram", "domain": "instagram.com"},
            {"name": "抖音", "domain": "douyin.com"},
            {"name": "其他", "domain": "1000+ 网站"},
        ],
        "total": "1000+",
        "note": "支持大多数主流视频网站"
    }


class VideoDownloadRequest(BaseModel):
    url: HttpUrl
    format_id: Optional[str] = None


@app.post("/api/video/download")
async def download_video(request: VideoDownloadRequest):
    """
    下载视频
    
    支持流式下载，直接返回视频文件
    """
    try:
        url_str = str(request.url)
        format_id = request.format_id or 'best'
        
        logger.info(f"开始下载视频: {url_str}, 格式: {format_id}")
        
        # 创建临时目录
        temp_dir = tempfile.mkdtemp()
        output_template = os.path.join(temp_dir, '%(title)s.%(ext)s')
        
        ydl_opts = {
            'format': format_id,
            'outtmpl': output_template,
            'quiet': True,
            'no_warnings': True,
        }
        
        # 下载视频
        with yt_dlp.YoutubeDL(ydl_opts) as ydl:
            info = ydl.extract_info(url_str, download=True)
            
            if not info:
                raise HTTPException(status_code=400, detail="无法下载视频")
            
            # 获取下载的文件路径
            filename = ydl.prepare_filename(info)
            
            if not os.path.exists(filename):
                raise HTTPException(status_code=500, detail="视频下载失败")
            
            # 获取文件信息
            file_size = os.path.getsize(filename)
            file_ext = Path(filename).suffix[1:]  # 去掉点号
            safe_title = info.get('title', 'video').replace('/', '_').replace('\\', '_')
            
            logger.info(f"视频下载完成: {filename}, 大小: {file_size} bytes")
            
            # 定义文件流生成器
            def iterfile():
                try:
                    with open(filename, mode="rb") as file:
                        chunk_size = 1024 * 1024  # 1MB chunks
                        while chunk := file.read(chunk_size):
                            yield chunk
                finally:
                    # 清理临时文件
                    try:
                        if os.path.exists(filename):
                            os.remove(filename)
                        if os.path.exists(temp_dir):
                            os.rmdir(temp_dir)
                    except Exception as e:
                        logger.error(f"清理临时文件失败: {e}")
            
            # 返回流式响应
            return StreamingResponse(
                iterfile(),
                media_type=f"video/{file_ext}",
                headers={
                    "Content-Disposition": f'attachment; filename="{safe_title}.{file_ext}"',
                    "Content-Length": str(file_size),
                }
            )
            
    except yt_dlp.utils.DownloadError as e:
        logger.error(f"yt-dlp下载错误: {str(e)}")
        raise HTTPException(status_code=400, detail=f"下载失败: {str(e)}")
    except Exception as e:
        logger.error(f"下载视频失败: {str(e)}")
        raise HTTPException(status_code=500, detail=f"下载失败: {str(e)}")


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000, reload=True)
