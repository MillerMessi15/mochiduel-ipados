import { useState } from 'react'
import { soundEngine } from '../audio/soundEngine'

interface ImageExportModalProps {
  title: string
  dataUrl: string
  filename: string
  onClose: () => void
}

export function ImageExportModal({ title, dataUrl, filename, onClose }: ImageExportModalProps) {
  const [statusMsg, setStatusMsg] = useState<string>('')

  async function handleShareOrDownload() {
    soundEngine.play('tap')
    try {
      const res = await fetch(dataUrl)
      const blob = await res.blob()
      const file = new File([blob], filename, { type: 'image/png' })
      if (
        typeof navigator !== 'undefined' &&
        'share' in navigator &&
        typeof navigator.canShare === 'function' &&
        navigator.canShare({ files: [file] })
      ) {
        await navigator.share({
          title,
          files: [file],
        })
        setStatusMsg('已唤起系统分享面板，可选择「存储图像」保存到 iPad 相册。')
        return
      }
    } catch {
      // Fallback to direct download below
    }

    try {
      const a = document.createElement('a')
      a.href = dataUrl
      a.download = filename
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      setStatusMsg('如果浏览器未自动弹出保存，请直接长按上方图片选择「保存到照片」。')
    } catch {
      setStatusMsg('请直接长按上方图片，选择「添加到照片 / 存储图像」。')
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/60 backdrop-blur-sm">
      <div className="tactile-card max-w-xl w-full p-6 flex flex-col gap-4 max-h-[90dvh]">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-editorial text-xl font-bold">{title}</h3>
            <p className="text-xs text-[var(--ink-muted)] mt-0.5">
              支持系统分享存相册，也可直接长按下方成图保存
            </p>
          </div>
          <button
            type="button"
            className="tactile-btn px-4 min-h-[44px] text-sm"
            onClick={() => {
              soundEngine.play('tap')
              onClose()
            }}
          >
            关闭
          </button>
        </div>

        <div className="flex-1 min-h-0 flex items-center justify-center bg-[var(--bg-surface)] rounded-2xl p-3 overflow-auto">
          <img
            src={dataUrl}
            alt={title}
            className="max-h-[54dvh] w-auto rounded-lg shadow-md select-auto"
            style={{ WebkitTouchCallout: 'default', WebkitUserSelect: 'auto' }}
          />
        </div>

        {statusMsg && (
          <div className="text-xs text-center text-[var(--accent-glow)] font-medium">
            {statusMsg}
          </div>
        )}

        <div className="flex items-center justify-end gap-3">
          <button
            type="button"
            className="tactile-btn tactile-btn-primary px-6 text-sm"
            onClick={() => {
              void handleShareOrDownload()
            }}
          >
            分享 / 保存到相册
          </button>
        </div>
      </div>
    </div>
  )
}
