import type { SessionGazette, ThemeMode } from '../types'
import { TIER_META } from '../data/labels'

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = (err) => reject(err)
    img.src = src
  })
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
): number {
  const chars = [...text]
  let line = ''
  let cursorY = y
  for (const ch of chars) {
    const test = line + ch
    if (ctx.measureText(test).width > maxWidth && line.length > 0) {
      ctx.fillText(line, x, cursorY)
      line = ch
      cursorY += lineHeight
    } else {
      line = test
    }
  }
  if (line) {
    ctx.fillText(line, x, cursorY)
    cursorY += lineHeight
  }
  return cursorY
}

export async function composePolaroidPng(options: {
  artworkDataUrl: string
  caption: string
  dateLabel: string
  p1Name: string
  p2Name: string
  promptTitle: string
}): Promise<string> {
  const width = 1080
  const height = 1280
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) return options.artworkDataUrl

  // Warm cream Polaroid paper
  ctx.fillStyle = '#FFFDF8'
  ctx.fillRect(0, 0, width, height)

  ctx.strokeStyle = '#E6D9CC'
  ctx.lineWidth = 4
  ctx.strokeRect(2, 2, width - 4, height - 4)

  // Inner image frame
  const padX = 68
  const padY = 68
  const frameW = width - padX * 2
  const frameH = 880
  ctx.fillStyle = '#FAF5EE'
  ctx.fillRect(padX, padY, frameW, frameH)

  try {
    const art = await loadImage(options.artworkDataUrl)
    const scale = Math.min(frameW / art.width, frameH / art.height)
    const dw = art.width * scale
    const dh = art.height * scale
    ctx.drawImage(art, padX + (frameW - dw) / 2, padY + (frameH - dh) / 2, dw, dh)
  } catch {
    // Keep clean frame if image load fails
  }

  ctx.strokeStyle = '#E6D9CC'
  ctx.lineWidth = 2
  ctx.strokeRect(padX, padY, frameW, frameH)

  // Editorial caption
  ctx.fillStyle = '#3B2F36'
  ctx.font = '600 40px "Songti SC", "PingFang SC", serif'
  ctx.fillText(options.caption || options.promptTitle, padX, 1025, frameW - 140)

  ctx.fillStyle = '#84737B'
  ctx.font = '26px "PingFang SC", sans-serif'
  ctx.fillText(`${options.p1Name} × ${options.p2Name} · ${options.dateLabel}`, padX, 1085)

  ctx.fillStyle = '#A897A3'
  ctx.font = '22px "PingFang SC", sans-serif'
  ctx.fillText(`命题：${options.promptTitle}`, padX, 1140, frameW - 140)

  // Wax seal mark at bottom right
  const sx = width - 126
  const sy = height - 126
  const grad = ctx.createRadialGradient(sx - 14, sy - 14, 8, sx, sy, 48)
  grad.addColorStop(0, '#F6C87B')
  grad.addColorStop(1, '#C97B3A')
  ctx.fillStyle = grad
  ctx.beginPath()
  ctx.arc(sx, sy, 46, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#2D2233'
  ctx.font = 'bold 24px "Songti SC", serif'
  ctx.textAlign = 'center'
  ctx.fillText('晚风', sx, sy + 9)
  ctx.textAlign = 'left'

  return canvas.toDataURL('image/png')
}

