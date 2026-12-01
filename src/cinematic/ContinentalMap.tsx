import { useEffect, useRef, useState } from 'react';
import { Stage, useStage } from './Stage';
import { densities, useReelData } from './data';
import type { TimelineDay } from './data';
import type { Scene } from '../shared';

type Point = [number, number];
type Density = 'Light' | 'Medium' | 'Heavy';
type MapArchive = { land: [number, Point[]][]; smoke: [Density, Point[][]][][] };
const colours = { Light: '#e2c58e', Medium: '#c98c54', Heavy: '#a7533b' };
const opacity = { Light: .045, Medium: .07, Heavy: .12 };
const labels: [number, number, string][] = [
  [-80, 46, 'GREAT LAKES'], [-90.5, 50.8, 'ONTARIO'],
  [-77.93, 40.72, 'Penn State'], [-83.56, 41.65, 'Toledo'], [-71.06, 42.36, 'Boston'],
];

function paint(canvas: HTMLCanvasElement, archive: MapArchive, day: number, progress: number) {
  const { clientWidth: width, clientHeight: height } = canvas;
  const ratio = Math.min(1.5, devicePixelRatio);
  const pixelWidth = Math.round(width * ratio);
  const pixelHeight = Math.round(height * ratio);
  if (canvas.width !== pixelWidth) canvas.width = pixelWidth;
  if (canvas.height !== pixelHeight) canvas.height = pixelHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.fillStyle = '#17333f';
  ctx.fillRect(0, 0, width, height);
  const scale = Math.min(width / 54, height / 37) * 1.1 * (1 + .12 * Math.sin(progress * Math.PI));
  const cx = width * (width < 700 ? .52 : .68);
  const cy = height * .5;
  const lon0 = -88 + 6 * progress;
  const project = (lon: number, lat: number): Point => [
    cx + (lon - lon0) * scale * Math.cos(43 * Math.PI / 180), cy - (lat - 44) * scale,
  ];
  function ring(points: Point[]) {
    points.forEach(([lon, lat], i) => {
      const [x, y] = project(lon, lat);
      if (i === 0) ctx!.moveTo(x, y);
      else ctx!.lineTo(x, y);
    });
    ctx!.closePath();
  }
  function line(from: Point, to: Point) {
    ctx!.beginPath();
    ctx!.moveTo(...project(...from));
    ctx!.lineTo(...project(...to));
    ctx!.stroke();
  }
  for (const [type, points] of archive.land) {
    ctx.beginPath();
    ring(points);
    ctx.fillStyle = type % 2 ? '#526b5b' : '#17333f';
    ctx.fill();
    ctx.strokeStyle = '#a8b5a15c';
    ctx.lineWidth = .65;
    ctx.stroke();
  }
  ctx.strokeStyle = '#d2e3df20';
  for (let lon = -120; lon <= -55; lon += 5) line([lon, 23], [lon, 66]);
  for (let lat = 25; lat <= 65; lat += 5) line([-120, lat], [-53, lat]);
  for (const density of Object.keys(colours) as Density[]) {
    for (const [kind, rings] of archive.smoke[day - 1]) {
      if (kind !== density) continue;
      ctx.beginPath();
      rings.forEach(ring);
      ctx.globalAlpha = opacity[density];
      ctx.fillStyle = colours[density];
      ctx.fill('evenodd');
      ctx.globalAlpha = 1;
      ctx.strokeStyle = colours[density] + '55';
      ctx.lineWidth = .45;
      ctx.stroke();
    }
  }
  ctx.font = width < 480 ? '10px system-ui' : '12px system-ui';
  for (const [lon, lat, label] of labels) {
    const [x, y] = project(lon, lat);
    ctx.fillStyle = '#f0e6ce';
    if (label !== label.toUpperCase()) {
      ctx.beginPath();
      ctx.arc(x, y, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillText(label, x + 7, y - 7);
  }
}

export default function ContinentalMap({ scene }: { scene: Scene }) {
  const refs = useStage();
  const canvas = useRef<HTMLCanvasElement>(null);
  const archive = useReelData<MapArchive>('hms-map.json');
  const timeline = useReelData<TimelineDay[]>('timelines.json');
  const [manual, setManual] = useState<number>();
  const [playing, setPlaying] = useState(false);
  const day = manual ?? (refs.still ? 14 : 1 + Math.round(refs.progress * 30));
  const camera = refs.still ? .45 : refs.progress;

  useEffect(() => {
    const node = canvas.current;
    const maps = archive.data;
    if (!node || !maps) return;
    const redraw = () => paint(node, maps, day, camera);
    redraw();
    const resize = new ResizeObserver(redraw);
    resize.observe(node);
    return () => resize.disconnect();
  }, [archive.data, day, camera]);

  useEffect(() => {
    if (!playing) return;
    const timer = window.setTimeout(() => {
      if (day < 31) setManual(day + 1);
      else setPlaying(false);
    }, 360);
    return () => window.clearTimeout(timer);
  }, [playing, day]);

  const caption = day === 13
    ? 'NOAA mapped light smoke over the Penn State radiation station on July 13.'
    : day === 14
      ? 'One day later, NOAA mapped heavy smoke over the same station.'
      : 'Follow NOAA’s daily smoke outlines across eastern North America. The map shows where analysts saw smoke overhead.';
  const density = timeline.data?.[day - 1]?.density;

  return <Stage refs={refs} id={scene.id} label={scene.title} className="cinematic-map">
    <div className="cinematic-art cinematic-map-art">
      <canvas ref={canvas} role="img" aria-label={`NOAA smoke outlines over eastern North America on July ${day}, 2026 UTC`} />
    </div>
    <div className="cinematic-copy">
      <h2 id="smokemap-title" tabIndex={-1}>{scene.title}</h2>
      <p>{caption}</p>
      {(archive.failed || timeline.failed) && <p role="status">The smoke archive could not load. <a href="?view=methods#archive">See the archive sources</a>.</p>}
    </div>
    <div className="cinematic-controls">
      <div className="cinematic-controls-header">
        <label htmlFor="continental-day">July {day}, 2026 <small>UTC</small></label>
        {density !== undefined && <span>Penn State · {densities[density]}</span>}
      </div>
      <input id="continental-day" type="range" min={1} max={31} value={day} aria-valuetext={`July ${day}, 2026 UTC`}
        aria-label="Continental smoke archive date" onChange={event => { setPlaying(false); setManual(Number(event.target.value)); }} />
      <div className="cinematic-control-links">
        <button type="button" onClick={() => { if (!playing) setManual(1); setPlaying(!playing); }}>{playing ? 'Pause July playback' : 'Play July'}</button>
        {manual !== undefined && !refs.still && <button type="button" onClick={() => { setPlaying(false); setManual(undefined); }}>Follow scroll</button>}
        <ul className="cinematic-legend" aria-label="Mapped smoke density">
          {Object.entries(colours).map(([name, colour]) => <li key={name}><i style={{ background: colour }} />{name}</li>)}
        </ul>
        <a className="reference-text" href="?view=methods#archive">NOAA HMS and Natural Earth</a>
      </div>
    </div>
  </Stage>;
}
