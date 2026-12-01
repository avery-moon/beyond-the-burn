import { useEffect, useMemo, useRef, useState } from 'react'
import { jumpToScene, publicUrl, type Scene } from './shared'
import './SmokeMap.css'

type Density = 'Light' | 'Medium' | 'Heavy'
type Position = [longitude: number, latitude: number]
type Ring = Position[]
type Polygon = Ring[]
type Geometry = { type: 'Polygon'; coordinates: Polygon } | { type: 'MultiPolygon'; coordinates: Polygon[] }
type Feature<T> = { geometry: Geometry; properties: T }
type Collection<T> = { features: Feature<T>[] }
type Smoke = { density: Density; date: string; start_utc: string; end_utc: string; satellite: string }
type SmokeDay = { dayUtc: string; featureCount: number }
type ProjectedSmoke = { id: number; path: string; properties: Smoke }
type ArchiveState = { day: string; shapes: ProjectedSmoke[]; failed: boolean }
type SkyDay = { date: string; hms_PennState_max_density: 0 | 1 | 2 | 3 }

const width = 900
const height = 640
const densities: Density[] = ['Light', 'Medium', 'Heavy']
const month = Array.from({ length: 31 }, (_, index) => ({
  dayUtc: `2026-07-${String(index + 1).padStart(2, '0')}`,
  featureCount: null,
}))
const placeLabels: { name: string; at: Position }[] = [
  { name: 'ONTARIO', at: [-86.6, 51.9] },
  { name: 'QUÉBEC', at: [-69.8, 49.1] },
  { name: 'MINNESOTA', at: [-95.5, 46.7] },
  { name: 'GREAT LAKES', at: [-83.7, 44.1] },
  { name: 'ATLANTIC OCEAN', at: [-66.9, 37.9] },
]
const station: Position = [-77.93, 40.72]
const storyBeats = [
  {
    dayIndex: 12,
    date: 'July 13',
    title: 'Fires near the border',
    text: 'NOAA mapped light smoke over Penn State that day, far east of the fires.',
  },
  {
    dayIndex: 13,
    date: 'July 14',
    title: 'Smoke over Penn State',
    text: 'By the next UTC archive day, NOAA mapped heavy smoke over the station. The map shows the plume’s visible extent. It cannot tell us what people breathed at ground level.',
  },
] as const
const timelineQuery = '(min-width: 900px) and (min-height: 720px) and (prefers-reduced-motion: no-preference)'
const dateFormatter = new Intl.DateTimeFormat('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
const timeFormatter = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
  timeZone: 'UTC',
})

function project([longitude, latitude]: Position): Position {
  return [((longitude + 104) / 45) * width, ((56 - latitude) / 25) * height]
}

function geometryPath(geometry: Geometry) {
  const polygons = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates
  return polygons.map((polygon) => polygon.map((ring) => {
    const line = ring.map((position) => project(position).map((value) => value.toFixed(2)).join(' ')).join('L')
    return line ? `M${line}Z` : ''
  }).join('')).join('')
}

function readJson<T>(path: string, signal: AbortSignal): Promise<T> {
  return fetch(publicUrl(path), { signal }).then((response) => {
    if (!response.ok) throw new Error(`Could not load ${path}`)
    return response.json() as Promise<T>
  })
}

function densityOrder(density: Density) {
  return densities.indexOf(density)
}

function timestamp(value: string) {
  return timeFormatter.format(new Date(value))
}

function focusVideo(element: HTMLVideoElement | null) {
  element?.focus({ preventScroll: true })
}

