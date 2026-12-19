/*
 * Tiny anti-aliased rasteriser for Hydra's water-drop icon. Pure code (no
 * Electron, no Node APIs) so it is shared by the tray icon at runtime and by
 * scripts/make-icons.mjs, which writes the app/installer icon at build time.
 */

// Drop geometry in unit space (0..1): round belly + cone up to a pointed tip.
const CX = 0.5
const CY = 0.63
const R = 0.33
const TIP_Y = 0.04
const D = CY - TIP_Y
const TAN = R / Math.sqrt(D * D - R * R)
const TANGENT_Y = TIP_Y + (D * D - R * R) / D

type RGB = [number, number, number]
const TOP: RGB = [0x9d, 0xf0, 0xdc]
const BOTTOM: RGB = [0x4a, 0x9f, 0xe3]
const EYE: RGB = [0x16, 0x38, 0x5c]
const WHITE: RGB = [0xff, 0xff, 0xff]
const BG_TOP: RGB = [0x1c, 0x1c, 0x1c]
const BG_BOTTOM: RGB = [0x0b, 0x0b, 0x0b]
const GOLD: RGB = [0xd4, 0xaf, 0x37]

function insideDrop(x: number, y: number): boolean {
  const dx = x - CX
  const dy = y - CY
  if (dx * dx + dy * dy <= R * R) return true
  return y >= TIP_Y && y <= TANGENT_Y && Math.abs(dx) <= (y - TIP_Y) * TAN
}

const inCircle = (x: number, y: number, cx: number, cy: number, r: number): boolean =>
  (x - cx) ** 2 + (y - cy) ** 2 <= r * r

function inRoundedSquare(x: number, y: number, margin: number, radius: number): boolean {
  const lo = margin
  const hi = 1 - margin
  if (x < lo || x > hi || y < lo || y > hi) return false
  const cx = Math.min(Math.max(x, lo + radius), hi - radius)
  const cy = Math.min(Math.max(y, lo + radius), hi - radius)
  return (x - cx) ** 2 + (y - cy) ** 2 <= radius * radius
}

const mix = (a: RGB, b: RGB, t: number): RGB => [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * t) as RGB

export interface DropIconOptions {
  /** Dark rounded-square app-icon background (for the installer/app icon). */
  background?: boolean
  /** Draw the little eyes (only readable at 24 px and up). */
  face?: boolean
}

/** Returns straight-alpha RGBA pixels, size × size × 4. */
export function renderDropIcon(size: number, opts: DropIconOptions = {}): Uint8Array {
  const SS = size >= 256 ? 3 : 4 // supersampling per axis
  const out = new Uint8Array(size * size * 4)
  // With a background the drop sits inside the square with breathing room.
  const BG_MARGIN = 0.09
  const scale = opts.background ? 0.6 : 1
  const offset = (1 - scale) / 2 + (opts.background ? 0.02 : 0)

  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      let n = 0
      let r = 0
      let g = 0
      let b = 0
      for (let sy = 0; sy < SS; sy++) {
        for (let sx = 0; sx < SS; sx++) {
          const X = (px + (sx + 0.5) / SS) / size
          const Y = (py + (sy + 0.5) / SS) / size
          const x = (X - (1 - scale) / 2) / scale
          const y = (Y - offset) / scale
          let c: RGB | null = null
          if (insideDrop(x, y)) {
            // tall highlight on the left of the belly (a round dot reads as a third eye)
            if (((x - 0.3) / 0.032) ** 2 + ((y - 0.6) / 0.085) ** 2 <= 1) c = WHITE
            else if (opts.face && (inCircle(x, y, 0.4, 0.66, 0.05) || inCircle(x, y, 0.6, 0.66, 0.05))) c = EYE
            else c = mix(TOP, BOTTOM, Math.min(1, Math.max(0, (y - 0.2) / 0.75)))
          } else if (opts.background && inRoundedSquare(X, Y, BG_MARGIN, 0.2)) {
            // thin gold rim just inside the edge, dark gradient elsewhere
            const rim = !inRoundedSquare(X, Y, BG_MARGIN + 0.012, 0.188)
            c = rim ? mix(GOLD, BG_BOTTOM, 0.35) : mix(BG_TOP, BG_BOTTOM, Y)
          }
          if (!c) continue
          n++
          r += c[0]
          g += c[1]
          b += c[2]
        }
      }
      if (!n) continue
      const i = (py * size + px) * 4
      out[i] = Math.round(r / n)
      out[i + 1] = Math.round(g / n)
      out[i + 2] = Math.round(b / n)
      out[i + 3] = Math.round((n / (SS * SS)) * 255)
    }
  }
  return out
}
