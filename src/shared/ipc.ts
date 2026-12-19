import type { HydraAction, HydraEffect, Settings, SettingsSnapshot, ViewState } from './types'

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
  setInteractive: 'hydra:set-interactive',
  dragStart: 'hydra:drag-start',
  dragEnd: 'hydra:drag-end',
  showContextMenu: 'hydra:context-menu',
  action: 'hydra:action',
  // main → renderer
  view: 'hydra:view',
  effect: 'hydra:effect'
} as const

/** The API the character preload exposes as `window.hydra`. */
export interface HydraApi {
  /** true = capture the mouse (cursor is over Hydra), false = click-through. */
  setInteractive(interactive: boolean): void
  dragStart(): void
  dragEnd(): void
  showContextMenu(): void
  act(action: HydraAction): void
  onView(cb: (view: ViewState) => void): void
  onEffect(cb: (effect: HydraEffect) => void): void
}