function SmokeMap({ scene }: { scene: Scene }) {
  const [days, setDays] = useState<(SmokeDay | (typeof month)[number])[]>(month)
  const [storyStep, setStoryStep] = useState<number | null>(null)
  const [manualDate, setManualDate] = useState<number | null>(null)
  const [showArchive, setShowArchive] = useState(false)
  const [archive, setArchive] = useState<ArchiveState | null>(null)
  const [geography, setGeography] = useState<{ countries: string[]; states: string[] } | null>(null)
  const [geographyFailed, setGeographyFailed] = useState(false)
  const [sky, setSky] = useState<SkyDay[]>([])
  const [enabledDensities, setEnabledDensities] = useState<Density[]>(densities)
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [sequenceActive, setSequenceActive] = useState(false)
  const [sequenceFailed, setSequenceFailed] = useState(false)
  const stepList = useRef<HTMLDivElement>(null)
  const mapToolbar = useRef<HTMLDivElement>(null)
  const dayIndex = manualDate ?? (storyStep === null ? 13 : storyBeats[storyStep].dayIndex)
  const day = days[dayIndex]
  const dayUtc = day.dayUtc
  const currentArchive = archive?.day === dayUtc ? archive : null

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    readJson<SmokeDay[]>('data/hms/index.json', signal).then((index) => {
      if (index.length === month.length) setDays(index)
    }).catch(() => {
      // The complete set of July archive dates is available even if the index fails.
    })
    Promise.all([
      readJson<Collection<unknown>>('assets/optimized/ne-countries.geojson', signal),
      readJson<Collection<unknown>>('assets/optimized/ne-states.geojson', signal),
    ]).then(([countries, states]) => {
      setGeography({
        countries: countries.features.map((feature) => geometryPath(feature.geometry)),
        states: states.features.map((feature) => geometryPath(feature.geometry)),
      })
    }).catch(() => {
      if (!signal.aborted) setGeographyFailed(true)
    })
    readJson<SkyDay[]>('data/bridge/sky.json', signal).then(setSky).catch(() => {
      // Individual mapped features are still available via the date archive.
    })
    return () => controller.abort()
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    readJson<Collection<Smoke>>(`data/hms/${dayUtc}.json`, controller.signal).then(({ features }) => {
      if (controller.signal.aborted) return
      const shapes = features.map((feature, index) => ({
        id: index,
        path: geometryPath(feature.geometry),
        properties: feature.properties,
      })).sort((a, b) => densityOrder(a.properties.density) - densityOrder(b.properties.density))
      setArchive({ day: dayUtc, shapes, failed: false })
    }).catch(() => {
      if (!controller.signal.aborted) setArchive({ day: dayUtc, shapes: [], failed: true })
    })
    return () => controller.abort()
  }, [dayUtc])

  useEffect(() => {
    const media = window.matchMedia(timelineQuery)
    let frame = 0
    let previous: number | null = null
    const update = () => {
      frame = 0
      let active: number | null = null
      if (media.matches && stepList.current) {
        const cue = window.innerHeight * 0.56
        Array.from(stepList.current.children).forEach((step, index) => {
          const bounds = step.getBoundingClientRect()
          if (bounds.top + bounds.height / 3 <= cue) active = index
        })
      }
      if (active !== previous) {
        previous = active
        setStoryStep(active)
      }
    }
    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    media.addEventListener('change', schedule)
    return () => {
      window.cancelAnimationFrame(frame)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      media.removeEventListener('change', schedule)
    }
  }, [])

  const shapes = useMemo(
    () => currentArchive?.shapes.filter(({ properties }) => enabledDensities.includes(properties.density)) ?? [],
    [currentArchive, enabledDensities],
  )
  const selected = shapes.find((shape) => shape.id === selectedId) ?? shapes.at(-1)
  const overlap = sky.find((reading) => reading.date === dayUtc)
  const [stationX, stationY] = project(station)
  const readableDay = dateFormatter.format(new Date(dayUtc))
  const setDate = (index: number) => {
    setSelectedId(null)
    setManualDate(index)
  }

  const setDensity = (density: Density) => {
    setManualDate(dayIndex)
    setEnabledDensities((enabled) => enabled.includes(density)
      ? enabled.filter((item) => item !== density)
      : [...enabled, density])
  }

  const selectPolygon = (id: number) => {
    setManualDate(dayIndex)
    setSelectedId(id)
  }

  const revealStoryDay = (index: number) => {
    setDate(index)
    const toolbar = mapToolbar.current
    if (!toolbar) return
    toolbar.focus({ preventScroll: true })
    const bounds = toolbar.getBoundingClientRect()
    if (!window.matchMedia(timelineQuery).matches || bounds.top < 0 || bounds.bottom > window.innerHeight) {
      toolbar.scrollIntoView({ block: 'start' })
    }
  }

  const followScroll = () => {
    setManualDate(null)
    setSelectedId(null)
    setEnabledDensities(densities)
    setShowArchive(false)
    mapToolbar.current?.focus({ preventScroll: true })
  }

  let mapStatus = 'Loading mapped smoke…'
  if (currentArchive?.failed) mapStatus = 'Smoke polygons are unavailable for this archive day.'
  else if (currentArchive && shapes.length === 0) mapStatus = 'No polygons shown. Change the density filters or select another day.'
  else if (currentArchive) mapStatus = `${shapes.length} of ${day.featureCount ?? currentArchive.shapes.length} polygons shown`

  return (
    <section className="smokemap" id={scene.id} aria-labelledby="smokemap-title" data-scroll-scene>
      <div className="wrap smokemap-wrap">
        <div className="smokemap-intro">
          <h2 id="smokemap-title" tabIndex={-1}>{scene.title}</h2>
          <p>{scene.body}</p>
        </div>

        <div className="smokemap-layout" data-expanded={showArchive || undefined}>
          <figure className="smokemap-figure">
            <div className="smokemap-panel">
              <div className="smokemap-toolbar" ref={mapToolbar} tabIndex={-1} role="group" aria-label={`NOAA smoke archive, ${readableDay} UTC`}>
                <div>
                  <div className="smokemap-kicker">NOAA smoke archive</div>
                  <p className="smokemap-date"><time dateTime={dayUtc}>{readableDay}</time> <span>UTC</span></p>
                </div>
                <div className="smokemap-date-actions">
                  <div className="smokemap-compare" role="group" aria-label="Compare July 13 and 14">
                    {storyBeats.map((beat) => (
                      <button key={beat.date} type="button" aria-pressed={dayIndex === beat.dayIndex} onClick={() => setDate(beat.dayIndex)}>{beat.date}</button>
                    ))}
                  </div>
                  <button className="smokemap-archive-toggle" type="button" aria-controls="smokemap-controls" aria-expanded={showArchive} onClick={() => {
                  if (!showArchive) setManualDate(dayIndex)
                  setShowArchive(!showArchive)
                }}>
                    {showArchive ? 'Close date controls' : 'Choose a date'}
                  </button>
                </div>
              </div>
              <div className="smokemap-canvas">
                {!geographyFailed && (
                  <svg
                    className="smokemap-geography"
                    viewBox={`0 0 ${width} ${height}`}
                    role="img"
                    aria-label={`Map of NOAA smoke outlines over eastern North America for ${readableDay} UTC, with the Penn State radiation station marked. Polygon descriptions and timestamps follow the map.`}
                  >
                    <defs>
                      <pattern id="smokemap-grid" width="60" height="64" patternUnits="userSpaceOnUse">
                        <path d="M 60 0 L 0 0 0 64" fill="none" stroke="#778a83" strokeOpacity=".17" strokeWidth="1" />
                      </pattern>
                    </defs>
                    <rect width={width} height={height} className="smokemap-water" />
                    <image className="smokemap-satellite" href={publicUrl('assets/optimized/nasa-blue-marble-northeast.webp')} width={width} height={height} preserveAspectRatio="none" />
                    <rect width={width} height={height} fill="url(#smokemap-grid)" />
                    {geography?.countries.map((path, index) => <path key={index} d={path} fillRule="evenodd" className="smokemap-country" />)}
                    {geography?.states.map((path, index) => <path key={index} d={path} fillRule="evenodd" className="smokemap-state" />)}
                    <g key={dayUtc} className="smokemap-plumes">
                    {shapes.map((shape) => (
                      <path
                        key={shape.id}
                        d={shape.path}
                        fillRule="evenodd"
                        className="smokemap-plume"
                        data-density={shape.properties.density.toLowerCase()}
                        onClick={() => selectPolygon(shape.id)}
                      >
                        <title>{shape.properties.density} smoke · {timestamp(shape.properties.start_utc)} to {timestamp(shape.properties.end_utc)} UTC</title>
                      </path>
                    ))}
                    </g>
                    {selected && <path d={selected.path} fill="none" className="smokemap-highlight" />}
                    {placeLabels.map(({ name, at }) => {
                      const [x, y] = project(at)
                      return <text key={name} x={x} y={y} className="smokemap-geo-label" textAnchor="middle">{name}</text>
                    })}
                    <circle cx={stationX} cy={stationY} r="12" className="smokemap-station-ring" />
                    <circle cx={stationX} cy={stationY} r="6" className="smokemap-point" />
                    <text x={stationX + 13} y={stationY + 6} className="smokemap-point-label">Penn State</text>
                  </svg>
                )}
                {geographyFailed && (
                  <div className="smokemap-image-fallback">
                    <picture>
                      <source media="(max-width: 700px)" srcSet={publicUrl('assets/optimized/smoke26-960.webp')} />
                      <img
                        src={publicUrl('assets/optimized/smoke26-1800.webp')}
                        alt="Pale smoke streams east from Ontario over the Great Lakes and into the United States."
                        loading="lazy"
                      />
                    </picture>
                    <p>Map geography unavailable. Satellite image, July 14, 2026. Lauren Dauphin / NASA Earth Observatory.</p>
                  </div>
                )}
              </div>
              {!showArchive && (
                <ul className="smokemap-legend" aria-label="Mapped density">
                  {densities.map((density) => (
                    <li key={density} data-enabled={enabledDensities.includes(density)}>
                      <span className="smokemap-swatch" data-density={density.toLowerCase()} /> {density}
                    </li>
                  ))}
                </ul>
              )}
              <div className="smokemap-controls" id="smokemap-controls" hidden={!showArchive}>
                <div className="smokemap-scrubber">
                  <label htmlFor="smokemap-archive-date">Archive date</label>
                  <input
                    id="smokemap-archive-date"
                    type="range"
                    min={0}
                    max={days.length - 1}
                    value={dayIndex}
                    aria-valuetext={`${readableDay} UTC`}
                    onChange={(event) => setDate(Number(event.currentTarget.value))}
                  />
                  <div className="smokemap-ticks" aria-hidden="true">
                    <span>Jul 1</span><span>Jul 31</span>
                  </div>
                </div>
                <fieldset className="smokemap-density">
                  <legend>Mapped density</legend>
                  {densities.map((density) => (
                    <label key={density} className="smokemap-density-control">
                      <input type="checkbox" checked={enabledDensities.includes(density)} onChange={() => setDensity(density)} />
                      <span className="smokemap-swatch" data-density={density.toLowerCase()} />
                      {density}
                    </label>
                  ))}
                </fieldset>
                <div className="smokemap-step">
                  <button type="button" aria-label="Previous archive day" onClick={() => setDate(dayIndex - 1)} disabled={dayIndex === 0}>Prev</button>
                  <button type="button" aria-label="Next archive day" onClick={() => setDate(dayIndex + 1)} disabled={dayIndex === days.length - 1}>Next</button>
                </div>
              </div>
              <div className="smokemap-panel-foot">
                <p className="smokemap-status" role="status">{mapStatus}</p>
                {manualDate !== null && <button type="button" className="smokemap-follow" onClick={followScroll}>Resume story dates</button>}
              </div>
            </div>
            <figcaption className="smokemap-caption">{scene.caption} Boundaries from Natural Earth. <a href="https://www.earthdata.nasa.gov/data/tools/gibs">NASA Blue Marble</a> · <a href="https://www.ospo.noaa.gov/products/land/hms.html">NOAA HMS</a></figcaption>
          </figure>

          <div className="smokemap-story" ref={stepList}>
            {storyBeats.map((beat, index) => (
              <article className="smokemap-story-step" key={beat.date} data-active={storyStep === index || undefined}>
                <div>
                  <p className="smokemap-story-date">{beat.date} <span>UTC</span></p>
                  <h3>{beat.title}</h3>
                  <p>{beat.text}</p>
                  <button type="button" onClick={() => revealStoryDay(beat.dayIndex)}>View {beat.date} on the map</button>
                </div>
              </article>
            ))}
          </div>
        </div>

        <div className="smokemap-aside">
          <div className="smokemap-detail">
            <h3>Mapped overlap</h3>
            {overlap && (
              <dl className="smokemap-overlap">
                <div>
                  <dt>Penn State radiation station</dt>
                  <dd>{densities[overlap.hms_PennState_max_density - 1] ?? 'None mapped'}</dd>
                </div>
              </dl>
            )}
            <p className="smokemap-overlap-note">Highest mapped density at the station for this UTC archive day.</p>
            <a className="smokemap-measurement-link" href="#measurement" onClick={(event) => jumpToScene(event, 'measurement')}>See Penn State measurements</a>
            <div className="smokemap-feature">
              <label htmlFor="smokemap-feature-select">Inspect a mapped polygon</label>
              <select
                id="smokemap-feature-select"
                value={selected?.id ?? ''}
                disabled={shapes.length === 0}
                onChange={(event) => selectPolygon(Number(event.currentTarget.value))}
                aria-describedby="smokemap-feature-time"
              >
                {!selected && <option value="">No polygons available</option>}
                {shapes.map((shape) => (
                  <option key={shape.id} value={shape.id}>
                    {shape.properties.density} · Polygon {shape.id + 1}
                  </option>
                ))}
              </select>
              <p id="smokemap-feature-time" className="smokemap-feature-time" aria-live="polite">
                {selected && (
                  <>
                    <time dateTime={selected.properties.start_utc}>{timestamp(selected.properties.start_utc)}</time>
                    {' – '}
                    <time dateTime={selected.properties.end_utc}>{timestamp(selected.properties.end_utc)}</time>
                    {' UTC'}
                  </>
                )}
              </p>
            </div>
          </div>

          <figure className="smokemap-sequence">
            {sequenceActive ? (
              <video
                controls
                playsInline
                autoPlay
                tabIndex={0}
                ref={focusVideo}
                src={publicUrl('assets/optimized/goes26.mp4')}
                poster={publicUrl('assets/optimized/goes26-960.webp')}
                aria-label="NOAA GOES-19 archive sequence showing fires and smoke around the Ontario–Minnesota border"
                onError={() => {
                  setSequenceActive(false)
                  setSequenceFailed(true)
                }}
              />
            ) : (
              <div className="smokemap-sequence-preview">
                <img
                  src={publicUrl('assets/optimized/goes26-960.webp')}
                  alt="NOAA GOES-19 satellite frame showing labeled fire hot spots and smoke around the Ontario–Minnesota border."
                  width="960"
                  height="681"
                  loading="lazy"
                />
                <button type="button" onClick={() => {
                  setSequenceActive(true)
                  setSequenceFailed(false)
                }}>
                  <span className="smokemap-play-icon" aria-hidden="true" /> Play 7-second sequence
                </button>
              </div>
            )}
            {sequenceFailed && <p role="status">The satellite video could not be loaded.</p>}
            <figcaption>
              <h3>Ontario–Minnesota border</h3>
              <p>July 13, 2026. First frame at 21:00 UTC. <a href="https://www.nesdis.noaa.gov/news/noaa-satellites-played-critical-role-monitoring-historic-smoke-event">NOAA NESDIS / GOES-19</a></p>
            </figcaption>
          </figure>
        </div>
      </div>
    </section>
  )
}

export default SmokeMap
