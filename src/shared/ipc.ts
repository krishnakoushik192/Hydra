import type { DripAction, DripEffect, ViewState } from './types'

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
