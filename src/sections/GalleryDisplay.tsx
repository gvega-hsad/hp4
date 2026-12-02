import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import ImageModal from '../components/ImageModal'
import './GalleryDisplay.css'

const A = '/assets'

const slides = [
  { src: `${A}/gallery-1.jpg`, alt: 'Harry, Ron and Hermione walking through a Hogwarts cloister' },
  { src: `${A}/gallery-2.jpg`, alt: 'Harry Potter Collection artwork' },
  { src: `${A}/gallery-3.jpg`, alt: 'The Great Hall' },
  { src: `${A}/gallery-4.jpg`, alt: 'Students at the Great Hall feast' },
  { src: `${A}/gallery-5.jpg`, alt: 'Professor portrait' },
]

const N = slides.length
// In order of arrival (rightmost image first): the first glides in slowly, and each one after
// is quicker and sets off sooner, so the cascade builds momentum toward the end.
const GLIDE_MS = [2300, 1800, 1450, 1230, 1100] // each image's own eased glide
const GAP_MS = [920, 700, 560, 475] // how long after the previous image each one sets off
const HOVER_INTENT_MS = 0 // open immediately; the row-weights spring keeps fast glides calm

type Phase = 'waiting' | 'entering' | 'done'

const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
const easeInOutSine = (t: number) => -(Math.cos(Math.PI * t) - 1) / 2
const clamp01 = (t: number) => Math.min(1, Math.max(0, t))

/**
 * Accordion entrance, one seamless cascade:
 * each image glides in open from off the left edge of the screen on its own
 * ease-in-out curve, fading in, rightmost first, each setting off shortly after the
 * one ahead so the glides overlap. An image ahead stays open until the incoming one
 * reaches it (one gap away); then it folds into its pill as it's pushed, easing with
 * the pusher, and pills can be nudged along in a chain. It lands exactly on the
 * resting (Figma) layout: the first image open, four pills to its right.
 *
 * Driven frame by frame on absolutely positioned panels (data-phase="entering"), then
 * handed back to the flex layout, which has identical positions. Starts when the
 * accordion's reveal fires (.is-in) and re-arms with it. The entrance is never cut
 * short: hover/click/focus wait until it's done.
 */
