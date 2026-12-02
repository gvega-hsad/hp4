import { useEffect, useRef } from 'react'
import './MagicWords.css'

const FORM_MS = 4200 // keep in sync with --t in MagicWords.css
const STAGGER_MS = 0 // keep in sync with --delay

/**
 * Smoke materialisation, as on the HP_1 hero lockup: each card gets its own SVG
 * turbulence filter whose displacement and blur dissolve to zero while the card
 * fades in. It starts when that card's reveal fires (.is-in, after its
 * stagger) and is removed once the card settles so it renders crisp. Re-arms
 * with the reveal, so it plays on every downward pass.
 */
function useSmokeMaterialise(list: React.RefObject<HTMLOListElement | null>) {
  useEffect(() => {
    const root = list.current
    if (!root) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const slots = Array.from(root.querySelectorAll<HTMLElement>('.magic__slot'))
    const timers = new Map<HTMLElement, number[]>()
    const clear = (slot: HTMLElement) => {
      timers.get(slot)?.forEach((t) => window.clearTimeout(t))
      timers.delete(slot)
    }
    const sync = (slot: HTMLElement, i: number) => {
      const card = slot.querySelector<HTMLElement>('.reveal-card')
      const filter = document.getElementById(`magic-smoke-${i}`)
      if (!card || !filter) return
      const on = slot.classList.contains('is-in')
      if (on === (slot.dataset.smoke === 'on')) return
      slot.dataset.smoke = on ? 'on' : 'off'
      clear(slot)
      if (!on) {
        card.style.filter = ''
        return
      }
      const delay = i * STAGGER_MS
      card.style.filter = `url(#magic-smoke-${i})`
      timers.set(slot, [
        window.setTimeout(() => {
          filter.querySelectorAll('animate').forEach((a) => (a as SVGAnimateElement).beginElement())
        }, delay),
        window.setTimeout(() => (card.style.filter = ''), delay + FORM_MS + 80),
      ])
    }
    const mo = new MutationObserver(() => slots.forEach(sync))
    slots.forEach((s, i) => {
      sync(s, i)
      mo.observe(s, { attributes: true, attributeFilter: ['class'] })
    })
    return () => {
      mo.disconnect()
      slots.forEach(clear)
    }
  }, [list])
}

const steps = [
  {
    n: 1,
    title: 'Wield your Magic Remote',
    body: "Any LG TV running webOS 25 or later will do. Make sure you’re signed in to your LG account.",
  },
  {
    n: 2,
    title: 'Hold down the mic button',
    body: 'Speak the phrase “Ready for Hogwarts.” In a British accent, if you prefer.',
  },
  {
    n: 3,
    title: 'Watch your TV transform',
    body: 'Your home screen displays a Harry Potter theme with Gallery+ art at the ready.',
  },
]

export default function MagicWords() {
  const list = useRef<HTMLOListElement>(null)
  useSmokeMaterialise(list)

  return (
    <section className="magic" data-section="magic-words">
      <svg className="magic__defs" aria-hidden="true" focusable="false">
        {steps.map((s, i) => (
          <filter key={s.n} id={`magic-smoke-${i}`} x="-40%" y="-60%" width="180%" height="220%">
            <feTurbulence type="fractalNoise" baseFrequency="0.018 0.032" numOctaves="3" seed={11 + i * 7} result="noise">
              <animate attributeName="baseFrequency" begin="indefinite" dur="4.2s" values="0.018 0.032;0.005 0.01" fill="freeze" />
            </feTurbulence>
            <feDisplacementMap in="SourceGraphic" in2="noise" scale="0" xChannelSelector="R" yChannelSelector="G" result="wisp">
              <animate
                attributeName="scale"
                begin="indefinite"
                dur="4s"
                values="200;0"
                keyTimes="0;1"
                calcMode="spline"
                keySplines="0.45 0 0.55 1"
                fill="freeze"
              />
            </feDisplacementMap>
            <feGaussianBlur in="wisp" stdDeviation="0">
              <animate
                attributeName="stdDeviation"
                begin="indefinite"
                dur="3.6s"
                values="14;0"
                keyTimes="0;1"
                calcMode="spline"
                keySplines="0.45 0 0.55 1"
                fill="freeze"
              />
            </feGaussianBlur>
          </filter>
        ))}
      </svg>
      <div className="container magic__inner">
        <header className="section-header">
          <p className="overline reveal" style={{ '--d': 0 } as React.CSSProperties}>unlock more secrets on webos</p>
          <h2 className="t3 reveal" style={{ '--d': 1 } as React.CSSProperties}>Just say the words</h2>
          <p className="body-2 reveal" style={{ '--d': 2 } as React.CSSProperties}>
            A spoken charm turns your LG TV into your own Platform 9¾. No wand necessary, just an LG Magic Remote.
          </p>
        </header>

        <ol className="magic__cards" ref={list}>
          {steps.map((s, i) => (
            <li className="magic__slot reveal" data-reveal-early key={s.n} style={{ '--d': i + 1 } as React.CSSProperties}>
              {/* smoke the card conjures as it materialises (outside the card so it can billow past its edges) */}
              <span className="magic__smoke" aria-hidden="true">
                <i />
                <i />
                <i />
                <i />
                <i />
              </span>
              {/* golden motes that twinkle up through the smoke */}
              <span className="magic__sparks" aria-hidden="true">
                {Array.from({ length: 9 }, (_, k) => (
                  <b key={k} />
                ))}
              </span>
              <div className="reveal-card">
                <div className="reveal-card__media" aria-hidden="true" />
                <span className="reveal-card__num font-jazmin">{s.n}</span>
                <div className="reveal-card__text">
                  <h3 className="subtitle-2">{s.title}</h3>
                  <p className="body-2">{s.body}</p>
                </div>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
