import type { DripMood } from '../../shared/types'

/**
 * Drip, drawn as inline SVG (original artwork, no external assets).
 *
 * The drop body is pale "glass"; the coloured water inside is clipped to the
 * drop shape and slides up/down to show how full Drip is (today's progress).
 * Moods are pure CSS: the root gets `mood-<name>` and the stylesheet decides
 * which eyes/mouth/props are visible and which animation runs.
 */

// Drop outline in a 120x140 viewBox: pointed top at y=8, round belly bottoming at y=132.
const DROP = 'M60 8 C48 30 16 56 16 88 A44 44 0 0 0 104 88 C104 56 72 30 60 8 Z'
const DROP_TOP = 8
const DROP_BOTTOM = 132

const SVG = `
<svg class="drip-svg" viewBox="0 0 120 140" xmlns="http://www.w3.org/2000/svg" aria-label="Drip">
  <defs>
    <linearGradient id="g-glass" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#F2FCFF"/>
      <stop offset="1" stop-color="#D6F1FF"/>
    </linearGradient>
    <linearGradient id="g-water" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#9DF0DC"/>
      <stop offset="0.55" stop-color="#6BCBEA"/>
      <stop offset="1" stop-color="#4A9FE3"/>
    </linearGradient>
    <clipPath id="clip-drop"><path d="${DROP}"/></clipPath>
  </defs>

  <g class="feet">
    <ellipse class="foot foot-l" cx="46" cy="133" rx="9" ry="5" fill="#5BAEE6"/>
    <ellipse class="foot foot-r" cx="74" cy="133" rx="9" ry="5" fill="#5BAEE6"/>
  </g>

  <g class="body" data-hit data-drag>
    <path d="${DROP}" fill="url(#g-glass)"/>
    <g clip-path="url(#clip-drop)">
      <g class="water">
        <path d="M-40 0 Q-30 -5 -20 0 T0 0 T20 0 T40 0 T60 0 T80 0 T100 0 T120 0 T140 0 V150 H-40 Z" fill="url(#g-water)"/>
      </g>
    </g>
    <path d="${DROP}" fill="none" stroke="#7CCBEF" stroke-width="2.5" stroke-linejoin="round"/>
    <ellipse cx="38" cy="66" rx="6" ry="13" fill="#FFFFFF" opacity="0.75" transform="rotate(28 38 66)"/>
    <circle cx="46" cy="44" r="2.6" fill="#FFFFFF" opacity="0.8"/>

    <g class="face">
      <ellipse class="cheek" cx="37" cy="103" rx="6.5" ry="3.6" fill="#FF9DB4" opacity="0.55"/>
      <ellipse class="cheek" cx="83" cy="103" rx="6.5" ry="3.6" fill="#FF9DB4" opacity="0.55"/>

      <g class="brows" stroke="#16385C" stroke-width="2.2" stroke-linecap="round" fill="none">
        <path d="M40 82 Q46 79 52 77"/>
        <path d="M80 82 Q74 79 68 77"/>
      </g>

      <g class="eyes eyes-open">
        <g class="pupils">
          <ellipse cx="47" cy="91" rx="5.4" ry="7" fill="#16385C"/>
          <ellipse cx="73" cy="91" rx="5.4" ry="7" fill="#16385C"/>
          <circle cx="49" cy="88" r="2" fill="#FFFFFF"/>
          <circle cx="75" cy="88" r="2" fill="#FFFFFF"/>
        </g>
      </g>
      <g class="eyes-closed" stroke="#16385C" stroke-width="2.6" stroke-linecap="round" fill="none">
        <path d="M41 92 Q47 96 53 92"/>
        <path d="M67 92 Q73 96 79 92"/>
      </g>
      <g class="eyes-happy" stroke="#16385C" stroke-width="2.8" stroke-linecap="round" fill="none">
        <path d="M41 93 Q47 85 53 93"/>
        <path d="M67 93 Q73 85 79 93"/>
      </g>

      <path class="mouth m-smile" d="M54 102 Q60 108.5 66 102" fill="none" stroke="#16385C" stroke-width="2.6" stroke-linecap="round"/>
      <path class="mouth m-frown" d="M54 106 Q60 100.5 66 106" fill="none" stroke="#16385C" stroke-width="2.6" stroke-linecap="round"/>
      <path class="mouth m-open" d="M52 101 Q60 101 68 101 Q66 112 60 112 Q54 112 52 101 Z" fill="#16385C"/>
      <ellipse class="mouth m-o" cx="60" cy="105" rx="2.6" ry="3" fill="#16385C"/>
    </g>
  </g>

  <path class="arm" d="M101 100 Q110 96 113 86" fill="none" stroke="#7CCBEF" stroke-width="3" stroke-linecap="round"/>
</svg>

<svg class="glass" viewBox="0 0 30 40" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <path d="M4 4 H26 L23 37 H7 Z" fill="rgba(255,255,255,0.55)" stroke="#8FB8D6" stroke-width="2" stroke-linejoin="round"/>
  <path d="M8 31 H22 L21.5 35 H8.5 Z" fill="#BFE6F7"/>
</svg>

<div class="zzz" aria-hidden="true"><span>z</span><span>z</span><span>z</span></div>
<div class="sparkles" aria-hidden="true"></div>
`

