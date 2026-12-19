import type { DripAction, DripEffect, Settings, SettingsSnapshot, ViewState } from './types'

/** Channels used by the settings window. */
export const SETTINGS_IPC = {
  get: 'settings:get',
  update: 'settings:update',
  /** main → settings page: something changed elsewhere (tray, a logged glass). */
  changed: 'settings:changed'
} as const

/** The API the settings preload exposes as `window.settingsApi`. */
export interface SettingsApi {
  get(): Promise<SettingsSnapshot>
  update(patch: Partial<Settings>): Promise<SettingsSnapshot>
  onChanged(cb: (snap: SettingsSnapshot) => void): void
}

/** IPC channel names: the single source of truth shared by main, preload and renderer. */
export const IPC = {
  // renderer → main
  setInteractive: 'drip:set-interactive',
  dragStart: 'drip:drag-start',
  dragEnd: 'drip:drag-end',
  showContextMenu: 'drip:context-menu',
  action: 'drip:action',
  // main → renderer
  view: 'drip:view',
  effect: 'drip:effect'
} as const

/** The API the character preload exposes as `window.drip`. */
export interface DripApi {
  /** true = capture the mouse (cursor is over Drip), false = click-through. */
  setInteractive(interactive: boolean): void
  dragStart(): void
  dragEnd(): void
  showContextMenu(): void
  act(action: DripAction): void
  onView(cb: (view: ViewState) => void): void
  onEffect(cb: (effect: DripEffect) => void): void
}
