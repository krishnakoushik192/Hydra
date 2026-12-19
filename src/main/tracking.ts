import { storage, getSettings } from './storage'

const KEEP_DAYS = 7

/** Local-time date key "YYYY-MM-DD". Local, not UTC, so "today" flips at the user's midnight. */
export function dayKey(d: Date = new Date()): string {
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${m}-${day}`
}

/**
 * Millilitres drunk today. There is no explicit "reset" job: history is keyed
 * by date, so at midnight today's key simply has no entry yet and reads 0.
 * That also works when the PC was asleep at midnight.
 */
export function todayMl(): number {
  return storage.get('history')[dayKey()] ?? 0
}

/** Log one glass for today and return the new total. */
export function addGlass(): number {
  const history = { ...storage.get('history') }
  const key = dayKey()
  history[key] = (history[key] ?? 0) + getSettings().glassMl
  storage.set('history', trim(history))
  return history[key]
}

/** The last 7 days including today, oldest first, with 0 for days without data. */
export function lastSevenDays(): { date: string; ml: number }[] {
  const history = storage.get('history')
  const days: { date: string; ml: number }[] = []
  for (let i = KEEP_DAYS - 1; i >= 0; i--) {
    const d = new Date()
    d.setDate(d.getDate() - i)
    const key = dayKey(d)
    days.push({ date: key, ml: history[key] ?? 0 })
  }
  return days
}

/** Keep only the last 7 days. */
function trim(history: Record<string, number>): Record<string, number> {
  const keys = Object.keys(history).sort().slice(-KEEP_DAYS)
  return Object.fromEntries(keys.map((k) => [k, history[k]]))
}

/** "1.25 L" style formatting. */
export function litres(ml: number): string {
  return `${(ml / 1000).toFixed(ml % 1000 === 0 ? 0 : 2).replace(/0$/, '')} L`
}