export class Drip {
  private readonly el: HTMLElement
  private readonly water: SVGGElement
  private readonly sparkles: HTMLElement
  private blinkTimer: number | null = null
  private mood: DripMood = 'idle'

  constructor(el: HTMLElement) {
    this.el = el
    el.innerHTML = SVG
    this.water = el.querySelector('.water') as SVGGElement
    this.sparkles = el.querySelector('.sparkles') as HTMLElement
    this.setMood('idle')
  }

  setMood(mood: DripMood): void {
    this.el.classList.remove(`mood-${this.mood}`)
    this.mood = mood
    this.el.classList.add(`mood-${mood}`)
  }

  setFacing(facing: 'left' | 'right'): void {
    this.el.classList.toggle('facing-right', facing === 'right')
  }

  /** 0 = empty, 1 = full. Moves the water surface inside the drop. */
  setFullness(f: number): void {
    const clamped = Math.min(1, Math.max(0, f))
    // Keep a sliver of water even at 0 so Drip never looks broken, and leave
    // the pointed tip clear at 1 so the surface stays visible.
    const visible = 0.08 + clamped * 0.8
    const y = DROP_BOTTOM - visible * (DROP_BOTTOM - DROP_TOP)
    this.water.style.transform = `translateY(${y}px)`
  }

  /** Random, occasional blinks: a single short timeout chain, not a loop. */
  startBlinking(): void {
    if (this.blinkTimer !== null) return
    const schedule = (): void => {
      this.blinkTimer = window.setTimeout(() => {
        this.blinkOnce()
        if (Math.random() < 0.18) window.setTimeout(() => this.blinkOnce(), 260)
        schedule()
      }, 2500 + Math.random() * 4000)
    }
    schedule()
  }

  stopBlinking(): void {
    if (this.blinkTimer !== null) window.clearTimeout(this.blinkTimer)
    this.blinkTimer = null
  }

  /** Restart a one-shot CSS animation class. */
  play(cls: 'boop' | 'nudge' | 'spin' | 'jump', ms: number): void {
    this.el.classList.remove(cls)
    void this.el.offsetWidth // reflow so the animation restarts on rapid triggers
    this.el.classList.add(cls)
    window.setTimeout(() => this.el.classList.remove(cls), ms)
  }

  /** Burst of sparkles; DOM nodes are created for the burst and removed after. */
  celebrate(): void {
    this.play('jump', 700)
    const n = 8
    for (let i = 0; i < n; i++) {
      const s = document.createElement('i')
      const angle = (i / n) * Math.PI * 2 + Math.random() * 0.4
      const dist = 52 + Math.random() * 18
      s.style.setProperty('--dx', `${Math.cos(angle) * dist}px`)
      s.style.setProperty('--dy', `${Math.sin(angle) * dist - 20}px`)
      s.style.animationDelay = `${Math.random() * 120}ms`
      this.sparkles.appendChild(s)
    }
    window.setTimeout(() => this.sparkles.replaceChildren(), 1200)
  }

  private blinkOnce(): void {
    this.el.classList.add('blink')
    window.setTimeout(() => this.el.classList.remove('blink'), 130)
  }
}
