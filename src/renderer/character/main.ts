import '@fontsource-variable/inter'
import { Character } from './character'
import { playChime } from './chime'
import type { ViewState } from '../../shared/types'

const stage = document.getElementById('stage')!
const drip = new Character(document.getElementById('drip')!)
const bubble = document.getElementById('bubble')!
const bTitle = bubble.querySelector('.b-title') as HTMLElement
const bSub = bubble.querySelector('.b-sub') as HTMLElement
const bBar = bubble.querySelector('.b-bar i') as HTMLElement
const bAmount = bubble.querySelector('.b-amount') as HTMLElement
const bActions = bubble.querySelector('.b-actions') as HTMLElement

let view: ViewState | null = null
drip.setFullness(0)
// Start paused: the window exists hidden until Hydra's first visit.
document.body.classList.add('paused')

/* ---------------- State from main ---------------- */

/** Animate only while Hydra is actually visible on screen. */
function setActive(active: boolean): void {
  document.body.classList.toggle('paused', !active)
  if (active) drip.startBlinking()
  else {
    drip.stopBlinking()
    setInteractive(false)
  }
}

window.hydra.onView((v) => {
  if (v.onScreen !== view?.onScreen) setActive(v.onScreen && document.visibilityState === 'visible')
  view = v
  drip.setMood(v.mood)
  drip.setFacing(v.facing)
  drip.setFullness(v.goalMl > 0 ? v.drankMl / v.goalMl : 0)
  renderBubble(v)
})

window.hydra.onEffect((effect) => {
  if (effect === 'chime') void playChime()
  else if (effect === 'nudge') drip.play('nudge', 900)
  else if (effect === 'celebrate') drip.celebrate()
})

/* ---------------- Speech bubble ---------------- */

const PROGRESS_BUBBLE_MS = 8000
let bubbleTimer: number | null = null
let bubbleKey = ''

function litres(ml: number): string {
  return `${(ml / 1000).toFixed(2).replace(/\.?0+$/, '')} L`
}

function renderBubble(v: ViewState): void {
  if (!v.bubble) {
    bubble.hidden = true
    bubbleKey = ''
    clearBubbleTimer()
    return
  }
  const pct = Math.min(100, Math.round((v.drankMl / v.goalMl) * 100))
  bBar.style.transform = `scaleX(${pct / 100})`
  bAmount.textContent = `${litres(v.drankMl)} / ${litres(v.goalMl)}`
  const glasses = Math.floor(v.drankMl / v.glassMl)
  const goalGlasses = Math.ceil(v.goalMl / v.glassMl)

  // Rebuild buttons only when the bubble kind changes (keeps hover/focus stable).
  const key = v.bubble
  if (key !== bubbleKey) {
    bubbleKey = key
    bActions.replaceChildren()
    if (v.bubble === 'reminder') {
      bActions.append(button('Done ✓', 'done', true), button('Later', 'later', false))
    } else {
      bActions.append(button(`+1 glass`, 'add-glass', true))
    }
  }

  if (v.bubble === 'reminder') {
    bTitle.textContent = 'Water time! 💧'
    bSub.textContent = `Drink a glass · ${v.glassMl} ml`
    clearBubbleTimer()
  } else {
    bTitle.textContent = v.drankMl >= v.goalMl ? 'Goal reached! 🎉' : 'Today'
    bSub.textContent = `${glasses} of ${goalGlasses} glasses`
    if (!bubble.matches(':hover')) armBubbleTimer()
  }
  bubble.dataset.kind = v.bubble
  bubble.hidden = false
}

function button(label: string, action: 'done' | 'later' | 'add-glass', primary: boolean): HTMLButtonElement {
  const b = document.createElement('button')
  b.textContent = label
  b.className = primary ? 'primary' : 'ghost'
  b.addEventListener('click', () => window.hydra.act(action))
  return b
}

