import { nativeImage, type NativeImage } from 'electron'
import { renderDropIcon } from '../shared/dropIcon'

/*
 * The tray/toast icon is drawn in code (see shared/dropIcon.ts) so it stays
 * crisp at every DPI: a separate bitmap is rendered for each scale factor
 * instead of resizing one.
 */

/** RGBA straight alpha → BGRA premultiplied (what Chromium bitmaps expect). */
function toBitmap(size: number): Buffer {
  const rgba = renderDropIcon(size, { face: size >= 24 })
  const buf = Buffer.alloc(rgba.length)
  for (let i = 0; i < rgba.length; i += 4) {
    const a = rgba[i + 3] / 255
    buf[i] = Math.round(rgba[i + 2] * a)
    buf[i + 1] = Math.round(rgba[i + 1] * a)
    buf[i + 2] = Math.round(rgba[i] * a)
    buf[i + 3] = rgba[i + 3]
  }
  return buf
}

const cache = new Map<number, NativeImage>()

/** Drop icon with crisp representations for 100%–200% scaling. */
export function trayIconImage(base = 16): NativeImage {
  const hit = cache.get(base)
  if (hit) return hit
  const img = nativeImage.createFromBitmap(toBitmap(base), { width: base, height: base, scaleFactor: 1 })
  for (const scale of [1.25, 1.5, 2]) {
    const s = Math.round(base * scale)
    img.addRepresentation({ scaleFactor: scale, width: s, height: s, buffer: toBitmap(s) })
  }
  cache.set(base, img)
  return img
}
