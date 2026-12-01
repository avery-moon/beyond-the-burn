import { useEffect, useState } from 'react'
import type { Scene } from './shared'
import { publicUrl } from './shared'
import './Measurement.css'

type MetricKey = 'ghi' | 'dni' | 'dhi' | 'frac'
type Metric = { id: MetricKey; quantity: string; finding: string }
type Matched = {
  reference_date: string
  comparison_date: string
  n_reference: number
  n_comparison: number
  bins: number
} & Record<`${MetricKey}_${'reference' | 'comparison' | 'pct_change'}`, number>
type Daily = {
  date: string
  n: number
  ghi_n: number
  dni_n: number
  dhi_n: number
  ghi: number | null
  dni: number | null
  dhi: number | null
  diffuse_fraction: number | null
  cloud: number | null
  period: 'early' | 'event' | 'late'
}
type Sky = { date: string; hms_PennState_max_density: 0 | 1 | 2 | 3 }
type Asset = {
  asset_id: string
  alt_text: string
  attribution_text: string
  actual_date: string | null
  source_page_url: string
  paths: string[]
}
type Source = { id: string; url: string; title: string }
type Dataset = { matched: Matched[]; daily: Daily[]; sky: Sky[]; station?: Asset; sources: Source[] }

const metrics: Metric[] = [
  { id: 'dni', quantity: 'Direct beam', finding: 'less light came straight from the sun' },
  { id: 'dhi', quantity: 'Scattered light', finding: 'more scattered light reached the ground' },
  { id: 'ghi', quantity: 'Total light', finding: 'less light reached a flat surface' },
  { id: 'frac', quantity: 'Scattered share', finding: 'higher as a share of total light' },
]
const periods = [
  { id: 'early', label: 'Early July', dates: 'July 1–13' },
  { id: 'event', label: 'Smoke period', dates: 'July 14–20' },
  { id: 'late', label: 'Late July', dates: 'July 21–31' },
] as const
const mappedClasses = ['No polygon', 'Light', 'Medium', 'Heavy']
const monthDay = (date: string) => `July ${Number(date.slice(-2))}`

async function loadJson<T>(path: string, signal: AbortSignal): Promise<T> {
  const response = await fetch(publicUrl(path), { signal })
  if (!response.ok) throw new Error(`Could not load ${path}`)
  return response.json()
}

function valueLabel(value: number | null, metric: MetricKey, precision = 1) {
  if (value === null) return 'Missing'
  if (metric === 'frac') return `${(value * 100).toFixed(1)}%`
  return value.toFixed(precision)
}

function dailyValue(day: Daily, metric: MetricKey) {
  return metric === 'frac' ? day.diffuse_fraction : day[metric]
}

function signed(value: number) {
  return `${value < 0 ? '−' : '+'}${Math.abs(value).toFixed(1)}`
}

function matchedChange(comparison: Matched, metric: MetricKey) {
  return metric === 'frac'
    ? `${signed((comparison.frac_comparison - comparison.frac_reference) * 100)} percentage points`
    : `${signed(comparison[`${metric}_pct_change`])}%`
}

