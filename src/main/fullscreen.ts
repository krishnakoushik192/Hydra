/*
 * FULLSCREEN DETECTION — why a native call:
 * Electron can't see other apps' windows. Windows itself answers "is now a
 * good time to bother the user?" via SHQueryUserNotificationState, the same
 * check it uses before showing its own notifications. koffi lets us call it
 * without compiling a native module.
 */
import koffi from 'koffi'

// QUERY_USER_NOTIFICATION_STATE values that mean "don't pop up on screen".
const QUNS_NOT_PRESENT = 1 // screen saver / locked / fast user switching
const QUNS_BUSY = 2 // fullscreen app (video, browser F11, borderless game)
const QUNS_RUNNING_D3D_FULL_SCREEN = 3 // exclusive-fullscreen game
const QUNS_PRESENTATION_MODE = 4 // presentation mode

type QueryFn = (out: number[]) => number
let query: QueryFn | null = null

// Windows only. On macOS we never treat the user as busy (macOS Focus modes
// already hold back notifications, and fullscreen apps live in their own Space).
if (process.platform === 'win32') {
  try {
    const shell32 = koffi.load('shell32.dll')
    query = shell32.func('long __stdcall SHQueryUserNotificationState(_Out_ int *pquns)') as QueryFn
  } catch (err) {
    // Not fatal: without it we simply never treat the user as busy.
    console.warn('[hydra] fullscreen detection unavailable:', err)
  }
}

/** True when a fullscreen app/game/presentation is in front, or the user isn't at the screen. */
export function isUserBusy(): boolean {
  if (!query) return false
  try {
    const out = [0]
    if (query(out) !== 0) return false
    const state = out[0]
    return (
      state === QUNS_NOT_PRESENT ||
      state === QUNS_BUSY ||
      state === QUNS_RUNNING_D3D_FULL_SCREEN ||
      state === QUNS_PRESENTATION_MODE
    )
  } catch {
    return false
  }
}
