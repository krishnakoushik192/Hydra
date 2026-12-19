import type { HydraMood } from '../../shared/types'

/**
 * The companion: a chibi, figurine-style version of the user, drawn as inline
 * SVG in code (no photo or external assets are bundled). Dark hair, clear
 * rectangular glasses, beard, green gingham shirt open over a black tee, a
 * smartwatch, and a water bottle whose level shows today's progress.
 *
 * The "3D" look comes from shading: radial gradients for highlights and
 * shadows on the head, hair, clothes and shoes, plus soft contact shadows.
 *
 * Moods are pure CSS: the root gets `mood-<name>` and the stylesheet decides
 * which eyes/mouth/arm are visible and which animation runs.
 */

const SKIN_HI = '#dca27a'
const SKIN = '#c4865e'
const SKIN_LO = '#a3683f'
const HAIR = '#1c1613'
const INK = '#1a1310'
const LIP = '#5b2f22'

// Bottle body in its own 14x28 space; water rises from y=26 (empty) to y=6 (full).
const BOTTLE_EMPTY_Y = 26
const BOTTLE_FULL_Y = 6

const SVG = `
<svg class="drip-svg" viewBox="0 0 120 160" xmlns="http://www.w3.org/2000/svg" aria-label="Your water buddy">
  <defs>
    <radialGradient id="g-skin" cx="0.38" cy="0.32" r="0.75">
      <stop offset="0" stop-color="${SKIN_HI}"/>
      <stop offset="0.55" stop-color="${SKIN}"/>
      <stop offset="1" stop-color="${SKIN_LO}"/>
    </radialGradient>
    <radialGradient id="g-hair" cx="0.35" cy="0.2" r="0.9">
      <stop offset="0" stop-color="#3a2f29"/>
      <stop offset="0.5" stop-color="${HAIR}"/>
      <stop offset="1" stop-color="#0d0a08"/>
    </radialGradient>
    <linearGradient id="g-tee" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#34373d"/>
      <stop offset="0.5" stop-color="#202226"/>
      <stop offset="1" stop-color="#141518"/>
    </linearGradient>
    <linearGradient id="g-pants" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#3a3d44"/>
      <stop offset="1" stop-color="#1b1c20"/>
    </linearGradient>
    <radialGradient id="g-shoe" cx="0.35" cy="0.3" r="0.8">
      <stop offset="0" stop-color="#5a5e66"/>
      <stop offset="1" stop-color="#25272b"/>
    </radialGradient>
    <pattern id="gingham" width="5" height="5" patternUnits="userSpaceOnUse">
      <rect width="5" height="5" fill="#e2e9df"/>
      <rect width="2.5" height="5" fill="#7a9276" opacity="0.62"/>
      <rect width="5" height="2.5" fill="#7a9276" opacity="0.62"/>
    </pattern>
    <!-- side-lit shading laid over flat fills to make them read as round -->
    <linearGradient id="g-shade" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#fff" stop-opacity="0.22"/>
      <stop offset="0.45" stop-color="#fff" stop-opacity="0"/>
      <stop offset="1" stop-color="#000" stop-opacity="0.28"/>
    </linearGradient>
    <linearGradient id="g-water" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#9df0dc"/>
      <stop offset="1" stop-color="#4a9fe3"/>
    </linearGradient>
    <clipPath id="clip-bottle"><rect x="0.6" y="4.6" width="12.8" height="22.8" rx="4"/></clipPath>
  </defs>

  <g class="body" data-hit data-drag>
    <!-- legs -->
    <g class="leg leg-l">
      <rect x="45" y="124" width="13" height="27" rx="5" fill="url(#g-pants)"/>
      <ellipse cx="50.5" cy="151.5" rx="8.5" ry="4.6" fill="url(#g-shoe)"/>
    </g>
    <g class="leg leg-r">
      <rect x="62" y="124" width="13" height="27" rx="5" fill="url(#g-pants)"/>
      <ellipse cx="69.5" cy="151.5" rx="8.5" ry="4.6" fill="url(#g-shoe)"/>
    </g>

    <!-- water bottle (level = today's progress) -->
    <g class="bottle-pos">
      <g class="bottle">
        <rect x="3.8" y="0" width="6.4" height="4.4" rx="1.4" fill="#5fd3bd"/>
        <rect x="0.6" y="4.6" width="12.8" height="22.8" rx="4" fill="rgba(225,244,255,0.75)"/>
        <g clip-path="url(#clip-bottle)">
          <rect class="bottle-water" x="0" y="0" width="14" height="30" fill="url(#g-water)"/>
        </g>
        <rect x="0.6" y="4.6" width="12.8" height="22.8" rx="4" fill="none" stroke="#8cc4e4" stroke-width="1.1"/>
        <rect x="2.4" y="7" width="2" height="15" rx="1" fill="#fff" opacity="0.7"/>
      </g>
    </g>

    <!-- arms: sleeves rolled to the forearm -->
    <g class="arm arm-l">
      <path d="M39 93 L33 112" stroke="url(#gingham)" stroke-width="11" stroke-linecap="round"/>
      <path d="M39 93 L33 112" stroke="url(#g-shade)" stroke-width="11" stroke-linecap="round"/>
      <ellipse cx="33" cy="113.5" rx="6.2" ry="3.4" fill="#cfd9cc"/>
      <path d="M33 115 L32 122" stroke="${SKIN}" stroke-width="7.5" stroke-linecap="round"/>
      <circle cx="32" cy="124.5" r="4.6" fill="url(#g-skin)"/>
    </g>
    <g class="arm arm-r">
      <path d="M81 93 L87 112" stroke="url(#gingham)" stroke-width="11" stroke-linecap="round"/>
      <path d="M81 93 L87 112" stroke="url(#g-shade)" stroke-width="11" stroke-linecap="round"/>
      <ellipse cx="87" cy="113.5" rx="6.2" ry="3.4" fill="#cfd9cc"/>
      <path d="M87 115 L88 122" stroke="${SKIN}" stroke-width="7.5" stroke-linecap="round"/>
      <rect x="84" y="116.4" width="7.6" height="5" rx="1.4" fill="#1d1f24" stroke="#2f4a8a" stroke-width="1"/>
      <circle cx="88.5" cy="124.5" r="4.6" fill="url(#g-skin)"/>
    </g>
    <g class="arm-up">
      <path d="M81 93 L91 77" stroke="url(#gingham)" stroke-width="11" stroke-linecap="round"/>
      <path d="M81 93 L91 77" stroke="url(#g-shade)" stroke-width="11" stroke-linecap="round"/>
      <ellipse cx="92" cy="75" rx="6.2" ry="3.4" fill="#cfd9cc" transform="rotate(-58 92 75)"/>
      <path d="M93 73 L95 66" stroke="${SKIN}" stroke-width="7.5" stroke-linecap="round"/>
      <rect x="90.6" y="66.5" width="7.6" height="5" rx="1.4" fill="#1d1f24" stroke="#2f4a8a" stroke-width="1" transform="rotate(-70 94.4 69)"/>
      <circle cx="95.5" cy="62.5" r="4.6" fill="url(#g-skin)"/>
    </g>

    <!-- torso: black tee, gingham shirt open over it -->
    <path d="M38 92 Q60 84 82 92 L83 128 Q60 132 37 128 Z" fill="url(#g-tee)"/>
    <path d="M38 91 L52 87 L50 130 Q43 130 37 128 Z" fill="url(#gingham)"/>
    <path d="M82 91 L68 87 L70 130 Q77 130 83 128 Z" fill="url(#gingham)"/>
    <path d="M38 91 L52 87 L50 130 Q43 130 37 128 Z" fill="url(#g-shade)"/>
    <path d="M82 91 L68 87 L70 130 Q77 130 83 128 Z" fill="url(#g-shade)"/>
    <path d="M45 86 L55 86 L51 99 Z" fill="url(#gingham)" stroke="#6d8569" stroke-width="0.6"/>
    <path d="M75 86 L65 86 L69 99 Z" fill="url(#gingham)" stroke="#6d8569" stroke-width="0.6"/>

    <!-- neck, chain -->
    <rect x="54" y="74" width="12" height="14" rx="4" fill="${SKIN_LO}"/>
    <path d="M54.5 84 Q60 91 65.5 84" fill="none" stroke="#d4af37" stroke-width="0.8"/>

    <!-- head -->
    <g class="head">
      <ellipse cx="33.5" cy="56" rx="4.2" ry="6.2" fill="${SKIN}"/>
      <ellipse cx="86.5" cy="56" rx="4.2" ry="6.2" fill="${SKIN_LO}"/>
      <ellipse cx="60" cy="54" rx="27" ry="29" fill="url(#g-skin)"/>
      <!-- stubble along the jaw, goatee -->
      <path d="M34 60 Q37 81 60 84 Q83 81 86 60 Q84 77 60 81.5 Q36 77 34 60 Z" fill="#3a2a22" opacity="0.3"/>
      <path d="M52 77 Q60 87.5 68 77 Q66.5 85 60 86 Q53.5 85 52 77 Z" fill="${HAIR}" opacity="0.92"/>
      <path d="M52.5 71.2 Q56 68.4 60 69.4 Q64 68.4 67.5 71.2 Q60 70.4 52.5 71.2 Z" fill="${HAIR}"/>

      <!-- hair: thick and wavy on top, swept to one side, short at the sides -->
      <path d="M31 58 C27 38 35 23 51 18.5 C60 15.5 72 15.5 80 20 C90 26 93.5 40 89 58 C87.5 50.5 85.5 46.5 81.5 43.5 C77 46.5 70.5 43 66 45.5 C60 41.5 52 46.5 46 43.5 C40 46.5 35 51 31 58 Z" fill="url(#g-hair)"/>
      <path d="M33.5 40 C35 25 47 15.5 60 15 C71 13 84 17.5 88.5 29 C83.5 25.5 77.5 24.5 72.5 26.5 C66.5 21.5 56.5 22.5 50.5 27 C44.5 26 38.5 31 33.5 40 Z" fill="url(#g-hair)"/>
      <path d="M43 42.5 C48 34 59 31 71 35.5 C64.5 36.5 58.5 39 54.5 44 C51 41.5 47 41.5 43 42.5 Z" fill="${HAIR}"/>
      <path d="M32 49 L36.5 47 L37 61.5 L33 59.5 Z M88 49 L83.5 47 L83 61.5 L87 59.5 Z" fill="${HAIR}" opacity="0.9"/>
      <path d="M42 26 Q52 18 64 19.5 M58 23 Q68 20 79 24" fill="none" stroke="#fff" stroke-width="1.4" stroke-linecap="round" opacity="0.16"/>
      <circle cx="60" cy="47.6" r="1.1" fill="#cf5238"/>

      <!-- brows -->
      <g class="brows brows-normal" stroke="${HAIR}" stroke-width="2.4" stroke-linecap="round" fill="none">
        <path d="M42 48 Q48 45.6 54 47.4"/>
        <path d="M66 47.4 Q72 45.6 78 48"/>
      </g>
      <g class="brows brows-sad" stroke="${HAIR}" stroke-width="2.4" stroke-linecap="round" fill="none">
        <path d="M42 49.5 Q48 48.5 54 45.6"/>
        <path d="M66 45.6 Q72 48.5 78 49.5"/>
      </g>

      <!-- eyes (behind the lenses) -->
      <g class="eyes eyes-open">
        <g class="pupils">
          <ellipse cx="48" cy="58" rx="3.3" ry="4.1" fill="${INK}"/>
          <ellipse cx="72" cy="58" rx="3.3" ry="4.1" fill="${INK}"/>
          <circle cx="49.2" cy="56.5" r="1.1" fill="#fff"/>
          <circle cx="73.2" cy="56.5" r="1.1" fill="#fff"/>
        </g>
      </g>
      <g class="eyes-closed" stroke="${INK}" stroke-width="1.8" stroke-linecap="round" fill="none">
        <path d="M44 58.5 Q48 61.5 52 58.5"/>
        <path d="M68 58.5 Q72 61.5 76 58.5"/>
      </g>
      <g class="eyes-happy" stroke="${INK}" stroke-width="2" stroke-linecap="round" fill="none">
        <path d="M44 60 Q48 54.5 52 60"/>
        <path d="M68 60 Q72 54.5 76 60"/>
      </g>

      <!-- clear rectangular glasses -->
      <g class="glasses">
        <path d="M38.5 56 L33 54.5 M81.5 56 L87 54.5" stroke="#c9d1d6" stroke-width="1"/>
        <rect x="38.5" y="51" width="19" height="13.5" rx="3" fill="rgba(170,225,255,0.2)" stroke="#d3dade" stroke-width="1.1"/>
        <rect x="62.5" y="51" width="19" height="13.5" rx="3" fill="rgba(170,225,255,0.2)" stroke="#d3dade" stroke-width="1.1"/>
        <path d="M57.5 56 Q60 54.3 62.5 56" fill="none" stroke="#d3dade" stroke-width="1.1"/>
        <path d="M41 53.5 L45 53.5 M65 53.5 L69 53.5" stroke="#fff" stroke-width="1.1" stroke-linecap="round" opacity="0.75"/>
      </g>

      <path d="M60.3 60 Q58.6 66 60.8 67.4" fill="none" stroke="#8f573a" stroke-width="1.4" stroke-linecap="round"/>
      <ellipse class="cheek" cx="42" cy="69" rx="4.6" ry="2.5" fill="#e0806a" opacity="0.3"/>
      <ellipse class="cheek" cx="78" cy="69" rx="4.6" ry="2.5" fill="#e0806a" opacity="0.3"/>

      <path class="mouth m-smile" d="M55 74 Q60 77.6 65 74" fill="none" stroke="${LIP}" stroke-width="1.7" stroke-linecap="round"/>
      <path class="mouth m-frown" d="M55 76.6 Q60 72.8 65 76.6" fill="none" stroke="${LIP}" stroke-width="1.7" stroke-linecap="round"/>
      <path class="mouth m-open" d="M54.5 73.4 Q60 74 65.5 73.4 Q64 80.4 60 80.4 Q56 80.4 54.5 73.4 Z" fill="${LIP}"/>
      <ellipse class="mouth m-o" cx="60" cy="75.6" rx="1.8" ry="2.2" fill="${LIP}"/>
    </g>
  </g>
</svg>

<div class="zzz" aria-hidden="true"><span>z</span><span>z</span><span>z</span></div>
<div class="sparkles" aria-hidden="true"></div>
`

export class Character {
  private readonly el: HTMLElement
  private readonly water: SVGRectElement
  private readonly sparkles: HTMLElement
  private blinkTimer: number | null = null
  private mood: HydraMood = 'idle'

  constructor(el: HTMLElement) {
    this.el = el
    el.innerHTML = SVG
    this.water = el.querySelector('.bottle-water') as SVGRectElement
    this.sparkles = el.querySelector('.sparkles') as HTMLElement
    this.setMood('idle')
  }

  setMood(mood: HydraMood): void {
    this.el.classList.remove(`mood-${this.mood}`)
    this.mood = mood
    this.el.classList.add(`mood-${mood}`)
  }

  setFacing(facing: 'left' | 'right'): void {
    this.el.classList.toggle('facing-right', facing === 'right')
  }

  /** 0 = empty, 1 = full: the water level in the bottle (today's progress). */
  setFullness(f: number): void {
    const clamped = Math.min(1, Math.max(0, f))
    const y = BOTTLE_EMPTY_Y - clamped * (BOTTLE_EMPTY_Y - BOTTLE_FULL_Y)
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
      const dist = 58 + Math.random() * 18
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