function PeakSmokeMornings({ comparisons }: { comparisons: Matched[] }) {
  const primary = comparisons[0]
  const dates = [
    { date: primary.reference_date, n: primary.n_reference },
    ...comparisons.map(comparison => ({ date: comparison.comparison_date, n: comparison.n_comparison })),
  ]

  return <>
    <p className="measurement-context">
      On July 14, when NOAA mapped heavy wildfire smoke over Penn State, the direct beam weakened and scattered light more than doubled. Even with that extra scattered light, less sunlight reached a flat surface. These changes compare July 14 with July 13 at similar sun angles. July 15 is shown for context.
    </p>
    <div className="measurement-matched-grid">
      {metrics.map(metric => {
        const values = [
          primary[`${metric.id}_reference`],
          ...comparisons.map(comparison => comparison[`${metric.id}_comparison`]),
        ]
        const unit = metric.id === 'frac' ? '%' : 'W/m²'
        const maximum = metric.id === 'frac' ? 0.5 : Math.ceil(Math.max(...values) / 100) * 100
        return <article className="measurement-pair" key={metric.id}>
          <div className="measurement-pair-header">
            <h4>{metric.quantity}</h4>
            <span className="measurement-unit">{unit}</span>
          </div>
          <p className="measurement-change">
            <strong>{matchedChange(primary, metric.id).replace(/^[+−]/, '')}</strong> {metric.finding}
          </p>
          <div className="measurement-bars" aria-label={`${metric.quantity} by morning`}>
            {dates.map(({ date }, index) => <div className="measurement-bar-row" key={date}>
              <span>{monthDay(date)}</span>
              <div className="measurement-bar-track" aria-hidden="true">
                <div className={`measurement-bar measurement-bar-${index}`} style={{ width: `${values[index] / maximum * 100}%` }} />
              </div>
              <span className="measurement-bar-value">{valueLabel(values[index], metric.id)}</span>
            </div>)}
          </div>
          <div className="measurement-bar-axis" aria-hidden="true"><span>0</span><span>{metric.id === 'frac' ? '50%' : maximum}</span></div>
        </article>
      })}
    </div>
    <p className="measurement-context measurement-counts">
      Minutes analysed {dates.map(({ date, n }) => <span key={date}>{monthDay(date)} ({n})</span>)}
    </p>
    <details className="measurement-table">
      <summary>Data table for July 13–15</summary>
      <div className="measurement-table-viewport" tabIndex={0} role="region" aria-label="Scrollable morning data table">
        <table>
          <caption>July 2026 mornings, EDT. Readings are compared at similar sun angles.</caption>
          <thead>
            <tr>
              <th scope="col">Metric</th>
              {dates.map(({ date, n }) => <th key={date} scope="col">{monthDay(date)}<small>{n} minutes</small></th>)}
              <th scope="col">July 14 change from July 13</th>
            </tr>
          </thead>
          <tbody>{metrics.map(metric => <tr key={metric.id}>
            <th scope="row">{metric.quantity} {metric.id !== 'frac' && '(W/m²)'}</th>
            <td>{valueLabel(primary[`${metric.id}_reference`], metric.id, 2)}</td>
            {comparisons.map(comparison => <td key={comparison.comparison_date}>{valueLabel(comparison[`${metric.id}_comparison`], metric.id, 2)}</td>)}
            <td>{matchedChange(primary, metric.id)}</td>
          </tr>)}</tbody>
        </table>
      </div>
    </details>
  </>
}

const plot = { width: 620, left: 48, right: 16, top: 15 }
const dayTicks = [1, 5, 10, 15, 20, 25, 31]

function DailyPlot({ values, activeDay, cloud = false, metric = 'ghi' }: {
  values: (number | null)[]
  activeDay: number
  cloud?: boolean
  metric?: MetricKey
}) {
  const isShare = metric === 'frac' && !cloud
  const maximum = cloud ? 5 : isShare ? 1 : Math.max(2, Math.ceil(Math.max(0, ...values.filter((value): value is number => value !== null)) / 2) * 2)
  const ticks = [0, maximum / 2, maximum]
  const baseline = cloud ? 73 : 126
  const height = baseline + 25
  const step = (plot.width - plot.left - plot.right) / (values.length - 1)
  const x = (index: number) => plot.left + index * step
  const y = (value: number) => baseline - value / maximum * (baseline - plot.top)
  const path = values.map((value, index) => {
    if (value === null) return ''
    const command = index === 0 || values[index - 1] === null ? 'M' : 'L'
    return `${command}${x(index).toFixed(2)},${y(value).toFixed(2)}`
  }).join(' ')
  const activeValue = values[activeDay]

  return <svg viewBox={`0 0 ${plot.width} ${height}`} className={`measurement-plot${cloud ? ' measurement-cloud-plot' : ''}`} aria-hidden="true">
    <rect className="measurement-event-window" x={x(13) - step / 2} y={plot.top} width={step * 7} height={baseline - plot.top} />
    {ticks.map(tick => <g key={tick}>
      <line className="measurement-gridline" x1={plot.left} x2={x(values.length - 1)} y1={y(tick)} y2={y(tick)} />
      <text x={plot.left - 7} y={y(tick) + 4} textAnchor="end">{isShare ? `${tick * 100}%` : tick}</text>
    </g>)}
    <line className="measurement-day-line" x1={x(activeDay)} x2={x(activeDay)} y1={plot.top} y2={baseline} />
    <path className="measurement-data-line" d={path} />
    {values.map((value, index) => value === null
      ? <path key={index} className="measurement-missing-mark" d={`M${x(index) - 3},${baseline - 3} l6,6 m-6,0 l6,-6`} />
      : <circle key={index} className="measurement-data-dot" cx={x(index)} cy={y(value)} r={2.4} />)}
    {activeValue !== null && <circle className="measurement-active-dot" cx={x(activeDay)} cy={y(activeValue)} r={5} />}
    {dayTicks.map(day => <text key={day} x={x(day - 1)} y={height - 6} textAnchor={day === 31 ? 'end' : day === 1 ? 'start' : 'middle'}>{day === 1 ? 'Jul 1' : day}</text>)}
  </svg>
}

