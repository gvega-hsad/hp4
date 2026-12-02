import { useEffect, useRef, useState } from 'react'
import './Houses.css'

const A = '/assets'

const houses = [
  {
    name: 'Ravenclaw',
    color: '#22305f', // roll tint
    img: `${A}/house-ravenclaw.jpg`,
    wallpaper: `${A}/wallpaper-ravenclaw.jpg`,
    body: 'Curious, clever and always one chapter ahead, Ravenclaws prize wit, wisdom and an original idea. Notable members: Filius Flitwick, Quirinus Quirrell, Terry Boot.',
  },
  {
    name: 'Slytherin',
    color: '#2f5e4c', // roll tint
    img: `${A}/house-slytherin.jpg`,
    wallpaper: `${A}/wallpaper-slytherin.jpg`,
    body: 'Ambitious, resourceful and determined to win, Slytherins know exactly what they want and how to get it. Notable members: Severus Snape, Draco Malfoy, Vincent Crabbe, Gregory Goyle.',
  },
  {
    name: 'Gryffindor',
    color: '#6e1824', // roll tint
    img: `${A}/house-gryffindor.jpg`,
    wallpaper: `${A}/wallpaper-gryffindor.jpg`,
    body: 'Bold, daring and never one to back down from trouble, Gryffindors lead with nerve and a strong sense of right. Notable members: Harry Potter, Hermione Granger, Ron Weasley.',
  },
  {
    name: 'Hufflepuff',
    color: '#d6a12a', // roll tint
    img: `${A}/house-hufflepuff.jpg`,
    wallpaper: `${A}/wallpaper-hufflepuff.jpg`,
    body: 'Loyal, patient and fair to the core, Hufflepuffs are the friends who show up, work hard and never ask for credit. Notable members: Hannah Abbott, Justin Finch-Fletchley, the Fat Friar.',
  },
]

/** Phones: the houses are a swipeable row; the stepper shows which one is in view. */
function useHouseRow(row: React.RefObject<HTMLUListElement | null>) {
  const [page, setPage] = useState(0)
  useEffect(() => {
    const el = row.current
    if (!el) return
    let raf = 0
    const onScroll = () => {
      if (raf) return
      raf = requestAnimationFrame(() => {
        raf = 0
        const card = el.querySelector<HTMLElement>('.house')
        if (!card) return
        const step = card.offsetWidth + parseFloat(getComputedStyle(el).columnGap || '0')
        setPage(Math.min(houses.length - 1, Math.round(el.scrollLeft / step)))
      })
    }
    el.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      el.removeEventListener('scroll', onScroll)
      cancelAnimationFrame(raf)
    }
  }, [row])
  const go = (i: number) => {
    const el = row.current
    const card = el?.querySelectorAll<HTMLElement>('.house')[Math.max(0, Math.min(houses.length - 1, i))]
    if (el && card) el.scrollTo({ left: card.offsetLeft - el.offsetLeft - parseFloat(getComputedStyle(el).paddingLeft || '0'), behavior: 'smooth' })
  }
  return { page, go }
}

export default function Houses() {
  const row = useRef<HTMLUListElement>(null)
  const { page, go } = useHouseRow(row)
  // Phones: each house reveals itself when it's actually on screen (swiped into view),
  // not with the page-wide reveal, which would start the off-screen ones unseen.
  const [phone] = useState(() => typeof window !== 'undefined' && window.matchMedia('(max-width: 767px)').matches)
  useEffect(() => {
    const el = row.current
    if (!phone || !el) return
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) e.target.classList.add('is-in')
          else if (e.boundingClientRect.top >= (e.rootBounds?.bottom ?? window.innerHeight))
            e.target.classList.remove('is-in') // below the screen again: replay next time
        }
      },
      { threshold: 0.55 },
    )
    el.querySelectorAll('.house').forEach((h) => io.observe(h))
    return () => io.disconnect()
  }, [phone])
  return (
    <section className="houses" data-section="houses">
      <div className="container houses__inner">
        <header className="section-header houses__header">
          <h2 className="t3 font-jazmin reveal" style={{ '--d': 0 } as React.CSSProperties}>Choose your house</h2>
          <p className="body-2 font-goudy reveal" style={{ '--d': 1 } as React.CSSProperties}>
            Each house has its own traits, colors and crest. Find the one that feels like home and download its
            wallpaper. Not sure? The Sorting Hat is just below.
          </p>
        </header>

        <ul ref={row} className="houses__grid">
          {houses.map((h, i) => (
            <li className={`house${phone ? '' : ' reveal'}`} key={h.name} style={{ '--d': i + 1, '--house': h.color } as React.CSSProperties}>
              <div className="house__crest">
                {/* the banner unfurls from a roll, sways and settles, then zooms into its crest
                    as the square closes */}
                <div className="house__art">
                  <div className="house__banner">
                    <div className="house__sheet">
                      <img src={h.img} alt={`${h.name} crest`} />
                    </div>
                    <span className="house__roll" aria-hidden="true" />
                  </div>
                </div>
              </div>
              <div className="house__text">
                <h3 className="subtitle-2 font-goudy-bold">{h.name}</h3>
                <p className="body-2 font-goudy">{h.body}</p>
              </div>
              <a
                className="btn btn--text house__download"
                href={h.wallpaper}
                download={`Harry-Potter-${h.name}-wallpaper.jpg`}
                aria-label={`Download ${h.name} wallpaper`}
              >
                Download Wallpaper
              </a>
            </li>
          ))}
        </ul>

        {/* phones only: shows there are more houses to swipe to */}
        <div className="houses__stepper">
          <button type="button" aria-label="Previous house" onClick={() => go(page - 1)} disabled={page === 0}>
            <img src="/assets/icon-arrow-back.svg" alt="" width={24} height={24} />
          </button>
          <div className="houses__dots">
            {houses.map((h, i) => (
              <button
                key={h.name}
                type="button"
                className={i === page ? 'is-active' : ''}
                aria-label={`Show ${h.name}`}
                onClick={() => go(i)}
              />
            ))}
          </div>
          <button type="button" aria-label="Next house" onClick={() => go(page + 1)} disabled={page === houses.length - 1}>
            <img src="/assets/icon-arrow-forward.svg" alt="" width={24} height={24} />
          </button>
        </div>
      </div>
    </section>
  )
}
