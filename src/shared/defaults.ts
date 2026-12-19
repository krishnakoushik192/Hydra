import type { Settings } from './types'

export const DEFAULT_SETTINGS: Settings = {
  intervalMin: 45,
  activeStart: '09:00',
  activeEnd: '23:00',
  goalMl: 3000,
  glassMl: 250,
  sound: true,
  walking: true,
  startWithWindows: false
}

/** "Later" pushes the reminder back this long. */
export const SNOOZE_MIN = 10
/** An ignored reminder nudges again after this long… */
export const NUDGE_EVERY_MIN = 10
/** …at most this many times, then Hydra gives up until the next interval. */
export const MAX_NUDGES = 3

/**
 * Character window size in DIPs. The character is ~112x149 at the bottom
 * centre; the rest is transparent, click-through room for speech bubbles.
 */
export const WIN_W = 220
export const WIN_H = 280
