import { useState } from 'react';
import type { ReactNode } from 'react';
import { publicUrl } from '../shared';
import { SceneCanvas, Stage, clamp, useStage } from './Stage';
import { densities, useReelData } from './data';
import type { TimelineDay } from './data';
import type { CanopyLayer } from './landscape.js';

const solarBeats = [
  { at: 0, haze: .13, title: 'Sunlight on the panels', copy: 'Penn State measured how the light changed at one station. In New England, ISO New England estimated how much electricity rooftop and other small solar systems generated across the region.' },
  { at: .24, haze: .65, title: 'Solar generation fell', copy: 'Estimated daily generation fell from 49.40 GWh on July 13 to 37.96 GWh on July 14 as the smoke spread.' },
  { at: .50, haze: .78, title: 'Half as much solar energy', copy: 'On July 15, those systems generated an estimated 24.86 GWh, about half the July 13 total. Cloud cover also changes how much solar energy is produced from day to day.' },
  { at: .70, haze: .49, title: 'The grid kept running', copy: 'With less rooftop solar, homes can draw more power from the grid. Cooler conditions can also cut demand for air conditioning. On July 15, demand came in more than 4,000 MW below forecast at times. The grid kept running reliably.' },
];

const solarDates = [
  { progress: 0, day: 1 }, { progress: .18, day: 13 }, { progress: .24, day: 14 },
  { progress: .50, day: 15 }, { progress: .70, day: 16 }, { progress: 1, day: 31 },
];

function solarDay(progress: number) {
  const index = solarDates.findIndex(date => date.progress > progress);
  if (index === -1) return 31;
  const start = solarDates[index - 1];
  const end = solarDates[index];
  return Math.round(start.day + (end.day - start.day) * (progress - start.progress) / (end.progress - start.progress));
}

type Finding = { place: string; title: string; copy: string; source: string; credit: string };
const urbanFindings: Finding[] = [
  { place: 'State College, Pennsylvania · July 16', title: 'Fine particles rose at ground level', copy: 'The daily average reached 132.5 µg/m³ on July 16, up from 9.7 on July 14. NOAA had already mapped heavy smoke over the Penn State radiation station on July 14.', source: '?view=methods#ground-reports', credit: 'Provisional AirNow readings and NOAA HMS' },
  { place: 'Michigan · July 16–19', title: 'Asthma-related emergency visits doubled', copy: 'Michigan reported twice as many air-quality-related asthma emergency visits as on the same four weekdays a week earlier. Respiratory visits rose about 20%.', source: 'https://www.michigan.gov/egle/-/media/Project/Websites/egle/Documents/Programs/AQD/Air-Advisory-Council/Presentations/2026-8-12-your-health-and-wildfire-smoke.pdf', credit: 'Michigan health department, August 12 briefing' },
  { place: 'Wisconsin · July 2026', title: 'More than 2,000 severe asthma visits', copy: 'Wisconsin recorded more than 2,000 emergency visits for severe asthma in July. The average for July from 2021 to 2025 was about 1,600.', source: 'https://dnr.wisconsin.gov/sites/default/files/topic/AirQuality/AMSG/20260917Presentation.pdf#page=30', credit: 'Wisconsin DNR, September 17 briefing' },
  { place: 'Milwaukee, Wisconsin', title: 'The city paused outdoor work', copy: 'Milwaukee suspended non-emergency public works field operations as air quality deteriorated.', source: 'https://www.wpr.org/news/worst-smoke-levels-record-hazardous-air-conditions-wisconsin', credit: 'Wisconsin Public Radio' },
  { place: 'New York City · July 2026', title: 'Nearly 600 places to cool off', copy: 'During the heat and smoke emergency, the city kept cooling centres open, sent air-quality alerts, and coordinated mask distribution.', source: 'https://www.nyc.gov/site/em/about/press-releases/20260719_pr_NYCEM-Thanks-New-Yorkers-as-Wildfire-Smoke-Response-Concludes.page', credit: 'NYC Emergency Management, July 19' },
  { place: 'State College, Pennsylvania', title: 'Smoke overhead and particles at street level', copy: 'Compare what NOAA mapped over Penn State with daily fine-particle readings from a separate State College air monitor. The largest reading in these eight days came on July 16.', source: '?view=methods#ground-reports', credit: 'Provisional AirNow readings and NOAA HMS' },
];

function Plot({ values, index, maximum, label }: { values: number[]; index: number; maximum: number; label: string }) {
  const x = (i: number) => 12 + i * 616 / (values.length - 1);
  const y = (value: number) => 68 - value / maximum * 60;
  return <svg viewBox="0 0 640 76" preserveAspectRatio="none" role="img" aria-label={label} className="cinematic-plot">
    <path d="M12 68 H628" stroke="currentColor" opacity=".32" />
    <polyline points={values.map((v, i) => `${x(i)},${y(v)}`).join(' ')} fill="none" stroke="currentColor" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
    <path d={`M${x(index)} 2 V68`} stroke="currentColor" opacity=".65" vectorEffect="non-scaling-stroke" />
    <circle cx={x(index)} cy={y(values[index])} r="4" fill="currentColor" />
  </svg>;
}

