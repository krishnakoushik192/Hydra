import type { Settings } from './types'

export const DEFAULT_SETTINGS: Settings = {
  intervalMin: 45,
  activeStart: '09:00',
  activeEnd: '23:00',
  goalGlasses: 8,
  glassMl: 250,
  sound: true,
  walking: true,
  startWithWindows: false
}

/**
 * Character window size in DIPs. Drip itself is ~104x121 at the bottom centre;
 * the rest is transparent, click-through room for speech bubbles.
 */
export const WIN_W = 220
export const WIN_H = 240