function useAccordionEntrance(ref: React.RefObject<HTMLDivElement | null>) {
  const reduce = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const [phase, setPhase] = useState<Phase>(reduce ? 'done' : 'waiting')
  const [active, setActive] = useState(0)
  const raf = useRef(0)

  const clearInline = () => {
    ref.current?.querySelectorAll<HTMLElement>('.gallery__panel').forEach((p) => {
      p.style.width = ''
      p.style.height = ''
      p.style.translate = ''
      p.style.opacity = ''
    })
  }

  const finish = () => {
    cancelAnimationFrame(raf.current)
    raf.current = 0
    // leave the last frame's inline positions in place until React has switched the
    // layout back to flex; they're cleared in the same commit (below), before paint, so
    // no frame ever shows panels without either their inline or their flex positions
    setPhase('done')
  }
  useLayoutEffect(() => {
    if (phase === 'done') clearInline()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase])

  // the timeline, started once the 'entering' styles are on (panels absolutely placed)
  useLayoutEffect(() => {
    if (phase !== 'entering') return
    const acc = ref.current
    if (!acc) return
    const panels = Array.from(acc.querySelectorAll<HTMLElement>('.gallery__panel'))
    const m = acc.dataset
    const vertical = m.axis === 'y' // phones: images rise from below the screen
    const W = Number(m.w)
    const g = Number(m.g)
    const p = Number(m.p)
    const O = W - (N - 1) * (p + g) // open width
    const off = Number(m.left) + 40 // accordion left edge → just past the screen's left edge
    void W

    // Each image's RIGHT edge glides on its own ease-in-out curve, from just off the
    // left of the screen to where it rests, rightmost image first, overlapping. The
    // geometry does the rest, like a real accordion:
    //  - an image is open (full width) until the one behind catches up to it; its left
    //    edge is then held one gap behind that image's right edge, so it folds as it's
    //    pushed — no anticipation, and the fold eases because the pusher eases;
    //  - a pill can be nudged along by the image behind it, so pushes cascade.
    // At rest this is exactly the Figma layout (first open, four pills to the right).
    const rest = (j: number) => O + j * (p + g) // resting right edge of panel j
    const order = (j: number) => N - 1 - j // 0 = first to arrive (the rightmost image)
    const startAt = (j: number) => GAP_MS.slice(0, order(j)).reduce((a, b) => a + b, 0)
    const glide = (j: number) => GLIDE_MS[order(j)]
    const total = Math.max(...slides.map((_, j) => startAt(j) + glide(j)))
    const traj = (j: number, t: number) => {
      const u = clamp01((t - startAt(j)) / glide(j))
      return { r: -off + (rest(j) + off) * easeInOut(u), u }
    }

    const frame = (t: number) => {
      const out: { l: number; w: number; o: number }[] = []
      let prevR = -Infinity
      for (let j = 0; j < N; j++) {
        const { r: own, u } = traj(j, t)
        if (u <= 0) {
          // not set off yet: parked off-screen, invisible, and not part of the chain
          out.push({ l: own - O, w: O, o: 0 })
          prevR = -Infinity
          continue
        }
        // the image behind can push this one's pill along (never past its resting spot)
        const r = Math.max(own, prevR + g + p)
        // open unless the image behind has caught up: then its left edge rides one gap behind
        const l = Math.max(r - O, prevR + g)
        // fade in on screen, across most of the glide (it starts off-screen, so an early fade went unseen)
        out.push({ l, w: r - l, o: easeInOutSine(clamp01((u - 0.12) / 0.62)) })
        prevR = r
      }
      return out
    }

    const paint = (t: number) => {
      frame(t).forEach((f, j) => {
        const el = panels[j]
        if (vertical) {
          // phones: the same cascade along the vertical axis, measured up from the bottom
          el.style.height = `${f.w}px`
          el.style.translate = `0 ${W - f.l - f.w}px`
        } else {
          el.style.width = `${f.w}px`
          el.style.translate = `${f.l}px 0`
        }
        el.style.opacity = String(f.o)
      })
    }

    paint(0)
    let t0 = 0
    const tick = (now: number) => {
      if (!t0) t0 = now
      const lin = clamp01((now - t0) / total)
      paint(lin * total) // pacing comes from GLIDE_MS / GAP_MS: slow first image, quickening after
      if (lin < 1) raf.current = requestAnimationFrame(tick)
      else finish()
    }
    raf.current = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf.current)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase])

  // start / re-arm with the reveal
  useEffect(() => {
    const acc = ref.current
    if (!acc || reduce) return
    let wasIn = false
    const sync = () => {
      const isIn = acc.classList.contains('is-in')
      if (isIn === wasIn) return
      wasIn = isIn
      cancelAnimationFrame(raf.current)
      clearInline()
      setActive(0)
      if (!isIn) {
        setPhase('waiting')
        return
      }
      // measure the resting layout (flex, first image open) before going absolute
      const panels = acc.querySelectorAll<HTMLElement>('.gallery__panel')
      const r = acc.getBoundingClientRect()
      // phones run the cascade vertically (bottom → top); desktop horizontally
      const vertical = window.matchMedia('(max-width: 767px)').matches
      acc.dataset.axis = vertical ? 'y' : 'x'
      acc.dataset.w = String(vertical ? r.height : r.width)
      acc.dataset.g = String(parseFloat(getComputedStyle(acc).columnGap) || 0)
      const pr = panels[1].getBoundingClientRect()
      acc.dataset.p = String(vertical ? pr.height : pr.width)
      // distance from the entry edge of the accordion to the edge of the screen it enters from
      acc.dataset.left = String(vertical ? Math.max(0, window.innerHeight - r.bottom) : r.left)
      setPhase('entering')
    }
    const mo = new MutationObserver(sync)
    mo.observe(acc, { attributes: true, attributeFilter: ['class'] })
    sync()
    return () => {
      mo.disconnect()
      cancelAnimationFrame(raf.current)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ref, reduce])

  // The entrance always plays through: hover/click/focus are ignored until it's done.
  // Whatever the cursor is resting on when it finishes then opens.
  const pending = useRef(-1)
  const open = (i: number) => {
    window.clearTimeout(intent.current)
    if (phase !== 'done') {
      pending.current = i
      return
    }
    setActive(i)
  }
  useEffect(() => {
    if (phase !== 'done') return
    const hovered = ref.current?.querySelector('.gallery__panel:hover')
    const i = hovered ? Array.from(hovered.parentElement!.children).indexOf(hovered) : pending.current
    pending.current = -1
    if (i > 0) setActive(i)
  }, [phase, ref])

  // hover opens a panel only once the cursor rests on it for a moment
  const intent = useRef(0)
  const hoverOpen = (i: number) => {
    window.clearTimeout(intent.current)
    if (HOVER_INTENT_MS <= 0) open(i)
    else intent.current = window.setTimeout(() => open(i), HOVER_INTENT_MS)
  }
  const hoverCancel = () => {
    window.clearTimeout(intent.current)
    pending.current = -1
  }

  return { phase, active, open, hoverOpen, hoverCancel }
}

