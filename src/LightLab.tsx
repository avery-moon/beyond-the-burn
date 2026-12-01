import SceneSkip from './SceneSkip'
import { useEffect, useId, useRef, useState } from 'react'
import { publicUrl, type Scene } from './shared'
import './LightLab.css'

type Ray = {
  path: string
  end?: [x: number, y: number]
}

type SkyPreset = {
  label: string
  key: string
  heading: string
  story: string
  description: string
  haze: number
  direct: Ray[]
  diffuse: Ray[]
  absorbed: Ray[]
}

const mainRay = { path: 'M170 89 604 374' }
const upperRay = { path: 'M190 73 650 374' }
const lowerRay = { path: 'M156 105 565 374' }
const diffuseLeft = { path: 'M174 110 345 223 282 374' }
const diffuseRight = { path: 'M202 86 460 251 683 374' }
const diffuseCenter = { path: 'M166 119 395 263 504 374' }
const absorbedCenter: Ray = { path: 'M198 67 455 234', end: [455, 234] }
const absorbedLeft: Ray = { path: 'M154 121 306 221', end: [306, 221] }
const absorbedRight: Ray = { path: 'M213 60 509 252', end: [509, 252] }
const directRays = [lowerRay, mainRay, upperRay]
const diffuseRays = [diffuseLeft, diffuseRight, diffuseCenter]
const absorbedRays = [absorbedCenter, absorbedLeft, absorbedRight]

const storyLayout = '(min-width: 61rem) and (min-height: 43rem) and (prefers-reduced-motion: no-preference)'

const skyPresets: SkyPreset[] = [
  {
    label: 'Clear',
    key: 'clear',
    heading: 'A clear sky',
    story: 'Direct sunlight follows the solid lines. The dashed line shows light that scatters in the atmosphere before reaching the ground.',
    description: 'A strong direct beam reaches the surface. Some light scatters through the sky and arrives from other directions.',
    haze: 0,
    direct: directRays,
    diffuse: [diffuseLeft],
    absorbed: [],
  },
  {
    label: 'Some haze',
    key: 'some-haze',
    heading: 'Light through smoke',
    story: 'Smoke sends some light in new directions. A line ending in a dot shows light absorbed by particles.',
    description: 'Smoke weakens the direct beam. Scattered light reaches the surface from several directions, and particles absorb some light.',
    haze: 0.52,
    direct: [mainRay, lowerRay],
    diffuse: [diffuseLeft, diffuseRight],
    absorbed: [absorbedCenter],
  },
  {
    label: 'Dense haze',
    key: 'dense-haze',
    heading: 'Dense smoke',
    story: 'Under dense smoke, scattered light can make up a larger share of a smaller total.',
    description: 'Less light reaches the surface. The direct beam is faint, and scattered light makes up more of what gets through.',
    haze: 0.91,
    direct: [mainRay],
    diffuse: [diffuseRight, diffuseCenter],
    absorbed: absorbedRays,
  },
]

