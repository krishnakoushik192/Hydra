import '@fontsource-variable/inter'
import type { Settings, SettingsSnapshot } from '../../shared/types'

// macOS draws its window buttons on the left of our custom title bar.
if (navigator.userAgent.includes('Macintosh')) document.body.classList.add('mac')

const $ = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T

const goal = $<HTMLInputElement>('goal')
const goalOut = $<HTMLOutputElement>('goal-out')
const interval = $<HTMLInputElement>('interval')
const intervalOut = $<HTMLOutputElement>('interval-out')
const start = $<HTMLInputElement>('start')
const end = $<HTMLInputElement>('end')
const sound = $<HTMLInputElement>('sound')
const walking = $<HTMLInputElement>('walking')
const startup = $<HTMLInputElement>('startup')
const chips = $('glass-chips')
const savedEl = $('saved')

const GLASS_SIZES = [200, 250, 300, 500]
let snap: SettingsSnapshot | null = null

const litres = (ml: number): string => `${(ml / 1000).toFixed(2).replace(/\.?0+$/, '')} L`
const minutes = (m: number): string =>
  m < 60 ? `${m} min` : m % 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m / 60} hour${m > 60 ? 's' : ''}`

/* ---------------- render ---------------- */

function render(s: SettingsSnapshot): void {
  snap = s
  const st = s.settings
  // Don't fight the user while they drag a slider.
  if (document.activeElement !== goal) goal.value = String(st.goalMl)
  if (document.activeElement !== interval) interval.value = String(st.intervalMin)
  if (document.activeElement !== start) start.value = st.activeStart
  if (document.activeElement !== end) end.value = st.activeEnd
  sound.checked = st.sound
  walking.checked = st.walking
  startup.checked = st.startWithWindows
  goalOut.textContent = litres(st.goalMl)
  intervalOut.textContent = minutes(st.intervalMin)
  renderChips(st.glassMl)
  $('glass-hint').textContent = `${Math.ceil(st.goalMl / st.glassMl)} glasses of ${st.glassMl} ml a day`
  renderToday(s)
}

function renderChips(current: number): void {
  const sizes = GLASS_SIZES.includes(current) ? GLASS_SIZES : [...GLASS_SIZES, current].sort((a, b) => a - b)
  chips.replaceChildren(
    ...sizes.map((ml) => {
      const b = document.createElement('button')
      b.type = 'button'
      b.textContent = `${ml} ml`
      b.setAttribute('role', 'radio')
      b.setAttribute('aria-checked', String(ml === current))
      b.addEventListener('click', () => save({ glassMl: ml }))
      return b
    })
  )
}

function renderToday(s: SettingsSnapshot): void {
  const st = s.settings
  const today = s.history[s.history.length - 1]?.ml ?? 0
  const pct = Math.min(1, today / st.goalMl)
  $('today-l').textContent = litres(today)
  $('goal-l').textContent = litres(st.goalMl)
  $('today-glasses').textContent =
    `${Math.floor(today / st.glassMl)} of ${Math.ceil(st.goalMl / st.glassMl)} glasses`
  const circumference = 2 * Math.PI * 27
  const fg = $('ring-fg') as unknown as SVGCircleElement
  fg.style.strokeDasharray = String(circumference)
  fg.style.strokeDashoffset = String(circumference * (1 - pct))
  $('ring-pct').textContent = `${Math.round(pct * 100)}%`

  const max = Math.max(st.goalMl, ...s.history.map((d) => d.ml))
  const week = $('week')
  week.replaceChildren(
    ...s.history.map((d, i) => {
      const col = document.createElement('div')
      col.className = 'day' + (d.ml >= st.goalMl ? ' met' : '') + (i === s.history.length - 1 ? ' today' : '')
      const label = new Date(`${d.date}T12:00`).toLocaleDateString(undefined, { weekday: 'narrow' })
      col.title = `${new Date(`${d.date}T12:00`).toLocaleDateString(undefined, { weekday: 'long' })}: ${litres(d.ml)}`
      const bar = document.createElement('div')
      bar.className = 'bar'
      const fill = document.createElement('i')
      fill.style.height = `${Math.max(d.ml ? 6 : 0, (d.ml / max) * 100)}%`
      bar.append(fill)
      const name = document.createElement('span')
      name.textContent = label
      col.append(bar, name)
      return col
    })
  )
  // Goal line across the bars.
  week.style.setProperty('--goal', String(st.goalMl / max))
}

/* ---------------- save ---------------- */

let savedTimer: number | null = null
async function save(patch: Partial<Settings>): Promise<void> {
  const next = await window.settingsApi.update(patch)
  if (next) render(next)
  savedEl.textContent = 'Saved ✓'
  savedEl.classList.add('show')
  if (savedTimer) window.clearTimeout(savedTimer)
  savedTimer = window.setTimeout(() => savedEl.classList.remove('show'), 1400)
}

// Sliders: live label while dragging, save on release.
goal.addEventListener('input', () => (goalOut.textContent = litres(Number(goal.value))))
goal.addEventListener('change', () => save({ goalMl: Number(goal.value) }))
interval.addEventListener('input', () => (intervalOut.textContent = minutes(Number(interval.value))))
interval.addEventListener('change', () => save({ intervalMin: Number(interval.value) }))

function stepGoal(delta: number): void {
  if (!snap) return
  save({ goalMl: Math.min(6000, Math.max(1000, snap.settings.goalMl + delta)) })
}
$('goal-down').addEventListener('click', () => stepGoal(-250))
$('goal-up').addEventListener('click', () => stepGoal(250))

start.addEventListener('change', () => start.value && save({ activeStart: start.value }))
end.addEventListener('change', () => end.value && save({ activeEnd: end.value }))
sound.addEventListener('change', () => save({ sound: sound.checked }))
walking.addEventListener('change', () => save({ walking: walking.checked }))
startup.addEventListener('change', () => save({ startWithWindows: startup.checked }))

window.settingsApi.onChanged(render)
window.settingsApi.get().then((s) => s && render(s))