/**
 * Hover/click opening, without the row ever leaving its margins: each panel has a
 * grow weight that eases toward 1 (open) or 0 (pill) every frame, and the weights are
 * re-normalised to sum to exactly 1 — so however quickly the cursor moves between
 * panels, all the free space is always shared out and the outer edges stay put.
 * Inactive while the entrance runs (it places panels itself).
 */
function useRowWeights(ref: React.RefObject<HTMLDivElement | null>, active: number, enabled: boolean) {
  const w = useRef<number[]>(slides.map((_, i) => (i === 0 ? 1 : 0)))
  const v = useRef<number[]>(slides.map(() => 0)) // velocities (critically damped spring)
  const raf = useRef(0)
  useEffect(() => {
    const panels = Array.from(ref.current?.querySelectorAll<HTMLElement>('.gallery__panel') ?? [])
    const write = () => panels.forEach((p, i) => (p.style.flexGrow = w.current[i].toFixed(5)))
    if (!enabled) {
      panels.forEach((p) => (p.style.flexGrow = ''))
      w.current = slides.map((_, i) => (i === active ? 1 : 0))
      v.current = slides.map(() => 0)
      return
    }
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduce) {
      w.current = slides.map((_, i) => (i === active ? 1 : 0))
      write()
      return
    }
    // critically damped spring: starts moving at once, accelerates gently, settles
    // without overshoot or a long tail; a new target mid-way carries the velocity on
    const OMEGA = 8.5 // ≈ 0.7s to settle
    let last = 0
    const tick = (now: number) => {
      const dt = (last ? Math.min(40, now - last) : 16) / 1000
      last = now
      let sum = 0
      let moving = false
      w.current = w.current.map((x, i) => {
        const target = i === active ? 1 : 0
        const a = OMEGA * OMEGA * (target - x) - 2 * OMEGA * v.current[i]
        v.current[i] += a * dt
        let n = x + v.current[i] * dt
        if (Math.abs(target - n) < 0.0008 && Math.abs(v.current[i]) < 0.01) {
          n = target
          v.current[i] = 0
        } else moving = true
        n = Math.max(0, n)
        sum += n
        return n
      })
      w.current = w.current.map((x) => x / sum) // always exactly the full row
      write()
      if (moving) raf.current = requestAnimationFrame(tick)
    }
    cancelAnimationFrame(raf.current)
    raf.current = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf.current)
  }, [ref, active, enabled])
}

export default function GalleryDisplay() {
  const accordion = useRef<HTMLDivElement>(null)
  const { phase, active, open, hoverOpen, hoverCancel } = useAccordionEntrance(accordion)
  useRowWeights(accordion, active, phase === 'done')
  // Tapping/clicking the expanded image opens it in the lightbox; a collapsed one just
  // expands. Whether it was already expanded is read at pointer-down, because on touch a
  // tap also fires the hover that expands it before the click arrives.
  const [viewing, setViewing] = useState<number | null>(null)
  const wasActive = useRef(false)
  const onPanelClick = (i: number, keyboard: boolean) => {
    // keyboard (Enter/Space): focus has already expanded it, so it's the current state
    const expanded = keyboard ? i === active : wasActive.current
    if (phase === 'done' && expanded) setViewing(i)
    else open(i)
    wasActive.current = false
  }

  return (
    <section className="gallery" data-section="gallery-display">
      <div className="container gallery__inner">
        <header className="section-header">
          <p className="overline reveal" style={{ '--d': 0 } as React.CSSProperties}>the philosopher’s stone collection</p>
          <h2 className="t3 reveal" style={{ '--d': 1 } as React.CSSProperties}>Put Hogwarts on display</h2>
          <p className="body-2 reveal" style={{ '--d': 2 } as React.CSSProperties}>
            After each episode, stay a spell longer in Harry’s world. The Harry Potter and the Philosopher’s Stone
            Collection on LG Gallery+ fills your TV with images, places and moments from the series.
          </p>
        </header>

        {/* Accordion media: one open panel (884px) + four collapsed pills (64px) */}
        <div ref={accordion} className="gallery__accordion reveal" data-reveal-early data-phase={phase}>
          {slides.map((s, i) => (
            <button
              key={s.src}
              type="button"
              className={`gallery__panel${i === active ? ' is-active' : ''}`}
              aria-pressed={i === active}
              aria-label={s.alt}
              onMouseEnter={() => hoverOpen(i)}
              onMouseLeave={hoverCancel}
              onPointerDown={() => (wasActive.current = i === active)}
              onFocus={() => open(i)}
              onClick={(e) => onPanelClick(i, e.detail === 0)}
            >
              <img src={s.src} alt="" />
            </button>
          ))}
        </div>
      </div>

      <ImageModal
        images={slides}
        index={viewing}
        onIndex={setViewing}
        onClose={() => setViewing(null)}
        label="Harry Potter Collection on LG Gallery+"
      />
    </section>
  )
}