function LightPaths({ sky, showPaths }: { sky: SkyPreset; showPaths: boolean }) {
  const id = useId().replaceAll(':', '')
  const fills = {
    sky: `${id}-sky`,
    glow: `${id}-glow`,
    haze: `${id}-haze`,
    grain: `${id}-grain`,
    light: `${id}-light`,
    hazeMask: `${id}-haze-mask`,
    hazeFade: `${id}-haze-fade`,
  }

  return (
    <svg className="light-lab__diagram" viewBox="0 0 820 430" role="img" aria-labelledby={`${id}-title ${id}-desc`}>
      <title id={`${id}-title`}>Illustrated light paths in {sky.label.toLowerCase()} conditions</title>
      <desc id={`${id}-desc`}>{sky.description}{showPaths ? ' Solid lines show direct light, dashed lines show diffuse light, and lines ending in a circle show absorption.' : ''}</desc>
      <defs>
        <linearGradient id={fills.sky} x2=".12" y2="1">
          <stop stopColor="#18232a" />
          <stop offset="1" stopColor="#48342d" />
        </linearGradient>
        <radialGradient id={fills.glow}>
          <stop stopColor="#ffd39a" stopOpacity=".52" />
          <stop offset="1" stopColor="#ffb773" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={fills.haze} x2=".12" y2="1">
          <stop stopColor="#a97555" stopOpacity=".28" />
          <stop offset=".48" stopColor="#d6956e" stopOpacity=".58" />
          <stop offset="1" stopColor="#96664e" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={fills.hazeFade} x2="0" y2="1">
          <stop stopColor="black" />
          <stop offset=".28" stopColor="white" />
          <stop offset=".73" stopColor="white" />
          <stop offset="1" stopColor="black" />
        </linearGradient>
        <mask id={fills.hazeMask}>
          <rect y="82" width="820" height="292" fill={`url(#${fills.hazeFade})`} />
        </mask>
        <pattern id={fills.grain} width="62" height="37" patternUnits="userSpaceOnUse">
          <g fill="#ecd3a8">
            <circle cx="7" cy="12" r=".9" />
            <circle cx="20" cy="26" r="1.4" />
            <circle cx="36" cy="5" r=".7" />
            <circle cx="41" cy="33" r=".8" />
            <circle cx="54" cy="19" r="1.1" />
          </g>
        </pattern>
        <linearGradient id={fills.light} x2="1" y2="1">
          <stop stopColor="#ffe2ad" />
          <stop offset="1" stopColor="#ffd190" stopOpacity={1 - sky.haze * 0.56} />
        </linearGradient>
      </defs>

      <path d="M0 0h820v430H0z" fill={`url(#${fills.sky})`} />
      <image href={publicUrl('assets/optimized/light-lab-landscape.webp')} y="-15" width="820" height="430" preserveAspectRatio="xMidYMid slice" opacity=".82" />
      <image href={publicUrl('assets/optimized/smoke-passage.webp')} x="0" y="82" width="820" height="292" preserveAspectRatio="xMidYMid slice" mask={`url(#${fills.hazeMask})`} className="light-lab__trace" opacity={sky.haze * .86} />
      <circle cx="174" cy="91" r="143" fill={`url(#${fills.glow})`} />
      <circle cx="174" cy="91" r="35" fill="#f6c789" opacity=".14" />
      <circle cx="174" cy="91" r="12" fill="#fce0a8" opacity={1 - sky.haze * .65} />
      <path className="light-lab__trace" d="M0 183Q212 171 374 186T820 179V329Q649 307 408 327T0 315Z" fill={`url(#${fills.haze})`} opacity={0.16 + sky.haze * 0.84} />
      <path className="light-lab__trace" d="M0 204Q219 167 436 203T820 190V308Q640 275 411 306T0 297Z" fill={`url(#${fills.grain})`} opacity={sky.haze * 0.55} />

      <g className="light-lab__trace light-lab__rays" opacity={showPaths ? 1 : 0}>
      <g fill="none" stroke={`url(#${fills.light})`} strokeWidth="2.8" strokeLinecap="round">
        {directRays.map((ray) => (
          <path className="light-lab__trace" key={ray.path} d={ray.path} opacity={sky.direct.includes(ray) ? 1 - sky.haze * 0.53 : 0} />
        ))}
      </g>
      <g fill="none" stroke="#f2d4a0" strokeWidth="2.3" strokeDasharray="7 7" strokeLinecap="round">
        {diffuseRays.map((ray) => (
          <path className="light-lab__trace" key={ray.path} d={ray.path} opacity={sky.diffuse.includes(ray) ? 0.78 - sky.haze * 0.12 : 0} />
        ))}
      </g>
      <g fill="none" stroke="#e09274" strokeWidth="2.2" strokeLinecap="round">
        {absorbedRays.map((ray) => (
          <g className="light-lab__trace" key={ray.path} opacity={sky.absorbed.includes(ray) ? 1 : 0}>
            <path d={ray.path} opacity=".72" />
            {ray.end && <circle cx={ray.end[0]} cy={ray.end[1]} r="5" fill="#47342c" />}
          </g>
        ))}
      </g>

      </g>
      <path d="M0 374h820v56H0z" fill="#171b18" opacity=".76" />
      <path d="M0 375h820" stroke="#c18f68" strokeWidth="1.5" />
      <path d="M0 409h820" stroke="#443a33" />
      <path d="M0 389h820v41H0z" fill={`url(#${fills.grain})`} opacity=".16" />
    </svg>
  )
}

