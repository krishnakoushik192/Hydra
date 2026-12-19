import { Drip } from './drip'

const stage = document.getElementById('stage')!
const drip = new Drip(document.getElementById('drip')!)
drip.setFullness(0.3)
drip.startBlinking()

/* ---------------- Click-through hit testing ----------------
 * The main process keeps the window ignoring the mouse but forwarding moves
 * (see characterWindow.ts). Here we check whether the cursor is over an
 * element marked [data-hit] (Drip's actual shape, not its bounding box) and
 * only then ask main to catch clicks. Only state *changes* are sent over IPC.
 */
let interactive = false
let dragging = false

function setInteractive(value: boolean): void {
  if (value === interactive) return
  interactive = value
  window.drip.setInteractive(value)
}

function isOverDrip(x: number, y: number): boolean {
  const el = document.elementFromPoint(x, y)
  return !!el?.closest('[data-hit]')
}

window.addEventListener('mousemove', (e) => {
  if (!dragging) setInteractive(isOverDrip(e.clientX, e.clientY))
})
document.documentElement.addEventListener('mouseleave', () => {
  if (!dragging) setInteractive(false)
})

/* ---------------- Drag vs click ----------------
 * A press that moves more than a few pixels becomes a drag (main moves the
 * window); otherwise it is a click.
 */
const DRAG_THRESHOLD = 4
let press: { x: number; y: number; id: number } | null = null

stage.addEventListener('pointerdown', (e) => {
  if (e.button !== 0 || !isOverDrip(e.clientX, e.clientY)) return
  press = { x: e.screenX, y: e.screenY, id: e.pointerId }
  // Capture so we still get pointerup if the cursor outruns the window.
  stage.setPointerCapture(e.pointerId)
})

stage.addEventListener('pointermove', (e) => {
  if (!press || dragging) return
  if (Math.hypot(e.screenX - press.x, e.screenY - press.y) > DRAG_THRESHOLD) {
    dragging = true
    stage.classList.add('dragging')
    window.drip.dragStart()
  }
})

function endPress(e: PointerEvent, isCancel: boolean): void {
  if (!press) return
  if (dragging) {
    dragging = false
    stage.classList.remove('dragging')
    window.drip.dragEnd()
    // The window moved under the cursor: re-check whether we are still over Drip.
    setInteractive(isOverDrip(e.clientX, e.clientY))
  } else if (!isCancel) {
    drip.boop()
  }
  if (stage.hasPointerCapture(press.id)) stage.releasePointerCapture(press.id)
  press = null
}

stage.addEventListener('pointerup', (e) => endPress(e, false))
stage.addEventListener('pointercancel', (e) => endPress(e, true))
stage.addEventListener('lostpointercapture', (e) => endPress(e, true))

stage.addEventListener('contextmenu', (e) => {
  e.preventDefault()
  if (isOverDrip(e.clientX, e.clientY)) window.drip.showContextMenu()
})

/* ---------------- Pause when hidden ---------------- */
document.addEventListener('visibilitychange', () => {
  const hidden = document.visibilityState === 'hidden'
  document.body.classList.toggle('paused', hidden)
  if (hidden) drip.stopBlinking()
  else drip.startBlinking()
})
