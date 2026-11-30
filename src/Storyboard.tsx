import { useEffect, useRef, useState } from 'react';
import { publicUrl } from './shared';
import './Storyboard.css';

const shots = [
  {
    id: 'orbit',
    title: 'Orbit to plume',
    frames: ['earth-1800.webp', 'storyboard-plume.webp', 'storyboard-plume.webp'],
    beats: ['Hold on Apollo 17’s archival Earth photograph.', 'Dissolve to the actual July 14 NOAA smoke outlines over North America.', 'Push in on the Great Lakes and Northeast, where the smoke had spread.'],
    evidence: 'Apollo 17 archive and July 14, 2026 NOAA HMS over NASA Blue Marble. The dissolve bridges two different views.',
  },
  {
    id: 'monitor',
    title: 'Plume to ground monitor',
    frames: ['storyboard-plume.webp', 'light-lab-landscape.webp', 'light-lab-landscape.webp'],
    beats: ['Start with what an analyst can see from above.', 'Pass through an illustrative layer and change perspective to ground level.', 'Land on a schematic air monitor. The measured value belongs to a site and a time.'],
    evidence: 'July 14 NOAA HMS map. The terrain and monitor are illustrations. The camera path gives no estimate of plume height.',
  },
  {
    id: 'canopy',
    title: 'Upper leaves to lower canopy',
    frames: ['crop-canopy.webp', 'crop-canopy.webp', 'crop-canopy.webp'],
    beats: ['Start above the lower leaves, where the direct beam meets the top of the canopy.', 'Move downward while paths fan out to show scattered light.', 'Hold in the shade, where lower leaves can receive light from multiple directions.'],
    evidence: 'Canopy and rays are qualitative illustrations. The shot does not model a crop or predict how much light reaches a leaf.',
  },
] as const;

export type ShotId = (typeof shots)[number]['id'];

export default function Storyboard() {
  const [index, setIndex] = useState(0);
  const [progress, setProgress] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [gpu, setGpu] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const render = useRef<((at: number) => void) | null>(null);
  const position = useRef(0);
  const shot = shots[index];
  const beat = progress < 34 ? 0 : progress < 69 ? 1 : 2;

  useEffect(() => {
    const surface = canvas.current;
    if (!surface) return;
    let cancelled = false;
    const controller = new AbortController();
    let cleanup: (() => void) | undefined;
    setGpu(false);
    import('./storyboard-renderer')
      .then(({ createStoryboardShot }) => {
        if (cancelled) return;
        return createStoryboardShot(surface, shot.id, controller.signal, () => setGpu(false));
      })
      .then((result) => {
        if (!result) return;
        if (cancelled) {
          result.dispose();
          return;
        }
        cleanup = result.dispose;
        render.current = result.render;
        result.render(position.current / 100);
        setGpu(true);
      })
      .catch(() => { if (!cancelled) setGpu(false); });
    return () => {
      cancelled = true;
      controller.abort();
      render.current = null;
      cleanup?.();
    };
  }, [shot.id]);

  useEffect(() => {
    position.current = progress;
    render.current?.(progress / 100);
  }, [progress]);

  useEffect(() => {
    if (!playing) return;
    const started = performance.now();
    const from = position.current;
    let request = 0;
    function tick(now: number) {
      const next = Math.min(100, from + (now - started) / 76);
      setProgress(next);
      if (next === 100) setPlaying(false);
      else request = requestAnimationFrame(tick);
    }
    request = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(request);
  }, [playing]);

  function selectShot(next: number) {
    setPlaying(false);
    setProgress(0);
    setIndex(next);
  }

  function seek(next: number) {
    setPlaying(false);
    setProgress(next);
  }

  return (
    <main className="storyboard">
      <div className="wrap">
        <a href="./">Back to Beyond the Burn</a>
        <h1>Three camera studies</h1>
        <p>Choose a shot. Play it or drag the playhead to see where the picture changes and when the evidence appears.</p>
        <fieldset className="board-controls">
          <legend>Choose a shot</legend>
          {shots.map((item, i) => <button type="button" key={item.id} aria-pressed={i === index} onClick={() => selectShot(i)}>{item.title}</button>)}
        </fieldset>
        <section aria-label={shot.title}>
          <figure className="board-frame" data-gpu={gpu}>
            <div className="board-screen" data-shot={shot.id} data-beat={beat}>
              <img src={publicUrl('assets/optimized/' + shot.frames[beat])} alt="" />
              <canvas ref={canvas} aria-hidden="true" />
            </div>
            <figcaption>{shot.evidence}</figcaption>
          </figure>
          <div className="board-playback">
            <button type="button" onClick={() => {
              if (playing) {
                setPlaying(false);
              } else {
                if (position.current >= 100) {
                  position.current = 0;
                  setProgress(0);
                }
                setPlaying(true);
              }
            }}>{playing ? 'Pause' : 'Play shot'}</button>
            <label htmlFor="shot-progress">Playhead</label>
            <input id="shot-progress" type="range" min="0" max="100" value={Math.round(progress)} aria-valuetext={`${(progress * .076).toFixed(1)} seconds`} onChange={(event) => seek(Number(event.currentTarget.value))} />
          </div>
          <ol className="board-beats">
            {shot.beats.map((text, i) => <li key={text}><button aria-current={beat === i ? 'step' : undefined} type="button" onClick={() => seek([0, 50, 88][i])}>{text}</button></li>)}
          </ol>
        </section>
      </div>
    </main>
  );
}
