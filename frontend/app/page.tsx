'use client';

import { useState } from 'react';
import axios from 'axios';

interface VideoFormat {
  format_id: string;
  ext: string;
  resolution: string;
  filesize: number | null;
  fps: number | null;
  vcodec: string;
  acodec: string;
}

interface VideoInfo {
  title: string;
  duration: number;
  thumbnail: string;
  uploader: string;
  view_count: number;
  description: string;
  upload_date: string;
  webpage_url: string;
  formats: VideoFormat[];
  platform: string;
}

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

export default function Home() {
  const [url, setUrl] = useState('');
  const [videoInfo, setVideoInfo] = useState<VideoInfo | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const formatDuration = (seconds: number): string => {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);
    
    if (hrs > 0) {
      return `${hrs}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const formatFileSize = (bytes: number | null): string => {
    if (!bytes) return 'N/A';
    const mb = bytes / (1024 * 1024);
    if (mb >= 1024) {
      return `${(mb / 1024).toFixed(2)} GB`;
    }
    return `${mb.toFixed(2)} MB`;
  };

  const formatNumber = (num: number): string => {
    if (num >= 1000000) {
      return `${(num / 1000000).toFixed(1)}M`;
    }
    if (num >= 1000) {
      return `${(num / 1000).toFixed(1)}K`;
    }
    return num.toString();
  };

  const handleFetch = async () => {
    if (!url.trim()) {
      setError('请输入视频URL');
      return;
    }
    
    setLoading(true);
    setError('');
    setVideoInfo(null);
    
    try {
      const response = await axios.post(`${API_BASE_URL}/api/video/info`, {
        url: url.trim()
      });

      if (response.data.success) {
        setVideoInfo(response.data.data);
      } else {
        setError(response.data.error || '获取视频信息失败');
      }
    } catch (err: any) {
      console.error('Error:', err);
      setError(err.response?.data?.detail || err.response?.data?.error || '获取视频信息失败，请检查URL是否正确');
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = async (formatId: string) => {
    try {
      setLoading(true);
      
      // 构建下载URL
      const downloadUrl = `${API_BASE_URL}/api/video/download`;
      
      // 发起下载请求
      const response = await axios.post(
        downloadUrl,
        {
          url: url.trim(),
          format_id: formatId
        },
        {
          responseType: 'blob', // 重要：接收二进制数据
        }
      );

      // 创建下载链接
      const blob = new Blob([response.data]);
      const downloadLink = document.createElement('a');
      const objectUrl = window.URL.createObjectURL(blob);
      
      // 从响应头获取文件名
      const contentDisposition = response.headers['content-disposition'];
      let filename = 'video.mp4';
      if (contentDisposition) {
        const matches = /filename="(.+)"/.exec(contentDisposition);
        if (matches && matches[1]) {
          filename = matches[1];
        }
      }
      
      downloadLink.href = objectUrl;
      downloadLink.download = filename;
      document.body.appendChild(downloadLink);
      downloadLink.click();
      
      // 清理
      document.body.removeChild(downloadLink);
      window.URL.revokeObjectURL(objectUrl);
      
      alert('下载已开始！请查看浏览器下载列表。');
    } catch (err: any) {
      console.error('Download error:', err);
      alert(err.response?.data?.detail || '下载失败，请重试');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="container mx-auto px-4 py-8 max-w-5xl">
        {/* 标题 */}
        <div className="text-center mb-8">
          <h1 className="text-5xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent mb-2">
            视频下载器
          </h1>
          <p className="text-gray-600">支持 YouTube、Bilibili、抖音等 1000+ 平台</p>
        </div>

        {/* 输入区域 */}
        <div className="bg-white rounded-2xl shadow-xl p-6 mb-6">
          <div className="flex gap-3">
            <input
              type="text"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="请输入视频URL (例如: https://www.youtube.com/watch?v=...)"
              className="flex-1 px-4 py-3 border-2 border-gray-200 rounded-lg focus:outline-none focus:border-blue-500 transition-colors"
              onKeyPress={(e) => e.key === 'Enter' && handleFetch()}
              disabled={loading}
            />
            <button
              onClick={handleFetch}
              disabled={loading}
              className="px-8 py-3 bg-gradient-to-r from-blue-500 to-indigo-500 text-white font-semibold rounded-lg hover:from-blue-600 hover:to-indigo-600 disabled:opacity-50 disabled:cursor-not-allowed transition-all transform hover:scale-105"
            >
              {loading ? (
                <span className="flex items-center gap-2">
                  <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  解析中...
                </span>
              ) : '获取信息'}
            </button>
          </div>

          {/* 错误提示 */}
          {error && (
            <div className="mt-4 p-4 bg-red-50 border-l-4 border-red-500 text-red-700 rounded">
              <div className="flex items-start">
                <svg className="w-5 h-5 mr-2 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                </svg>
                <span>{error}</span>
              </div>
            </div>
          )}
        </div>

        {/* 视频信息展示 */}
        {videoInfo && (
          <div className="bg-white rounded-2xl shadow-xl overflow-hidden">
            {/* 缩略图 */}
            {videoInfo.thumbnail && (
              <div className="relative w-full aspect-video bg-gray-100">
                <img 
                  src={videoInfo.thumbnail} 
                  alt={videoInfo.title}
                  className="w-full h-full object-cover"
                />
                <div className="absolute top-4 right-4 bg-black bg-opacity-70 text-white px-3 py-1 rounded-full text-sm font-semibold">
                  {formatDuration(videoInfo.duration)}
                </div>
              </div>
            )}

            <div className="p-6">
              {/* 视频标题和信息 */}
              <h2 className="text-2xl font-bold text-gray-800 mb-3">{videoInfo.title}</h2>
              
              <div className="flex flex-wrap gap-4 text-sm text-gray-600 mb-4">
                <div className="flex items-center gap-1">
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" />
                  </svg>
                  <span>{videoInfo.uploader}</span>
                </div>
                <div className="flex items-center gap-1">
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M10 12a2 2 0 100-4 2 2 0 000 4z" />
                    <path fillRule="evenodd" d="M.458 10C1.732 5.943 5.522 3 10 3s8.268 2.943 9.542 7c-1.274 4.057-5.064 7-9.542 7S1.732 14.057.458 10zM14 10a4 4 0 11-8 0 4 4 0 018 0z" clipRule="evenodd" />
                  </svg>
                  <span>{formatNumber(videoInfo.view_count)} 观看</span>
                </div>
                <div className="flex items-center gap-1">
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M11.3 1.046A1 1 0 0112 2v5h4a1 1 0 01.82 1.573l-7 10A1 1 0 018 18v-5H4a1 1 0 01-.82-1.573l7-10a1 1 0 011.12-.38z" clipRule="evenodd" />
                  </svg>
                  <span>{videoInfo.platform}</span>
                </div>
              </div>

              {/* 可用格式 */}
              <div className="border-t pt-4">
                <h3 className="text-lg font-semibold text-gray-800 mb-3 flex items-center gap-2">
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z" clipRule="evenodd" />
                  </svg>
                  可用格式 ({videoInfo.formats.length})
                </h3>
                
                <div className="grid gap-2 max-h-96 overflow-y-auto">
                  {videoInfo.formats.map((format, index) => (
                    <div 
                      key={index} 
                      className="flex items-center justify-between p-3 border border-gray-200 rounded-lg hover:border-blue-500 hover:bg-blue-50 transition-all"
                    >
                      <div className="flex-1">
                        <div className="flex items-center gap-3">
                          <span className="font-semibold text-gray-800">{format.resolution}</span>
                          <span className="text-sm text-gray-500 bg-gray-100 px-2 py-1 rounded">{format.ext.toUpperCase()}</span>
                          {format.fps && (
                            <span className="text-sm text-gray-500">{format.fps}fps</span>
                          )}
                        </div>
                        <div className="text-xs text-gray-500 mt-1">
                          {format.filesize ? formatFileSize(format.filesize) : 'Size unknown'}
                        </div>
                      </div>
                      
                      <button
                        onClick={() => handleDownload(format.format_id)}
                        disabled={loading}
                        className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-sm font-medium"
                      >
                        {loading ? '下载中...' : '下载'}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 页脚提示 */}
        <div className="mt-8 text-center text-sm text-gray-500">
          <p>⚠️ 仅供个人学习使用，请勿用于商业用途</p>
          <p className="mt-1">尊重版权，合理使用</p>
        </div>
      </div>
    </main>
  );
}
