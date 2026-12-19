/**
 * Drip, drawn as inline SVG (original artwork, no external assets).
 *
 * The drop body is pale "glass"; the coloured water inside is clipped to the
 * drop shape and slides up/down to show how full Drip is.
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

  <g class="body" data-hit>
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
      <g class="eyes">
        <ellipse cx="47" cy="91" rx="5.4" ry="7" fill="#16385C"/>
        <ellipse cx="73" cy="91" rx="5.4" ry="7" fill="#16385C"/>
        <circle cx="49" cy="88" r="2" fill="#FFFFFF"/>
        <circle cx="75" cy="88" r="2" fill="#FFFFFF"/>
      </g>
      <path class="mouth" d="M54 102 Q60 108.5 66 102" fill="none" stroke="#16385C" stroke-width="2.6" stroke-linecap="round"/>
    </g>
  </g>
</svg>`

export class Drip {
  private readonly el: HTMLElement
  private readonly water: SVGGElement
  private blinkTimer: number | null = null

  constructor(el: HTMLElement) {
    this.el = el
    el.innerHTML = SVG
    this.water = el.querySelector('.water') as SVGGElement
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
        // Now and then, a double blink.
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

  boop(): void {
    this.el.classList.remove('boop')
    // Force a reflow so the animation restarts on rapid clicks.
    void this.el.offsetWidth
    this.el.classList.add('boop')
  }

  private blinkOnce(): void {
    this.el.classList.add('blink')
    window.setTimeout(() => this.el.classList.remove('blink'), 130)
  }
}
