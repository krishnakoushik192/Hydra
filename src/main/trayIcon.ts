import { nativeImage, type NativeImage } from 'electron'

/*
 * The tray/toast icon is drawn in code (a tiny anti-aliased rasteriser) so the
 * app ships no image assets for it and it stays crisp at every DPI: we render
 * a separate bitmap for each scale factor instead of resizing one.
 */

// Drop geometry in unit space (0..1): round belly + cone up to a pointed tip.
const CX = 0.5
const CY = 0.63
const R = 0.33
const TIP_Y = 0.04
const D = CY - TIP_Y
const TAN = R / Math.sqrt(D * D - R * R)
const TANGENT_Y = TIP_Y + (D * D - R * R) / D

function insideDrop(x: number, y: number): boolean {
  const dx = x - CX
  const dy = y - CY
  if (dx * dx + dy * dy <= R * R) return true
  return y >= TIP_Y && y <= TANGENT_Y && Math.abs(dx) <= (y - TIP_Y) * TAN
}

function insideCircle(x: number, y: number, cx: number, cy: number, r: number): boolean {
  return (x - cx) ** 2 + (y - cy) ** 2 <= r * r
}

type RGB = [number, number, number]
const TOP: RGB = [0x9d, 0xf0, 0xdc]
const BOTTOM: RGB = [0x4a, 0x9f, 0xe3]
const EYE: RGB = [0x16, 0x38, 0x5c]
const WHITE: RGB = [0xff, 0xff, 0xff]

function render(size: number): Buffer {
  const SS = 4 // 4x4 supersampling for smooth edges
  const buf = Buffer.alloc(size * size * 4)
  const withFace = size >= 24
  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      let cover = 0
      let r = 0
      let g = 0
      let b = 0
      for (let sy = 0; sy < SS; sy++) {
        for (let sx = 0; sx < SS; sx++) {
          const x = (px + (sx + 0.5) / SS) / size
          const y = (py + (sy + 0.5) / SS) / size
          if (!insideDrop(x, y)) continue
          let c: RGB
          if (insideCircle(x, y, 0.36, 0.5, 0.055)) c = WHITE // shine
          else if (withFace && (insideCircle(x, y, 0.4, 0.66, 0.05) || insideCircle(x, y, 0.6, 0.66, 0.05))) c = EYE
          else {
            const t = Math.min(1, Math.max(0, (y - 0.2) / 0.75))
            c = [0, 1, 2].map((i) => TOP[i] + (BOTTOM[i] - TOP[i]) * t) as RGB
          }
          cover++
          r += c[0]
          g += c[1]
          b += c[2]
        }
      }
      if (!cover) continue
      const a = cover / (SS * SS)
      const i = (py * size + px) * 4
      // BGRA, premultiplied alpha (what Chromium's bitmaps expect).
      buf[i] = Math.round((b / cover) * a)
      buf[i + 1] = Math.round((g / cover) * a)
      buf[i + 2] = Math.round((r / cover) * a)
      buf[i + 3] = Math.round(a * 255)
    }
  }
  return buf
}

const cache = new Map<number, NativeImage>()

/** Drop icon with crisp representations for 100%–200% scaling. */
export function trayIconImage(base = 16): NativeImage {
  const hit = cache.get(base)
  if (hit) return hit
  const img = nativeImage.createFromBitmap(render(base), { width: base, height: base, scaleFactor: 1 })
  for (const scale of [1.25, 1.5, 2]) {
    const s = Math.round(base * scale)
    img.addRepresentation({ scaleFactor: scale, width: s, height: s, buffer: render(s) })
  }
  cache.set(base, img)
  return img
}
