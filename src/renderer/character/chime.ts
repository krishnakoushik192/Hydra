/**
 * A soft two-note "plink", synthesised with Web Audio so the app ships no
 * sound files. The AudioContext is created lazily and suspended again after
 * playing, so it costs nothing while idle.
 */
let ctx: AudioContext | null = null

export async function playChime(): Promise<void> {
  ctx ??= new AudioContext()
  if (ctx.state === 'suspended') await ctx.resume()
  const t0 = ctx.currentTime + 0.02
  plink(ctx, t0, 1180, 620)
  plink(ctx, t0 + 0.18, 1560, 820)
  window.setTimeout(() => void ctx?.suspend(), 1200)
}

/** One water-drop sound: a sine that slides down in pitch with a quick decay. */
function plink(ac: AudioContext, t: number, from: number, to: number): void {
  const osc = ac.createOscillator()
  const gain = ac.createGain()
  osc.type = 'sine'
  osc.frequency.setValueAtTime(from, t)
  osc.frequency.exponentialRampToValueAtTime(to, t + 0.16)
  gain.gain.setValueAtTime(0.0001, t)
  gain.gain.exponentialRampToValueAtTime(0.12, t + 0.012)
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.45)
  osc.connect(gain).connect(ac.destination)
  osc.start(t)
  osc.stop(t + 0.5)
}