export async function composeGazettePng(
  gazette: SessionGazette,
  theme: ThemeMode,
): Promise<string> {
  const width = 1200
  const height = 1600
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) return ''

  const dark = theme === 'candlelight'
  ctx.fillStyle = dark ? '#18131A' : '#FAF5EE'
  ctx.fillRect(0, 0, width, height)

  // Outer card frame
  ctx.fillStyle = dark ? '#2D2431' : '#FFFDF9'
  ctx.strokeStyle = dark ? '#3F3445' : '#E6D9CC'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.roundRect(48, 48, width - 96, height - 96, 28)
  ctx.fill()
  ctx.stroke()

  const ink = dark ? '#F5ECE6' : '#3B2F36'
  const muted = dark ? '#A897A3' : '#84737B'
  const glow = dark ? '#F4B860' : '#D99B52'

  // Masthead
  ctx.fillStyle = glow
  ctx.font = '600 24px "PingFang SC", sans-serif'
  ctx.fillText('DUSK FOR TWO · 今夜双人小报', 96, 128)

  ctx.fillStyle = ink
  ctx.font = 'bold 54px "Songti SC", "PingFang SC", serif'
  ctx.fillText(`${gazette.p1Name}  &  ${gazette.p2Name}`, 96, 200)

  ctx.fillStyle = muted
  ctx.font = '26px "PingFang SC", sans-serif'
  const tierLabel = TIER_META[gazette.tier].label
  ctx.fillText(`${gazette.dateLabel} · ${tierLabel}`, 96, 248)

  ctx.strokeStyle = dark ? '#3F3445' : '#E6D9CC'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(96, 282)
  ctx.lineTo(width - 96, 282)
  ctx.stroke()

  // Resonance badge
  ctx.fillStyle = dark ? '#3C2D1F' : '#FBF0DF'
  ctx.beginPath()
  ctx.roundRect(96, 314, width - 192, 92, 18)
  ctx.fill()
  ctx.fillStyle = glow
  ctx.font = '600 22px "PingFang SC", sans-serif'
  ctx.fillText('今夜同频印象', 128, 352)
  ctx.fillStyle = ink
  ctx.font = 'bold 32px "Songti SC", serif'
  ctx.fillText(gazette.resonanceScoreLabel, 128, 390)

  let cursorY = 468

  // Drawing thumbnail if available
  if (gazette.drawingThumbnailUrl) {
    try {
      const img = await loadImage(gazette.drawingThumbnailUrl)
      ctx.fillStyle = '#FFFDF8'
      ctx.fillRect(96, cursorY, 440, 360)
      ctx.strokeStyle = '#E6D9CC'
      ctx.strokeRect(96, cursorY, 440, 360)
      const scale = Math.min(408 / img.width, 280 / img.height)
      const dw = img.width * scale
      const dh = img.height * scale
      ctx.drawImage(img, 96 + (440 - dw) / 2, cursorY + 18 + (280 - dh) / 2, dw, dh)
      ctx.fillStyle = '#3B2F36'
      ctx.font = '22px "Songti SC", serif'
      ctx.fillText(gazette.drawingCaption || '今夜共绘留念', 114, cursorY + 336, 404)
    } catch {
      // Ignore broken thumbnail
    }
  }

  // Highlights column
  const textX = gazette.drawingThumbnailUrl ? 572 : 96
  const textW = gazette.drawingThumbnailUrl ? 520 : width - 192
  ctx.fillStyle = glow
  ctx.font = '600 24px "PingFang SC", sans-serif'
  ctx.fillText('今晚的微光时刻', textX, cursorY + 24)
  let hy = cursorY + 68
  ctx.fillStyle = ink
  ctx.font = '25px "PingFang SC", sans-serif'
  const highlights = gazette.highlights.length > 0 ? gazette.highlights : ['完成了一整晚不受打扰的专心陪伴。']
  for (const h of highlights.slice(0, 5)) {
    hy = wrapText(ctx, `• ${h}`, textX, hy, textW, 38) + 12
  }

  cursorY = Math.max(hy + 40, gazette.drawingThumbnailUrl ? cursorY + 410 : hy + 40)

  // Stickers summary
  ctx.fillStyle = muted
  ctx.font = '24px "PingFang SC", sans-serif'
  ctx.fillText(`今晚互贴回应贴纸：${gazette.stickers.length} 枚`, 96, cursorY)
  cursorY += 54

  // Issued voucher stub
  if (gazette.voucherTitle) {
    ctx.fillStyle = dark ? '#3E252D' : '#FCECEF'
    ctx.beginPath()
    ctx.roundRect(96, cursorY, width - 192, 130, 20)
    ctx.fill()
    ctx.fillStyle = dark ? '#F08FA0' : '#8F3245'
    ctx.font = '600 22px "PingFang SC", sans-serif'
    ctx.fillText('今夜盖章签发 · 约会兑换券', 130, cursorY + 48)
    ctx.fillStyle = ink
    ctx.font = 'bold 34px "Songti SC", serif'
    ctx.fillText(gazette.voucherTitle, 130, cursorY + 98, width - 260)
  }

  // Footer
  ctx.fillStyle = muted
  ctx.font = '22px "PingFang SC", sans-serif'
  ctx.fillText('晚风双人匣 DuskForTwo · 离线珍藏于你们的 iPad', 96, height - 92)

  return canvas.toDataURL('image/png')
}