function ValidMinutes({ day, metric }: { day: Daily; metric: MetricKey }) {
  if (metric === 'frac') return <>{day.dhi_n} DHI and {day.ghi_n} GHI readings of {day.n} observed daylight minutes</>
  return <>{day[`${metric}_n`]} of {day.n} observed daylight minutes valid</>
}

function AllJuly({ days }: { days: Daily[] }) {
  const [metric, setMetric] = useState<MetricKey>('ghi')
  const [activeDay, setActiveDay] = useState(13)
  const selected = days[activeDay]
  const unit = metric === 'frac' ? '%' : 'kWh/m²'
  const label = metrics.find(item => item.id === metric)?.quantity
  const selectedValue = dailyValue(selected, metric)
  const means = periods.map(period => {
    const valid = days.filter(day => day.period === period.id).flatMap(day => day.ghi === null ? [] : [day.ghi])
    return { ...period, mean: valid.reduce((sum, value) => sum + value, 0) / valid.length, n: valid.length }
  })

  return <>
    <p className="measurement-context">Penn State averaged more sunlight per day on July 14–20 than on July 1–13. Switch to Peak smoke mornings to see what changed within the morning hours.</p>
    <div className="measurement-month-stats" aria-label="Mean daily total horizontal sunlight by period">
      {means.map(period => <div key={period.id} className={`measurement-month-stat measurement-month-stat-${period.id}`}>
        <span>{period.label}</span>
        <strong>{period.mean.toFixed(2)} <small>kWh/m²</small></strong>
        <span>{period.dates} · {period.n} days with data</span>
      </div>)}
    </div>
    <div className="measurement-daily-controls">
      <div className="measurement-metric-control" role="group" aria-label="Daily light metric">
        {metrics.map(item => <button type="button" key={item.id} aria-pressed={metric === item.id} onClick={() => setMetric(item.id)}>{item.quantity}</button>)}
      </div>
      <label className="measurement-day-control">
        <span>Choose a date (EDT)</span>
        <select value={activeDay} onChange={event => setActiveDay(Number(event.target.value))}>
          {days.map((day, index) => <option value={index} key={day.date}>{monthDay(day.date)}</option>)}
        </select>
      </label>
    </div>
    <div className="measurement-chart" role="group" aria-label="Daily radiation and separate airport sky-cover comparison" aria-describedby="measurement-daily-note">
      <div className="measurement-plot-label"><h4>{label}</h4><span>{unit}</span></div>
      <DailyPlot values={days.map(day => dailyValue(day, metric))} activeDay={activeDay} metric={metric} />
      <div className="measurement-plot-label measurement-cloud-label"><h4>Cloud cover at the airport</h4><span>Average cloud-cover rank (0–5)</span></div>
      <DailyPlot values={days.map(day => day.cloud)} activeDay={activeDay} cloud />
    </div>
    <div className="measurement-active-day" aria-live="polite" aria-atomic="true">
      <strong>{monthDay(selected.date)} · {label} · {valueLabel(selectedValue, metric, 2)}{selectedValue !== null && metric !== 'frac' && ` ${unit}`}</strong>
      <span><ValidMinutes day={selected} metric={metric} /> · Airport cloud-cover rank {selected.cloud?.toFixed(2) ?? 'missing'}</span>
    </div>
    <p className="measurement-context" id="measurement-daily-note">
      Shading marks July 14–20. Crosses mark missing readings. Cloud cover is shown on a scale from clear (0) to fully obscured (5).
    </p>
    <details className="measurement-table">
      <summary>July daily data and completeness table</summary>
      <div className="measurement-table-viewport" tabIndex={0} role="region" aria-label="Scrollable July daily data and completeness table">
        <table>
          <caption>July 2026, EDT. Radiation columns show the daily total and valid minutes. Totals require 95% valid daylight minutes and a complete daily boundary.</caption>
          <thead><tr>
            <th scope="col">Date</th><th scope="col">Observed daylight minutes</th><th scope="col">GHI (kWh/m²)</th><th scope="col">DNI (kWh/m²)</th><th scope="col">DHI (kWh/m²)</th><th scope="col">Diffuse share</th><th scope="col">Airport rank (0–5)</th>
          </tr></thead>
          <tbody>{days.map(day => <tr key={day.date}>
            <th scope="row">{monthDay(day.date)}</th><td>{day.n}</td>
            {(['ghi', 'dni', 'dhi'] as const).map(id => <td key={id}>{valueLabel(day[id], id, 2)}<small>{day[`${id}_n`]} valid</small></td>)}
            <td>{valueLabel(day.diffuse_fraction, 'frac')}</td><td>{day.cloud?.toFixed(2) ?? 'Missing'}</td>
          </tr>)}</tbody>
        </table>
      </div>
    </details>
  </>
}