export default function LightLab({ scene }: { scene: Scene }) {
  const [showPaths, setShowPaths] = useState(true)
  const [selectedSky, setSelectedSky] = useState<SkyPreset | null>(null)
  const [storyIndex, setStoryIndex] = useState(0)
  const [canFollowStory, setCanFollowStory] = useState(false)
  const steps = useRef<HTMLOListElement>(null)
  const id = useId()
  const sky = selectedSky ?? skyPresets[canFollowStory ? storyIndex : 0]

  useEffect(() => {
    const media = window.matchMedia(storyLayout)
    let frame = 0

    function readStoryPosition() {
      frame = 0
      if (!media.matches || !steps.current) return

      const cue = window.innerHeight * 0.57
      let index = 0
      Array.from(steps.current.children).forEach((step, stepIndex) => {
        const rect = step.getBoundingClientRect()
        if (rect.top + rect.height / 2 <= cue) index = stepIndex
      })
      setStoryIndex(index)
    }

    function scheduleRead() {
      if (media.matches && !frame) frame = window.requestAnimationFrame(readStoryPosition)
    }

    function updateLayout() {
      setCanFollowStory(media.matches)
      scheduleRead()
    }

    updateLayout()
    media.addEventListener('change', updateLayout)
    window.addEventListener('scroll', scheduleRead, { passive: true })
    window.addEventListener('resize', scheduleRead)
    return () => {
      media.removeEventListener('change', updateLayout)
      window.removeEventListener('scroll', scheduleRead)
      window.removeEventListener('resize', scheduleRead)
      window.cancelAnimationFrame(frame)
    }
  }, [])

  return (
    <section className="light-lab" id={scene.id} aria-labelledby={`${id}-heading`} data-scroll-scene={canFollowStory ? '' : undefined}>
      {canFollowStory && <SceneSkip />}
      <div className="wrap light-lab__layout">
        <div className="light-lab__intro">
          <h2 id={`${id}-heading`} tabIndex={-1}>{scene.title}</h2>
          <p>{scene.body}</p>
        </div>

        <div className="light-lab__journey">
          <figure className="light-lab__figure">
            <div className="light-lab__interactive">
              <div className="light-lab__controls">
                <fieldset className="light-lab__options">
                  <legend>Choose a sky condition</legend>
                  <div className="light-lab__choices">
                    {skyPresets.map((preset) => (
                      <label key={preset.key} className="light-lab__choice">
                        <input
                          type="radio"
                          name={`${id}-sky`}
                          value={preset.key}
                          checked={preset.key === sky.key}
                          onClick={() => { if (preset.key === sky.key) setSelectedSky(preset) }}
                          onChange={() => setSelectedSky(preset)}
                        />
                        <span>{preset.label}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>
                {canFollowStory && (
                  <button className="light-lab__follow" type="button" aria-pressed={!selectedSky} onClick={() => setSelectedSky(selectedSky ? null : sky)}>
                    Follow scroll
                  </button>
                )}
                <button className="light-lab__follow" type="button" aria-pressed={showPaths} onClick={() => setShowPaths((shown) => !shown)}>
                  Light paths
                </button>
              </div>
              <div className="light-lab__sky">
                <LightPaths sky={sky} showPaths={showPaths} />
                <span className="light-lab__surface" aria-hidden="true">Surface</span>
              </div>

              <div className="light-lab__panel">
                <p className="light-lab__reading">{sky.description}</p>
                <p className="light-lab__announcement" role="status">{selectedSky?.description}</p>
                <ul className="light-lab__legend" aria-label="Light paths">
                  <li><span className="light-lab__line" aria-hidden="true" />Direct</li>
                  <li><span className="light-lab__line light-lab__line--diffuse" aria-hidden="true" />Diffuse</li>
                  <li><span className="light-lab__line light-lab__line--absorbed" aria-hidden="true" />Absorbed</li>
                </ul>
              </div>
            </div>

            <figcaption className="light-lab__caption">{scene.caption}</figcaption>
          </figure>

          <ol className="light-lab__steps" ref={steps}>
            {skyPresets.map((preset, index) => (
              <li key={preset.key} className="light-lab__step" aria-current={canFollowStory && index === storyIndex ? 'step' : undefined}>
                <div className="light-lab__step-copy">
                  <h3>{preset.heading}</h3>
                  <p>{preset.story}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>

        <div className="light-lab__notes">
          <details className="light-lab__fallback">
            <summary>Static illustration and text alternatives</summary>
            <figure>
              <img src={publicUrl('assets/optimized/illustrations/light.svg')} alt="Straight and scattered light paths in an illustrative layer of particles." loading="lazy" width="1440" height="810" />
            </figure>
            <dl>
              {skyPresets.map((preset) => (
                <div key={preset.key}>
                  <dt>{preset.label}</dt>
                  <dd>{preset.description}</dd>
                </div>
              ))}
            </dl>
          </details>
          <a className="light-lab__source reference-text" href="https://doi.org/10.1029/2022JD037446" target="_blank" rel="noreferrer">Corwin et al. on smoke and solar radiation</a>
        </div>
      </div>
    </section>
  )
}
