/** Visual states Hydra can be in. The main process decides which one is active. */
export type HydraMood = 'idle' | 'walk' | 'sleepy' | 'thirsty' | 'happy'

/** Which speech bubble (if any) is open above Hydra. */
export type Bubble = 'reminder' | 'progress' | null

export interface Settings {
  /** Minutes between reminders (15–120). */
  intervalMin: number
  /** Active hours, "HH:MM" 24h local time. */
  activeStart: string
  activeEnd: string
  /** Daily goal in millilitres. */
  goalMl: number
  /** One "glass" in millilitres. */
  glassMl: number
  sound: boolean
  walking: boolean
  startWithWindows: boolean
}

/**
 * Where Hydra was last left. Stored relative to a display's work area (not as
 * absolute screen coordinates) so it survives monitors being rearranged,
 * resolution/DPI changes and the taskbar being resized.
 */
export interface SavedPosition {
  displayId: number
  relX: number
  relY: number
  /** True when Hydra was sitting on the taskbar edge: we re-snap to it on restore. */
  onTaskbar: boolean
}

export interface StoreShape {
  settings: Settings
  position: SavedPosition | null
  /** Millilitres drunk per local date key "YYYY-MM-DD". Trimmed to the last 7 days. */
  history: Record<string, number>
  /** Epoch ms until which reminders are paused (0 = not paused). */
  pausedUntil: number
  /** Date key on which the user chose "Hide for today". */
  hiddenForDate: string | null
}

/** What the settings window shows: current settings plus the last 7 days. */
export interface SettingsSnapshot {
  settings: Settings
  /** Oldest first, always 7 entries (missing days are 0). */
  history: { date: string; ml: number }[]
}

/** Everything the character page needs to draw itself. Sent main → renderer. */
export interface ViewState {
  /** False while Hydra is off screen: the page pauses all animation. */
  onScreen: boolean
  mood: HydraMood
  bubble: Bubble
  /** Direction Hydra is facing/walking. */
  facing: 'left' | 'right'
  drankMl: number
  goalMl: number
  glassMl: number
}

/** One-shot effects main asks the page to play. */
export type HydraEffect = 'chime' | 'nudge' | 'celebrate'

/** Things the user did on the character page. Sent renderer → main. */
export type HydraAction = 'done' | 'later' | 'add-glass' | 'toggle-progress' | 'bubble-timeout'