export default function Measurement({ scene }: { scene: Scene }) {
  const [view, setView] = useState<'matched' | 'daily'>('daily')
  const [data, setData] = useState<Dataset | null>(null)
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    Promise.all([
      loadJson<Matched[]>('data/radiation/matched-summary.json', signal),
      loadJson<Daily[]>('data/radiation/daily.json', signal),
      loadJson<Sky[]>('data/bridge/sky.json', signal),
      loadJson<Asset[]>('assets/asset_manifest.json', signal),
      loadJson<Source[]>('research/source_register.json', signal),
    ]).then(([matched, daily, sky, assets, sources]) => {
      if (signal.aborted) return
      setData({ matched, daily, sky, station: assets.find(item => item.asset_id === 'station'), sources })
    }).catch(() => {
      if (!signal.aborted) setFailed(true)
    })
    return () => controller.abort()
  }, [attempt])

  const mapped = data?.sky.slice(12, 16)
  const station = data?.station
  const sourceIds = new Set([...scene.sourceIds, 'HMS'])

  return <section className="measurement" id={scene.id} aria-labelledby="measurement-title" data-scroll-scene>
    <header className="measurement-arrival" data-photo={station ? 'true' : undefined}>
      {station && <figure className="measurement-station">
        <picture>
          <source media="(max-width: 700px)" srcSet={publicUrl(station.paths[0])} />
          <img src={publicUrl(station.paths[0])} srcSet={`${publicUrl(station.paths[0])} 760w, ${publicUrl(station.paths[1])} 1318w`} sizes="100vw" alt={station.alt_text} loading="lazy" decoding="async" />
        </picture>
        <figcaption>Penn State SURFRAD site. Photograph published in NOAA’s 2024 review. <a href={station.source_page_url}>{station.attribution_text}</a></figcaption>
      </figure>}
      <div className="measurement-intro">
        <h2 id="measurement-title" tabIndex={-1}>{scene.title}</h2>
        <p className="measurement-lede">On July 14, NOAA mapped heavy wildfire smoke over Penn State. That morning, the station measured about a third less direct sunlight than the day before at similar sun angles.</p>
      </div>
    </header>
    <div className="wrap">
      <section className="measurement-panel" aria-labelledby="measurement-chart-title">
        <div className="measurement-panel-header">
          <h3 id="measurement-chart-title">How the light changed</h3>
          <div className="measurement-view" role="group" aria-label="Penn State measurements">
            <button type="button" aria-pressed={view === 'daily'} onClick={() => setView('daily')}>All of July</button>
            <button type="button" aria-pressed={view === 'matched'} onClick={() => setView('matched')}>Peak smoke mornings</button>
          </div>
        </div>
        {data && (view === 'matched' ? <PeakSmokeMornings comparisons={data.matched} /> : <AllJuly days={data.daily} />)}
        {!data && !failed && <p className="measurement-context" role="status">Loading Penn State measurements…</p>}
        {failed && <div className="measurement-context" role="status">
          <p>The chart data could not load.</p>
          <button className="measurement-retry" type="button" onClick={() => { setFailed(false); setAttempt(previous => previous + 1) }}>Retry</button>
        </div>}
        <p className="measurement-method"><a href="?view=methods#station">How we compared the sunlight readings</a></p>
      </section>
      {mapped && <aside className="measurement-mapped" aria-label="Mapped smoke at Penn State">
        <div>
          <h3>Mapped smoke over the station</h3>
          <p>The highest smoke class NOAA mapped over the station each UTC day. The archive records neither smoke height nor ground concentration.</p>
        </div>
        <dl className="measurement-density">{mapped.map(day => <div key={day.date}>
          <dt>{monthDay(day.date)}</dt><dd className={`measurement-density-${day.hms_PennState_max_density}`}>{mappedClasses[day.hms_PennState_max_density]}</dd>
        </div>)}</dl>
      </aside>}
      {data && <ul className="measurement-sources" aria-label="Penn State data sources">
        {data.sources.filter(source => sourceIds.has(source.id)).map(source => <li key={source.id}><a href={source.url}>{source.title}</a></li>)}
      </ul>}
    </div>
  </section>
}
