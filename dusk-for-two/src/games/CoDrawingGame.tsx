import { useCallback, useEffect, useRef, useState } from 'react'
import { soundEngine } from '../audio/soundEngine'
import { ImageExportModal } from '../components/ImageExportModal'
import { formatDateZh } from '../data/labels'
import { triggerNativeHaptic } from '../native/nativeBridge'
import type { DrawingPrompt, PlayerIdentity, PostureMode, SavedDrawing } from '../types'
import { composePolaroidPng } from '../utils/canvasExport'

interface CoDrawingGameProps {
  prompt: DrawingPrompt
  players: [PlayerIdentity, PlayerIdentity]
  posture: PostureMode
  pencilOnly: boolean
  onTogglePencilOnly: () => void
  onSaveDrawing: (drawing: SavedDrawing) => Promise<void>
  actionLabel?: string
  onComplete: (result: { drawing?: SavedDrawing; skipped?: boolean }) => void
}

type BrushKind = 'pencil' | 'watercolor' | 'marker' | 'sparkle'

interface PointSample {
  x: number
  y: number
  pressure: number
}

interface StrokeRecord {
  color: string
  brush: BrushKind
  size: number
  points: PointSample[]
}

const PALETTE = [
  '#3B2F36', // 可可墨
  '#E07A8B', // 落日玫瑰
  '#6B9AC4', // 晚风海盐
  '#D99B52', // 暖光琥珀
  '#6BA389', // 鼠尾草绿
  '#9E7BB5', // 微醺梅子
  '#F2B5B5', // 珊瑚粉
  '#F6D58E', // 鹅黄暖阳
  '#A5C9D7', // 浅晴空蓝
  '#FFFDF9', // 高光白
]

const BRUSHES: { id: BrushKind; label: string }[] = [
  { id: 'pencil', label: '彩铅' },
  { id: 'marker', label: '马克笔' },
  { id: 'watercolor', label: '水彩' },
  { id: 'sparkle', label: '星光' },
]

function renderStrokeSegment(
  ctx: CanvasRenderingContext2D,
  from: PointSample,
  to: PointSample,
  color: string,
  brush: BrushKind,
  baseSize: number,
) {
  ctx.save()
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  const p = to.pressure > 0 && to.pressure <= 1 ? to.pressure : 0.5
  const widthFactor = 0.6 + p * 0.9

  if (brush === 'watercolor') {
    ctx.globalAlpha = 0.24
    ctx.strokeStyle = color
    ctx.lineWidth = baseSize * 2.1 * widthFactor
    ctx.beginPath()
    ctx.moveTo(from.x, from.y)
    ctx.lineTo(to.x, to.y)
    ctx.stroke()
  } else if (brush === 'marker') {
    ctx.globalAlpha = 0.85
    ctx.strokeStyle = color
    ctx.lineWidth = baseSize * 1.55 * widthFactor
    ctx.beginPath()
    ctx.moveTo(from.x, from.y)
    ctx.lineTo(to.x, to.y)
    ctx.stroke()
  } else if (brush === 'sparkle') {
    ctx.globalAlpha = 0.9
    ctx.strokeStyle = color
    ctx.lineWidth = Math.max(1.5, baseSize * 0.55)
    ctx.beginPath()
    ctx.moveTo(from.x, from.y)
    ctx.lineTo(to.x, to.y)
    ctx.stroke()
    ctx.fillStyle = color
    for (let i = 0; i < 2; i++) {
      const jx = to.x + (Math.random() - 0.5) * baseSize * 3.4
      const jy = to.y + (Math.random() - 0.5) * baseSize * 3.4
      ctx.beginPath()
      ctx.arc(jx, jy, Math.max(1.2, baseSize * 0.28), 0, Math.PI * 2)
      ctx.fill()
    }
  } else {
    ctx.globalAlpha = 0.95
    ctx.strokeStyle = color
    ctx.lineWidth = Math.max(1.8, baseSize * 0.85 * widthFactor)
    ctx.beginPath()
    ctx.moveTo(from.x, from.y)
    ctx.lineTo(to.x, to.y)
    ctx.stroke()
  }
  ctx.restore()
}