export function SolarSequence() {
  const refs = useStage();
  const [manual, setManual] = useState<number>();
  const { data, failed } = useReelData<TimelineDay[]>('timelines.json');
  const beat = solarBeats.reduce((active, item) => refs.progress >= item.at ? item : active);
  const day = manual ?? (refs.still ? 15 : solarDay(refs.progress));
  const reading = data?.[day - 1];

  return <Stage refs={refs} id="solar" label="Solar generation in New England" className="cinematic-solar">
    <SceneCanvas kind="solar" progress={refs.still ? .48 : refs.progress} haze={beat.haze} still={refs.still}
      fallback="assets/optimized/solar-1800.webp" />
    <div className="cinematic-copy">
      <h2>{refs.still ? solarBeats[2].title : beat.title}</h2>
      <p>{refs.still ? solarBeats[2].copy : beat.copy}</p>
      {refs.still && <p>{solarBeats[3].copy}</p>}
      <a className="reference-text" href="?view=methods#grid">ISO New England data and methods</a>
    </div>
    <div className="cinematic-controls">
      {data && reading ? <>
        <div className="cinematic-controls-header">
          <label htmlFor="solar-day">July {day}</label>
          <span><strong>{reading.solar.toFixed(2)} GWh</strong> estimated daily small-scale solar</span>
        </div>
        <Plot values={data.map(item => item.solar)} index={day - 1} maximum={60} label="Estimated New England solar energy by day in July" />
        <input id="solar-day" aria-label="Solar generation date" aria-valuetext={`July ${day}, ${reading.solar.toFixed(2)} gigawatt-hours`}
          type="range" min={1} max={31} value={day} onChange={event => setManual(Number(event.target.value))} />
        {manual !== undefined && !refs.still && <button className="cinematic-resume" type="button" onClick={() => setManual(undefined)}>Follow scroll</button>}
      </> : <p role="status">{failed ? 'The solar data could not load.' : 'Loading solar data…'}</p>}
    </div>
  </Stage>;
}

export function CanopySequence({ light, leaf, children }: { light: 'direct' | 'scattered' | 'dim'; leaf: CanopyLayer; children: ReactNode }) {
  const refs = useStage();
  return <Stage refs={refs} id="canopy-scene" label="Inside the crop canopy" className={light === 'dim' ? 'cinematic-canopy cinematic-dim' : 'cinematic-canopy'}>
    <SceneCanvas kind="plant" progress={refs.still ? .65 : refs.progress} haze={light === 'direct' ? 0 : 1} still={refs.still}
      fallback="assets/optimized/crop-canopy.webp" leaf={leaf} />
    <div className="cinematic-controls canopy-observations">{children}</div>
  </Stage>;
}

function FindingCopy({ finding }: { finding: Finding }) {
  return <>
    <p className="cinematic-place">{finding.place}</p>
    <h3>{finding.title}</h3>
    <p>{finding.copy}</p>
    <a href={finding.source} className="reference-text">{finding.credit}</a>
  </>;
}

function AirTimeline({ autoDay, still, data, failed }: {
  autoDay: number; still: boolean; data?: TimelineDay[]; failed?: boolean;
}) {
  const [manual, setManual] = useState<number>();
  const day = manual ?? autoDay;
  const rows = data?.slice(12, 20);
  const reading = rows?.[day - 13];
  if (!rows || !reading) return <p role="status">{failed ? 'The State College data could not load.' : 'Loading State College data…'}</p>;

  return <>
    <div className="cinematic-controls-header">
      <label htmlFor="state-college-day">July {day}</label>
      <span><strong>{reading.pm25.toFixed(1)} µg/m³</strong> daily PM₂.₅</span>
      <span>Penn State · {densities[reading.density]}</span>
    </div>
    <Plot values={rows.map(item => item.pm25)} index={day - 13} maximum={150} label="State College daily fine particle concentrations, July 13 to 20" />
    <input id="state-college-day" aria-label="State College air quality date"
      aria-valuetext={`July ${day}, ${reading.pm25.toFixed(1)} micrograms per cubic metre`}
      type="range" min={13} max={20} value={day} onChange={event => setManual(Number(event.target.value))} />
    {manual !== undefined && !still && <button type="button" className="cinematic-resume" onClick={() => setManual(undefined)}>Follow scroll</button>}
  </>;
}

const finalStart = .78;

function StreetIntroduction() {
  return <>
    <h2 id="street-intro-title">When smoke reaches the ground</h2>
    <p>Penn State recorded changes in sunlight while smoke hung overhead. A separate ground monitor showed when fine particles rose in nearby State College.</p>
  </>;
}

export function UrbanJourney() {
  const refs = useStage();
  const progress = refs.progress;
  const finalProgress = clamp((progress - finalStart) / (1 - finalStart));
  const beat = progress >= finalStart ? 5 : Math.floor(progress / finalStart * 5);
  const final = beat === 5;
  const airDay = 13 + Math.round(finalProgress * 7);
  const timeline = useReelData<TimelineDay[]>('timelines.json');
  return <>
    <section className="street-intro" aria-labelledby="street-intro-title" data-scroll-scene>
      <img className="street-intro-smoke" src={publicUrl('assets/optimized/smoke-passage.webp')} alt="" loading="lazy" decoding="async" />
      <div className="wrap street-intro-copy"><StreetIntroduction /></div>
    </section>
    <Stage refs={refs} id="urban-journey" label="Health and community impacts" className="cinematic-urban">
      <SceneCanvas kind="city" progress={refs.still ? .4 : progress} haze={.48} still={refs.still}
        fallback="assets/optimized/illustrations/city.svg" />
      {refs.still ? <div className="cinematic-static-findings">
        {urbanFindings.map(item => <section key={item.title}><FindingCopy finding={item} /></section>)}
        <div className="cinematic-controls"><AirTimeline autoDay={16} still {...timeline} /></div>
      </div> : <>
        <div className={`cinematic-copy ${beat % 2 ? 'cinematic-copy-right' : ''}`} data-urban-beat={beat}>
          <FindingCopy finding={urbanFindings[beat]} />
        </div>
        {final && <div className="cinematic-controls"><AirTimeline autoDay={airDay} still={false} {...timeline} /></div>}
      </>}
    </Stage>
  </>;
}
