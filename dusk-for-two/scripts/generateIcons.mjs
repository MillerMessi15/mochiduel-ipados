import { deflateSync } from 'node:zlib'
import { writeFileSync, mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'

function crc32(buf) {
  let c = 0xffffffff
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i]
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0)
  }
  return (c ^ 0xffffffff) >>> 0
}

function makeChunk(type, data) {
  const len = Buffer.alloc(4)
  len.writeUInt32BE(data.length, 0)
  const typeBuf = Buffer.from(type, 'ascii')
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0)
  return Buffer.concat([len, typeBuf, data, crc])
}

function encodePng(width, height, rgba) {
  const stride = width * 4 + 1
  const raw = Buffer.alloc(stride * height)
  for (let y = 0; y < height; y++) {
    raw[y * stride] = 0
    rgba.copy(raw, y * stride + 1, y * width * 4, (y + 1) * width * 4)
  }
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(width, 0)
  ihdr.writeUInt32BE(height, 4)
  ihdr[8] = 8
  ihdr[9] = 6
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
  return Buffer.concat([
    sig,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', deflateSync(raw, { level: 6 })),
    makeChunk('IEND', Buffer.alloc(0)),
  ])
}

function blendPixel(buf, width, height, x, y, r, g, b, a) {
  if (x < 0 || y < 0 || x >= width || y >= height || a <= 0) return
  const idx = (y * width + x) * 4
  const alpha = Math.min(1, Math.max(0, a))
  const inv = 1 - alpha
  buf[idx] = Math.round(buf[idx] * inv + r * alpha)
  buf[idx + 1] = Math.round(buf[idx + 1] * inv + g * alpha)
  buf[idx + 2] = Math.round(buf[idx + 2] * inv + b * alpha)
  buf[idx + 3] = 255
}

function renderIcon(size) {
  const buf = Buffer.alloc(size * size * 4)
  const s = size / 512

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const t = (x + y) / (2 * size)
      const r = Math.round(45 * (1 - t) + 24 * t)
      const g = Math.round(34 * (1 - t) + 19 * t)
      const b = Math.round(51 * (1 - t) + 26 * t)
      const idx = (y * size + x) * 4
      buf[idx] = r
      buf[idx + 1] = g
      buf[idx + 2] = b
      buf[idx + 3] = 255
    }
  }

  // Soft cream Polaroid frame card
  const cx = size * 0.5
  const cy = size * 0.5
  const angle = 0.09
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (x - cx) / s
      const dy = (y - cy) / s
      const rx = dx * cos + dy * sin
      const ry = -dx * sin + dy * cos

      if (Math.abs(rx) <= 122 && Math.abs(ry) <= 138) {
        const edge = Math.max(Math.abs(rx) - 110, Math.abs(ry) - 126)
        if (edge <= 12) {
          blendPixel(buf, size, size, x, y, 255, 253, 249, 1)
          if (Math.abs(rx) <= 98 && ry >= -114 && ry <= 58) {
            blendPixel(buf, size, size, x, y, 38, 29, 43, 1)
          }
        }
      }
    }
  }

  // Overlapping rose & sea-salt circles inside the Polaroid
  const c1x = cx - 22 * s
  const c1y = cy - 30 * s
  const c2x = cx + 24 * s
  const c2y = cy - 22 * s
  const rad = 44 * s
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const d1 = Math.hypot(x - c1x, y - c1y)
      if (d1 <= rad) {
        const aa = Math.min(1, (rad - d1) / 1.5) * 0.88
        blendPixel(buf, size, size, x, y, 224, 122, 139, aa)
      }
      const d2 = Math.hypot(x - c2x, y - c2y)
      if (d2 <= rad) {
        const aa = Math.min(1, (rad - d2) / 1.5) * 0.88
        blendPixel(buf, size, size, x, y, 107, 154, 196, aa)
      }
    }
  }

  // Amber gold wax seal on bottom right
  const sx = cx + 82 * s
  const sy = cy + 88 * s
  const srad = 44 * s
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const d = Math.hypot(x - sx, y - sy)
      if (d <= srad + 4 * s) {
        if (d > srad) {
          blendPixel(buf, size, size, x, y, 255, 253, 249, Math.min(1, srad + 4 * s - d))
        } else {
          const g = (y - (sy - srad)) / (2 * srad)
          blendPixel(buf, size, size, x, y, Math.round(246 - g * 28), Math.round(200 - g * 61), Math.round(123 - g * 51), 1)
        }
      }
      // Four-point sparkle inside seal
      const rx = Math.abs(x - sx) / s
      const ry = Math.abs(y - sy) / s
      if (rx + ry <= 19 && (rx <= 5 || ry <= 5 || rx * ry <= 22)) {
        blendPixel(buf, size, size, x, y, 45, 34, 51, 0.92)
      }
    }
  }

  return encodePng(size, size, buf)
}

export function writeIcons(targets) {
  for (const { path, size } of targets) {
    const abs = resolve(path)
    mkdirSync(dirname(abs), { recursive: true })
    writeFileSync(abs, renderIcon(size))
    console.log(`[Icon] Wrote ${size}x${size} PNG -> ${abs}`)
  }
}

if (process.argv[1] && process.argv[1].endsWith('generateIcons.mjs')) {
  writeIcons([
    { path: new URL('../public/apple-touch-icon.png', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'), size: 180 },
    { path: new URL('../ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'), size: 1024 },
  ])
}
