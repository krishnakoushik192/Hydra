import { screen, type Display, type Point } from 'electron'
import { WIN_W, WIN_H } from '../shared/defaults'
import type { SavedPosition } from '../shared/types'

/** How close (DIP) a drop must land to the taskbar edge to snap onto it. */
const SNAP_DISTANCE = 48

/*
 * TASKBAR POSITIONING — why workArea:
 * Electron has no "where is the taskbar" API, but every Display has `bounds`
 * (the whole monitor) and `workArea` (the monitor minus the taskbar and any
 * docked app bars). With the usual bottom taskbar the bottom edge of the work
 * area IS the top edge of the taskbar, so a window whose bottom equals
 * workArea.bottom looks like it is standing on the taskbar.
 *
 * If the taskbar is on the top/left/right (or auto-hidden, where workArea ==
 * bounds) the work-area bottom is simply the bottom of the usable screen, so
 * Hydra still "stands on the floor" there. One rule covers every layout.
 *
 * All values are DIPs: Electron already divides by the display's scale factor,
 * so the same math works at 100%, 150%, 200% … and on mixed-DPI setups.
 */

/** Y at which the window's bottom touches the bottom of the work area. */
export function restingY(display: Display): number {
  const wa = display.workArea
  return wa.y + wa.height - WIN_H
}

/** First-run spot: standing on the taskbar, a bit left of the system tray. */
export function defaultPoint(display: Display = screen.getPrimaryDisplay()): Point {
  const wa = display.workArea
  return {
    x: Math.round(wa.x + wa.width - WIN_W - wa.width * 0.12),
    y: restingY(display)
  }
}

/** Keep the whole window inside the display's work area (never under the taskbar). */
export function clampToDisplay(p: Point, display: Display): Point {
  const wa = display.workArea
  return {
    x: Math.round(Math.min(Math.max(p.x, wa.x), wa.x + wa.width - WIN_W)),
    y: Math.round(Math.min(Math.max(p.y, wa.y), restingY(display)))
  }
}

/** The display a window at `p` mostly sits on. */
export function displayFor(p: Point): Display {
  return screen.getDisplayMatching({ x: p.x, y: p.y, width: WIN_W, height: WIN_H })
}

/** After a drag: clamp to the display it was dropped on and snap onto the taskbar if close. */
export function settle(p: Point): { point: Point; saved: SavedPosition } {
  const display = displayFor(p)
  let point = clampToDisplay(p, display)
  const onTaskbar = restingY(display) - point.y <= SNAP_DISTANCE
  if (onTaskbar) point = { ...point, y: restingY(display) }
  return { point, saved: toSaved(point, display, onTaskbar) }
}

export function toSaved(p: Point, display: Display, onTaskbar: boolean): SavedPosition {
  return {
    displayId: display.id,
    relX: p.x - display.workArea.x,
    relY: p.y - display.workArea.y,
    onTaskbar
  }
}

/**
 * Turn a saved position back into screen coordinates. If that monitor is gone
 * (laptop undocked) fall back to the primary display's taskbar instead of
 * leaving Hydra somewhere off-screen.
 */
export function restore(saved: SavedPosition | null): Point {
  const display = saved && screen.getAllDisplays().find((d) => d.id === saved.displayId)
  if (!saved || !display) return defaultPoint()
  const wa = display.workArea
  const p = { x: wa.x + saved.relX, y: saved.onTaskbar ? restingY(display) : wa.y + saved.relY }
  return clampToDisplay(p, display)
}
