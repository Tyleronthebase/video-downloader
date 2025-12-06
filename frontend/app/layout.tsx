import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: '视频下载器 - Video Downloader',
  description: '支持多平台视频下载工具',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  )
}
