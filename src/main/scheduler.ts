import { EventEmitter } from 'events'
import { powerMonitor } from 'electron'
import { getSettings, storage } from './storage'
import { dayKey } from './tracking'
import { MAX_NUDGES, NUDGE_EVERY_MIN, SNOOZE_MIN } from '../shared/defaults'

const MIN = 60_000
const TICK_MS = 15_000
/** After waking up, wait at least this long before reminding. */
const WAKE_GRACE_MS = 60_000

/**
 * The ONE timer for reminders, living in the main process.
 *
 * Events:
 *  - 'remind'          a reminder just became due
 *  - 'nudge' (n)       still due and ignored: gentle nudge number n (1..MAX_NUDGES)
 *  - 'still-due'       fired every tick while due (lets the UI catch up, e.g. after fullscreen ends)
 *  - 'expire'          ignored too long: give up until the next interval
 *  - 'cancel'          was due, but reminders just became disallowed (pause, hours ended…)
 *  - 'day-changed'     local midnight passed: today's total is back to 0
 *
 * SLEEP/WAKE — why timestamps and a short tick instead of setTimeout(45 min):
 * Timers don't run while Windows sleeps, and a long setTimeout can fire late
 * or in a burst on wake. We store the absolute time the next reminder is due
 * and simply compare it with Date.now() every 15 s. After sleep the very next
 * tick sees the real clock, so nothing replays and nothing is lost. On wake we
 * also add a short grace period so Hydra doesn't jump at you the second the
 * lid opens.
 */
export class Scheduler extends EventEmitter {
  private nextDueAt: number | null = null
  private due = false
  private nudges = 0
  private lastPromptAt = 0
  private locked = false
  private started = false
  /** When the current full-interval countdown began (null for snoozes). */
  private countdownFrom: number | null = null
  private day = dayKey()
  private timer: NodeJS.Timeout | null = null

  start(): void {
    if (this.timer) return
    this.timer = setInterval(() => this.tick(), TICK_MS)
    powerMonitor.on('resume', () => this.onWake())
    powerMonitor.on('unlock-screen', () => {
      this.locked = false
      this.onWake()
    })
    powerMonitor.on('lock-screen', () => {
      this.locked = true
    })
    this.tick()
  }

  get isDue(): boolean {
    return this.due
  }

  /** Ms until the next reminder, or null when reminders are off right now. */
  get msUntilNext(): number | null {
    return this.nextDueAt === null ? null : Math.max(0, this.nextDueAt - Date.now())
  }

  /** Reminders allowed right now? (active hours, not paused, not hidden for today) */
  allowed(now = Date.now()): boolean {
    if (storage.get('pausedUntil') > now) return false
    if (storage.get('hiddenForDate') === dayKey(new Date(now))) return false
    return inActiveHours(new Date(now))
  }

  tick(now = Date.now()): void {
    const today = dayKey(new Date(now))
    if (today !== this.day) {
      this.day = today
      this.emit('day-changed')
    }

    if (!this.allowed(now)) {
      if (this.due) {
        this.due = false
        this.emit('cancel')
      }
      // Restart the countdown fresh once reminders are allowed again.
      this.nextDueAt = null
      return
    }
    // Nobody is at a locked screen; keep the countdown frozen-ish until unlock.
    if (this.locked) return

    const intervalMs = getSettings().intervalMin * MIN
    if (this.nextDueAt === null) {
      // Dev aid: HYDRA_FIRST_REMINDER_SEC=10 makes the first reminder come quickly.
      const debugSec = Number(process.env['HYDRA_FIRST_REMINDER_SEC'])
      const first = !this.started && debugSec > 0 ? debugSec * 1000 : intervalMs
      this.started = true
      this.nextDueAt = now + first
      this.countdownFrom = now
      return
    }

    if (!this.due) {
      if (now >= this.nextDueAt) {
        this.due = true
        this.nudges = 0
        this.lastPromptAt = now
        this.emit('remind')
      }
      return
    }

    // Due and not answered yet.
    if (now - this.lastPromptAt >= NUDGE_EVERY_MIN * MIN) {
      if (this.nudges < MAX_NUDGES) {
        this.nudges++
        this.lastPromptAt = now
        this.emit('nudge', this.nudges)
      } else {
        this.due = false
        this.nextDueAt = now + intervalMs
        this.countdownFrom = now
        this.emit('expire')
      }
      return
    }
    this.emit('still-due')
  }

  /** User drank: next reminder one full interval from now. */
  done(): void {
    this.due = false
    this.countdownFrom = Date.now()
    this.nextDueAt = this.countdownFrom + getSettings().intervalMin * MIN
  }

  /** "Later": try again in 10 minutes. */
  snooze(): void {
    this.due = false
    this.countdownFrom = null
    this.nextDueAt = Date.now() + SNOOZE_MIN * MIN
  }

  /** Fire a reminder immediately (tray "Remind me now"). Ignores pause/hours on purpose. */
  remindNow(): void {
    this.due = true
    this.nudges = 0
    this.lastPromptAt = Date.now()
    this.emit('remind')
  }

  /** Re-evaluate right away (after pause/hide changes). */
  refresh(): void {
    this.tick()
  }

  /**
   * The interval or active hours changed: re-time the countdown from when it
   * last started (so going 45 → 30 min, with 35 min already passed, reminds in
   * about a minute instead of restarting from zero).
   */
  settingsChanged(): void {
    if (!this.due && this.nextDueAt !== null && this.countdownFrom !== null) {
      const intervalMs = getSettings().intervalMin * MIN
      this.nextDueAt = Math.max(Date.now() + 30_000, this.countdownFrom + intervalMs)
    }
    this.tick()
  }

  private onWake(): void {
    const now = Date.now()
    if (this.due) this.lastPromptAt = now
    else if (this.nextDueAt !== null && this.nextDueAt < now + WAKE_GRACE_MS) {
      this.nextDueAt = now + WAKE_GRACE_MS
    }
    this.tick(now)
  }
}

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number)
  return (h % 24) * 60 + (m || 0)
}

/** Supports ranges that cross midnight, e.g. 09:00–00:00 or 22:00–02:00. */
export function inActiveHours(d: Date): boolean {
  const { activeStart, activeEnd } = getSettings()
  const s = toMinutes(activeStart)
  const e = toMinutes(activeEnd)
  const m = d.getHours() * 60 + d.getMinutes()
  if (s === e) return true // same start and end = all day
  return s < e ? m >= s && m < e : m >= s || m < e
}
