/** Visual states Drip can be in. The main process decides which one is active. */
export type DripMood = 'idle' | 'walk' | 'sleepy' | 'thirsty' | 'happy'

export interface Settings {
  /** Minutes between reminders (15–120). */
  intervalMin: number
  /** Active hours, "HH:MM" 24h local time. */
  activeStart: string
  activeEnd: string
  goalGlasses: number
  glassMl: number
  sound: boolean
  walking: boolean
  startWithWindows: boolean
}

/**
 * Where Drip was last left. Stored relative to a display's work area (not as
 * absolute screen coordinates) so it survives monitors being rearranged,
 * resolution/DPI changes and the taskbar being resized.
 */
export interface SavedPosition {
  displayId: number
  relX: number
  relY: number
  /** True when Drip was sitting on the taskbar edge: we re-snap to it on restore. */
  onTaskbar: boolean
}

export interface StoreShape {
  settings: Settings
  position: SavedPosition | null
  /** Glasses per local date key "YYYY-MM-DD". Trimmed to the last 7 days. */
  history: Record<string, number>
  /** Epoch ms until which reminders are paused (0 = not paused). */
  pausedUntil: number
  /** Date key on which the user chose "Hide for today". */
  hiddenForDate: string | null
}
