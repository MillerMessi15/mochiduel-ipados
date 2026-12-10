import { formatDateZh } from '../data/labels'
import type { SavedDrawing } from '../types'

interface PolaroidFrameProps {
  drawing: SavedDrawing
  tilt?: number
  onInspect?: () => void
  onExport?: () => void
}

export function PolaroidFrame({ drawing, tilt = 0, onInspect, onExport }: PolaroidFrameProps) {
  return (
    <div
      className="polaroid-card flex flex-col transition-transform duration-200 hover:scale-[1.02]"
      style={{ transform: `rotate(${tilt}deg)` }}
    >
      <button
        type="button"
        onClick={onInspect}
        className="block w-full aspect-[4/3] bg-[#FAF5EE] rounded-md overflow-hidden border border-[#E6D9CC] cursor-pointer"
      >
        <img
          src={drawing.dataUrl}
          alt={drawing.caption || drawing.promptTitle}
          className="w-full h-full object-contain"
        />
      </button>
      <div className="mt-3 flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="font-editorial text-base font-bold text-[#3B2F36] truncate">
            {drawing.caption || drawing.promptTitle}
          </div>
          <div className="text-xs text-[#84737B] mt-0.5">
            {drawing.p1Name} × {drawing.p2Name} · {formatDateZh(drawing.createdAt)}
          </div>
        </div>
        {onExport && (
          <button
            type="button"
            className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-[#F3EAE0] text-[#3B2F36] shrink-0"
            onClick={onExport}
          >
            存图
          </button>
        )}
      </div>
    </div>
  )
}