/** The progress bubble closes itself after a while, unless the cursor is on it. */
function armBubbleTimer(): void {
  clearBubbleTimer()
  bubbleTimer = window.setTimeout(() => window.hydra.act('bubble-timeout'), PROGRESS_BUBBLE_MS)
}
function clearBubbleTimer(): void {
  if (bubbleTimer !== null) window.clearTimeout(bubbleTimer)
  bubbleTimer = null
}
bubble.addEventListener('pointerenter', clearBubbleTimer)
bubble.addEventListener('pointerleave', () => {
  if (view?.bubble === 'progress') armBubbleTimer()
})

/* ---------------- Click-through hit testing ----------------
 * The main process keeps the window ignoring the mouse but forwarding moves
 * (see characterWindow.ts). Here we check whether the cursor is over an
 * element marked [data-hit] (Hydra's actual shape or the bubble, not the
 * window rectangle) and only then ask main to catch clicks. Only state
 * *changes* are sent over IPC.
 */
let interactive = false
let dragging = false

function setInteractive(value: boolean): void {
  if (value === interactive) return
  interactive = value
  window.hydra.setInteractive(value)
}

function hitAt(x: number, y: number): Element | null {
  return document.elementFromPoint(x, y)?.closest('[data-hit]') ?? null
}

window.addEventListener('mousemove', (e) => {
  if (!dragging) setInteractive(!!hitAt(e.clientX, e.clientY))
})
document.documentElement.addEventListener('mouseleave', () => {
  if (!dragging) setInteractive(false)
})

/* ---------------- Drag, click, double-click on Hydra ----------------
 * A press that moves more than a few pixels becomes a drag (main moves the
 * window). Otherwise it's a click; two clicks close together are a
 * double-click, so a single click waits briefly before acting.
 */
const DRAG_THRESHOLD = 4
const DOUBLE_CLICK_MS = 260
let press: { x: number; y: number; id: number } | null = null
let clickTimer: number | null = null

function onHydra(x: number, y: number): boolean {
  return !!hitAt(x, y)?.matches('[data-drag]')
}

stage.addEventListener('pointerdown', (e) => {
  if (e.button !== 0 || !onHydra(e.clientX, e.clientY)) return
  press = { x: e.screenX, y: e.screenY, id: e.pointerId }
  // Capture so we still get pointerup if the cursor outruns the window.
  stage.setPointerCapture(e.pointerId)
})

stage.addEventListener('pointermove', (e) => {
  if (!press || dragging) return
  if (Math.hypot(e.screenX - press.x, e.screenY - press.y) > DRAG_THRESHOLD) {
    dragging = true
    stage.classList.add('dragging')
    window.hydra.dragStart()
  }
})

function endPress(e: PointerEvent, isCancel: boolean): void {
  if (!press) return
  const id = press.id
  press = null
  if (dragging) {
    dragging = false
    stage.classList.remove('dragging')
    window.hydra.dragEnd()
    // The window moved under the cursor: re-check whether we are still over Hydra.
    setInteractive(!!hitAt(e.clientX, e.clientY))
  } else if (!isCancel) {
    onClick()
  }
  if (stage.hasPointerCapture(id)) stage.releasePointerCapture(id)
}

function onClick(): void {
  if (clickTimer !== null) {
    // Second click in time: double-click → a little twirl.
    window.clearTimeout(clickTimer)
    clickTimer = null
    drip.play('spin', 900)
    return
  }
  clickTimer = window.setTimeout(() => {
    clickTimer = null
    drip.play('boop', 400)
    window.hydra.act('toggle-progress')
  }, DOUBLE_CLICK_MS)
}

stage.addEventListener('pointerup', (e) => endPress(e, false))
stage.addEventListener('pointercancel', (e) => endPress(e, true))
stage.addEventListener('lostpointercapture', (e) => endPress(e, true))

stage.addEventListener('contextmenu', (e) => {
  e.preventDefault()
  if (hitAt(e.clientX, e.clientY)) window.hydra.showContextMenu()
})

/* ---------------- Pause when hidden ---------------- */
document.addEventListener('visibilitychange', () => {
  setActive(document.visibilityState === 'visible' && !!view?.onScreen)
})
