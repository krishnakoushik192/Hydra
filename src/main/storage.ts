import Store from 'electron-store'
import type { Settings, StoreShape } from '../shared/types'
import { DEFAULT_SETTINGS } from '../shared/defaults'

/**
 * All persistent data lives in one JSON file in %APPDATA%\drip\drip.json.
 * No backend, no login.
 */
export const storage = new Store<StoreShape>({
  name: 'drip',
  defaults: {
    settings: DEFAULT_SETTINGS,
    position: null,
    history: {},
    pausedUntil: 0,
    hiddenForDate: null
  }
})

/**
 * Settings merged over the defaults, so a settings object saved by an older
 * version (missing newer keys) still yields a complete Settings.
 */
export function getSettings(): Settings {
  return { ...DEFAULT_SETTINGS, ...storage.get('settings') }
}

const clamp = (n: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, n))
const isTime = (s: unknown): s is string => typeof s === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(s)

/**
 * Apply a partial settings change coming from the UI. Everything is validated
 * here in the main process: the settings page is never trusted with ranges.
 */
export function updateSettings(patch: Partial<Settings>): Settings {
  const s = { ...getSettings() }
  if (typeof patch.intervalMin === 'number') s.intervalMin = Math.round(clamp(patch.intervalMin, 15, 120))
  if (isTime(patch.activeStart)) s.activeStart = patch.activeStart
  if (isTime(patch.activeEnd)) s.activeEnd = patch.activeEnd
  if (typeof patch.goalMl === 'number') s.goalMl = Math.round(clamp(patch.goalMl, 500, 8000))
  if (typeof patch.glassMl === 'number') s.glassMl = Math.round(clamp(patch.glassMl, 50, 1000))
  for (const key of ['sound', 'walking', 'startWithWindows'] as const) {
    if (typeof patch[key] === 'boolean') s[key] = patch[key]
  }
  storage.set('settings', s)
  return s
}
