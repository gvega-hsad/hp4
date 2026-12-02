import LoopingVideo from '../components/LoopingVideo'
import './SeasonPreview.css'

const A = '/assets'

export default function SeasonPreview() {
  return (
    <section className="season" id="season-preview" data-section="season-preview">
      <div className="container season__inner">
        <header className="section-header">
          <p className="overline reveal" style={{ '--d': 0 } as React.CSSProperties}>the story unfolds on oled evo</p>
          <h2 className="t3 reveal" style={{ '--d': 1 } as React.CSSProperties}>See it—to believe it</h2>
          <p className="body-2 reveal" style={{ '--d': 2 } as React.CSSProperties}>
            LG OLED evo brings HBO’s new Harry Potter series to life in vivid detail, from the cupboard under the stairs
            to the Great Hall and beyond.
          </p>
        </header>

        <LoopingVideo
          className="season__media reveal"
          src={`${A}/HPLG_TV30_INCREDIBLE_V08_WIP04.mp4`}
          poster={`${A}/harry-preview.jpg`}
          label="Season one preview: Harry Potter in the HBO series"
        />
      </div>
    </section>
  )
}
