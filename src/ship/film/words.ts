/** What is written on the picture. */
export interface Word {
  text: string
  /** Seconds of the shot. It stays until the cut when there is no end. */
  from?: number
  to?: number
  /** A title, a smaller line, a need of the project once ticked, the button of the site, or the address. */
  as: 'title' | 'line' | 'tick' | 'button' | 'address'
  /** When the box is ticked, or the button pressed. */
  at?: number
}

const ease = (t: number) => 1 - (1 - Math.min(1, Math.max(0, t))) ** 3
/** Goes a little too far, then comes back. */
const pop = (t: number) => {
  const x = Math.min(1, Math.max(0, t)) - 1
  return 1 + 2.4 * x ** 3 + 1.4 * x * x
}
const SWEEP = 0.34

/** The words of a shot. The time of the film moves them: no animation of the browser. */
export class Words {
  private list: {
    word: Word
    line: HTMLElement
    ink: HTMLElement
    bars: HTMLElement[]
    box?: HTMLElement
  }[] = []

  constructor(private sheet: HTMLElement) {}

  show(words: Word[], tall: boolean, space: boolean) {
    this.sheet.dataset.format = tall ? 'tall' : 'wide'
    this.sheet.toggleAttribute('data-space', space)
    this.sheet.replaceChildren()
    this.list = words.map((word) => {
      const line = document.createElement('p')
      line.className = word.as
      const ink = document.createElement('span')
      const box = word.as === 'tick' ? document.createElement('b') : undefined
      if (box) ink.append(box)
      ink.append(word.text)
      const bars = ['blue', 'sun', 'flame'].map((colour) => {
        const bar = document.createElement('i')
        bar.className = colour
        return bar
      })
      line.append(ink, ...bars)
      this.sheet.append(line)
      return { word, line, ink, bars, box }
    })
  }

  update(t: number, flash = 0) {
    this.sheet.style.setProperty('--shade', String(1 - Math.min(1, flash)))
    for (const { word, line, ink, bars, box } of this.list) {
      const { from = 0, to = Infinity, at = 0 } = word
      const here = t >= from && t < to
      line.style.display = here ? '' : 'none'
      if (!here) continue
      if (word.as === 'button') {
        const press = Math.max(0, 1 - Math.abs(t - at) / 0.12)
        line.style.scale = String(1 - press * 0.06)
        line.classList.toggle('pressed', t >= at)
        continue
      }
      // The words are painted as the hull is: three stripes go by, and leave them behind.
      const edge = ease((t - from) / SWEEP) * 118 - 4
      ink.style.clipPath = `polygon(-5% -30%, ${edge + 6}% -30%, ${edge - 6}% 130%, -5% 130%)`
      bars.forEach((bar, i) => {
        bar.style.left = `${edge + i * 1.6}%`
        bar.style.opacity = String(Math.min(1, Math.max(0, (112 - edge) / 14)))
      })
      if (box) {
        const done = (t - at) / 0.2
        box.classList.toggle('done', done >= 0)
        box.style.scale = String(done < 0 ? 1 : 0.6 + 0.4 * pop(done))
      }
    }
  }
}