function redrawCanvas(canvas: HTMLCanvasElement | null, strokes: readonly StrokeRecord[]) {
  if (!canvas) return
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  ctx.fillStyle = '#FFFDF8'
  ctx.fillRect(0, 0, canvas.width, canvas.height)

  // Subtle warm dot grid on canvas
  ctx.fillStyle = 'rgba(132, 115, 123, 0.14)'
  for (let y = 32; y < canvas.height; y += 36) {
    for (let x = 32; x < canvas.width; x += 36) {
      ctx.beginPath()
      ctx.arc(x, y, 1.1, 0, Math.PI * 2)
      ctx.fill()
    }
  }

  for (const s of strokes) {
    for (let i = 1; i < s.points.length; i++) {
      renderStrokeSegment(ctx, s.points[i - 1], s.points[i], s.color, s.brush, s.size)
    }
    if (s.points.length === 1) {
      const pt = s.points[0]
      renderStrokeSegment(ctx, pt, pt, s.color, s.brush, s.size)
    }
  }
}

interface DrawPadProps {
  label?: string
  width: number
  height: number
  color: string
  brush: BrushKind
  brushSize: number
  pencilOnly: boolean
  rotated?: boolean
  strokesRef: React.MutableRefObject<StrokeRecord[]>
  canvasRef: React.RefObject<HTMLCanvasElement | null>
  onStrokeComplete?: () => void
}

function DrawPad({
  label,
  width,
  height,
  color,
  brush,
  brushSize,
  pencilOnly,
  rotated = false,
  strokesRef,
  canvasRef,
  onStrokeComplete,
}: DrawPadProps) {
  const activePointers = useRef<Map<number, StrokeRecord>>(new Map())

  useEffect(() => {
    redrawCanvas(canvasRef.current, strokesRef.current)
  }, [canvasRef, strokesRef, width, height])

  const getLocalPoint = (e: React.PointerEvent<HTMLCanvasElement>): PointSample => {
    const canvas = canvasRef.current!
    const rect = canvas.getBoundingClientRect()
    const scaleX = canvas.width / rect.width
    const scaleY = canvas.height / rect.height
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
      pressure: e.pointerType === 'pen' ? e.pressure || 0.6 : 0.5,
    }
  }

  return (
    <div className={`flex flex-col gap-1.5 h-full min-h-0 ${rotated ? 'rotate-180-player' : ''}`}>
      {label && (
        <div className="text-xs font-semibold text-[var(--ink-muted)] flex items-center justify-between px-1">
          <span>{label}</span>
          <span>{pencilOnly ? '仅 Apple Pencil 响应' : '支持多指同时落笔'}</span>
        </div>
      )}
      <div className="flex-1 min-h-0 rounded-2xl border-2 border-[var(--border-hairline)] bg-[#FFFDF8] overflow-hidden shadow-inner flex items-center justify-center">
        <canvas
          ref={canvasRef}
          width={width}
          height={height}
          className="w-full h-full object-contain touch-none cursor-crosshair"
          onPointerDown={(e) => {
            if (pencilOnly && e.pointerType !== 'pen') return
            e.preventDefault()
            e.currentTarget.setPointerCapture(e.pointerId)
            const pt = getLocalPoint(e)
            const stroke: StrokeRecord = {
              color,
              brush,
              size: brushSize,
              points: [pt],
            }
            activePointers.current.set(e.pointerId, stroke)
            const ctx = canvasRef.current?.getContext('2d')
            if (ctx) renderStrokeSegment(ctx, pt, pt, color, brush, brushSize)
          }}
          onPointerMove={(e) => {
            const stroke = activePointers.current.get(e.pointerId)
            if (!stroke) return
            e.preventDefault()
            const pt = getLocalPoint(e)
            const prev = stroke.points[stroke.points.length - 1]
            stroke.points.push(pt)
            const ctx = canvasRef.current?.getContext('2d')
            if (ctx) renderStrokeSegment(ctx, prev, pt, stroke.color, stroke.brush, stroke.size)
          }}
          onPointerUp={(e) => {
            const stroke = activePointers.current.get(e.pointerId)
            if (!stroke) return
            activePointers.current.delete(e.pointerId)
            strokesRef.current.push(stroke)
            onStrokeComplete?.()
          }}
          onPointerCancel={(e) => {
            activePointers.current.delete(e.pointerId)
          }}
        />
      </div>
    </div>
  )
}

