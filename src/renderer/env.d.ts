import type { DripApi } from '../shared/ipc'

declare global {
  interface Window {
    drip: DripApi
  }
}

export {}