export function CoDrawingGame({
  prompt,
  players,
  posture,
  pencilOnly,
  onTogglePencilOnly,
  onSaveDrawing,
  actionLabel = '继续',
  onComplete,
}: CoDrawingGameProps) {
  const [color, setColor] = useState(PALETTE[1])
  const [brush, setBrush] = useState<BrushKind>('pencil')
  const [brushSize, setBrushSize] = useState(6)
  const [secondsLeft, setSecondsLeft] = useState(prompt.durationSec)
  const [timerRunning, setTimerRunning] = useState(true)
  const [phase, setPhase] = useState<'drawing' | 'framed'>('drawing')
  const [mergedDataUrl, setMergedDataUrl] = useState('')
  const [caption, setCaption] = useState(prompt.title)
  const [savedFlag, setSavedFlag] = useState(false)
  const [exportPngUrl, setExportPngUrl] = useState<string | null>(null)
  const [curtainOpen, setCurtainOpen] = useState(false)

  const sharedCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const leftCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const rightCanvasRef = useRef<HTMLCanvasElement | null>(null)

  const sharedStrokesRef = useRef<StrokeRecord[]>([])
  const leftStrokesRef = useRef<StrokeRecord[]>([])
  const rightStrokesRef = useRef<StrokeRecord[]>([])

  useEffect(() => {
    sharedStrokesRef.current = []
    leftStrokesRef.current = []
    rightStrokesRef.current = []
    setSecondsLeft(prompt.durationSec)
    setTimerRunning(true)
    setPhase('drawing')
    setMergedDataUrl('')
    setCaption(prompt.title)
    setSavedFlag(false)
    setCurtainOpen(false)
    redrawCanvas(sharedCanvasRef.current, [])
    redrawCanvas(leftCanvasRef.current, [])
    redrawCanvas(rightCanvasRef.current, [])
  }, [prompt.id, prompt.durationSec, prompt.title])

  useEffect(() => {
    if (phase !== 'drawing' || !timerRunning) return
    const id = setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 0))
    }, 1000)
    return () => clearInterval(id)
  }, [phase, timerRunning])

  const mergeArtworkDataUrl = useCallback((): string => {
    if (prompt.mode === 'shared') {
      return sharedCanvasRef.current?.toDataURL('image/png') ?? ''
    }
    const left = leftCanvasRef.current
    const right = rightCanvasRef.current
    if (!left || !right) return ''
    const out = document.createElement('canvas')
    out.width = left.width + right.width + (prompt.mode === 'portrait' ? 28 : 0)
    out.height = Math.max(left.height, right.height)
    const ctx = out.getContext('2d')
    if (!ctx) return ''
    ctx.fillStyle = '#FFFDF8'
    ctx.fillRect(0, 0, out.width, out.height)
    ctx.drawImage(left, 0, 0)
    const offsetX = left.width + (prompt.mode === 'portrait' ? 28 : 0)
    ctx.drawImage(right, offsetX, 0)
    if (prompt.mode === 'portrait') {
      ctx.strokeStyle = '#E6D9CC'
      ctx.lineWidth = 4
      ctx.beginPath()
      ctx.moveTo(left.width + 14, 24)
      ctx.lineTo(left.width + 14, out.height - 24)
      ctx.stroke()
    }
    return out.toDataURL('image/png')
  }, [prompt.mode])

  function handleUndo() {
    soundEngine.play('tap')
    if (prompt.mode === 'shared') {
      sharedStrokesRef.current.pop()
      redrawCanvas(sharedCanvasRef.current, sharedStrokesRef.current)
    } else {
      leftStrokesRef.current.pop()
      rightStrokesRef.current.pop()
      redrawCanvas(leftCanvasRef.current, leftStrokesRef.current)
      redrawCanvas(rightCanvasRef.current, rightStrokesRef.current)
    }
  }

  function handleClear() {
    soundEngine.play('paperFlip')
    if (prompt.mode === 'shared') {
      sharedStrokesRef.current = []
      redrawCanvas(sharedCanvasRef.current, [])
    } else {
      leftStrokesRef.current = []
      rightStrokesRef.current = []
      redrawCanvas(leftCanvasRef.current, [])
      redrawCanvas(rightCanvasRef.current, [])
    }
  }

  function handleFinishDrawing() {
    soundEngine.play('reveal')
    void triggerNativeHaptic('reveal')
    const url = mergeArtworkDataUrl()
    setMergedDataUrl(url)
    setPhase('framed')
  }

  async function persistPolaroid(): Promise<SavedDrawing> {
    const drawing: SavedDrawing = {
      id: `draw_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      createdAt: Date.now(),
      mode: prompt.mode,
      promptTitle: prompt.title,
      caption: caption.trim() || prompt.title,
      tier: prompt.tier,
      dataUrl: mergedDataUrl,
      p1Name: players[0].name,
      p2Name: players[1].name,
    }
    if (!savedFlag) {
      await onSaveDrawing(drawing)
      setSavedFlag(true)
      soundEngine.play('waxStamp')
    }
    return drawing
  }

  async function handleExportPolaroid() {
    const drawing = await persistPolaroid()
    const png = await composePolaroidPng({
      artworkDataUrl: drawing.dataUrl,
      caption: drawing.caption,
      dateLabel: formatDateZh(drawing.createdAt),
      p1Name: drawing.p1Name,
      p2Name: drawing.p2Name,
      promptTitle: drawing.promptTitle,
    })
    setExportPngUrl(png)
  }

  if (phase === 'framed') {
    return (
      <div className="w-full h-full max-w-4xl mx-auto flex flex-col md:flex-row items-center justify-center gap-6 py-2">
        <div className="polaroid-card w-full max-w-md flex flex-col gap-3 rotate-[-1.2deg]">
          <div className="w-full aspect-[4/3] bg-[#FAF5EE] rounded-md overflow-hidden border border-[#E6D9CC]">
            <img src={mergedDataUrl} alt={caption} className="w-full h-full object-contain" />
          </div>
          <input
            type="text"
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder="写一句这幅画的标题或心情…"
            className="font-editorial text-lg font-bold text-[#3B2F36] bg-transparent border-b border-[#E6D9CC] pb-1 outline-none"
          />
          <div className="text-xs text-[#84737B]">
            {players[0].name} × {players[1].name} · {formatDateZh(Date.now())}
          </div>
        </div>

        <div className="tactile-card p-6 flex flex-col gap-3 w-full max-w-sm">
          <h3 className="font-editorial text-xl font-bold">拍立得已冲印完成</h3>
          <p className="text-sm text-[var(--ink-muted)]">
            可以给这幅画改个可爱的标题，存入「回忆手账」或立刻导成 PNG 存到 iPad 相册。
          </p>

          <button
            type="button"
            className="tactile-btn px-4 text-sm"
            onClick={() => {
              void persistPolaroid()
            }}
          >
            {savedFlag ? '✓ 已珍藏进拍立得画廊' : '收藏进拍立得画廊'}
          </button>

          <button
            type="button"
            className="tactile-btn px-4 text-sm"
            onClick={() => {
              void handleExportPolaroid()
            }}
          >
            导出高清拍立得 PNG ↗
          </button>

          <button
            type="button"
            className="tactile-btn tactile-btn-primary px-5 text-base mt-2"
            onClick={async () => {
              const saved = await persistPolaroid()
              soundEngine.play('paperFlip')
              onComplete({ drawing: saved })
            }}
          >
            {actionLabel} →
          </button>
        </div>

        {exportPngUrl && (
          <ImageExportModal
            title="高清拍立得成图"
            dataUrl={exportPngUrl}
            filename={`dusk-polaroid-${Date.now()}.png`}
            onClose={() => setExportPngUrl(null)}
          />
        )}
      </div>
    )
  }

  return (
    <div className="w-full h-full max-w-6xl mx-auto flex flex-col gap-2.5 min-h-0">
      {/* Prompt & Timer Banner */}
      <div className="tactile-card px-5 py-3 flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[var(--accent-glow-soft)]">
              {prompt.mode === 'portrait'
                ? '双人互画 · 我眼中的你'
                : prompt.mode === 'split-relay'
                  ? '折纸拼画 · 接缝藏惊喜'
                  : '共绘未来 · 同屏多指协作'}
            </span>
            <h3 className="font-editorial text-lg md:text-xl font-bold">{prompt.title}</h3>
          </div>
          <p className="text-xs text-[var(--ink-muted)] mt-0.5">{prompt.hint}</p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-[var(--bg-surface)] border border-[var(--border-hairline)]"
            onClick={() => setTimerRunning((v) => !v)}
          >
            {secondsLeft > 0 ? `⏱ ${secondsLeft}s ${timerRunning ? '' : '(已暂停)'}` : '⏱ 慢慢画不限'}
          </button>
          {prompt.mode === 'split-relay' && (
            <button
              type="button"
              className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-[var(--accent-glow-soft)] border border-[var(--accent-glow)]"
              onClick={() => {
                soundEngine.play('reveal')
                setCurtainOpen((v) => !v)
              }}
            >
              {curtainOpen ? '合上遮帘' : '拉开中线遮帘 👀'}
            </button>
          )}
          <button
            type="button"
            className="tactile-btn tactile-btn-primary px-5 min-h-[42px] text-sm"
            onClick={handleFinishDrawing}
          >
            画好冲印 ✦
          </button>
        </div>
      </div>

      {/* Canvas Area */}
      <div className="flex-1 min-h-0 relative">
        {prompt.mode === 'shared' ? (
          <DrawPad
            width={1160}
            height={680}
            color={color}
            brush={brush}
            brushSize={brushSize}
            pencilOnly={pencilOnly}
            strokesRef={sharedStrokesRef}
            canvasRef={sharedCanvasRef}
          />
        ) : (
          <div className="grid grid-cols-2 gap-3 h-full min-h-0 relative">
            <DrawPad
              label={`${players[0].name} 画区`}
              width={580}
              height={640}
              color={color}
              brush={brush}
              brushSize={brushSize}
              pencilOnly={pencilOnly}
              rotated={posture === 'face-to-face'}
              strokesRef={leftStrokesRef}
              canvasRef={leftCanvasRef}
            />
            <DrawPad
              label={`${players[1].name} 画区`}
              width={580}
              height={640}
              color={color}
              brush={brush}
              brushSize={brushSize}
              pencilOnly={pencilOnly}
              strokesRef={rightStrokesRef}
              canvasRef={rightCanvasRef}
            />
            {prompt.mode === 'split-relay' && !curtainOpen && (
              <div className="pointer-events-none absolute inset-y-8 left-1/2 -translate-x-1/2 w-5 rounded-full bg-[var(--accent-glow-soft)] border border-dashed border-[var(--accent-glow)] opacity-85 flex items-center justify-center text-[10px] font-bold">
                缝
              </div>
            )}
          </div>
        )}
      </div>

      {/* Brush Toolbar */}
      <div className="tactile-card px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-1.5">
          {PALETTE.map((hex) => (
            <button
              key={hex}
              type="button"
              aria-label={`颜色 ${hex}`}
              onClick={() => {
                soundEngine.play('tap')
                setColor(hex)
              }}
              className={`w-8 h-8 rounded-full border-2 transition-transform ${
                color === hex ? 'scale-115 border-[var(--ink-primary)]' : 'border-[var(--border-hairline)]'
              }`}
              style={{ backgroundColor: hex }}
            />
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          {BRUSHES.map((b) => (
            <button
              key={b.id}
              type="button"
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border ${
                brush === b.id
                  ? 'bg-[var(--accent-glow)] text-[#261b17] border-[var(--accent-glow)]'
                  : 'bg-[var(--bg-surface)] border-[var(--border-hairline)]'
              }`}
              onClick={() => setBrush(b.id)}
            >
              {b.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          {[3, 6, 11].map((sz) => (
            <button
              key={sz}
              type="button"
              className={`w-8 h-8 rounded-xl flex items-center justify-center border ${
                brushSize === sz
                  ? 'border-[var(--accent-glow)] bg-[var(--accent-glow-soft)]'
                  : 'border-[var(--border-hairline)]'
              }`}
              onClick={() => setBrushSize(sz)}
            >
              <span
                className="rounded-full bg-[var(--ink-primary)]"
                style={{ width: sz + 3, height: sz + 3 }}
              />
            </button>
          ))}

          <button
            type="button"
            className={`px-2.5 py-1.5 rounded-xl text-xs font-medium border ${
              pencilOnly
                ? 'bg-[var(--p2-soft)] border-[var(--p2-accent)] text-[var(--p2-ink)]'
                : 'bg-[var(--bg-surface)] border-[var(--border-hairline)]'
            }`}
            onClick={onTogglePencilOnly}
          >
            ✏ {pencilOnly ? '仅 Pencil' : '手指/Pencil'}
          </button>

          <button type="button" className="px-3 py-1.5 rounded-xl text-xs bg-[var(--bg-surface)]" onClick={handleUndo}>
            撤销
          </button>
          <button type="button" className="px-3 py-1.5 rounded-xl text-xs bg-[var(--bg-surface)]" onClick={handleClear}>
            清空
          </button>
        </div>
      </div>
    </div>
  )
}
