import { Fragment, useEffect, useRef, useState } from 'react';
import type { ComponentType, ReactEventHandler } from 'react';
import { jumpToScene, publicUrl } from './shared';
import type { Scene } from './shared';
import ContinentalMap from './cinematic/ContinentalMap';
import { SolarSequence } from './cinematic/Sequences';
import LightLab from './LightLab';
import Measurement from './Measurement';
import SmokePassage from './SmokePassage';
import Agriculture from './Agriculture';
import Consequences from './Consequences';
import Methods from './Methods';
import Storyboard from './Storyboard';

interface StoryDocument {
  title: string;
  subtitle: string;
}

interface StoryManifest {
  document: StoryDocument;
  scenes: Scene[];
}

interface Asset {
  asset_id: string;
  alt_text: string;
  attribution_text: string;
  source_page_url: string | null;
  paths: string[];
}

interface Source {
  id: string;
  title: string;
  url: string;
}

interface StoryData {
  manifest: StoryManifest;
  assets: Asset[];
  sources: Source[];
}

const sceneComponents: Record<string, ComponentType<{ scene: Scene }>> = {
  'follow-smoke': ContinentalMap,
  'light-lab': LightLab,
  measurement: Measurement,
};

async function loadJson<T>(path: string, signal: AbortSignal): Promise<T> {
  const response = await fetch(publicUrl(path), { signal });
  if (!response.ok) throw new Error(`Unable to load ${path}`);
  return response.json();
}

function Photo({ asset, sizes, eager = false, onLoad }: { asset: Asset; sizes: string; eager?: boolean; onLoad?: ReactEventHandler<HTMLImageElement> }) {
  const [small, large] = asset.paths;
  return (
    <picture>
      <source media="(max-width: 700px)" srcSet={publicUrl(small)} />
      <img
        src={publicUrl(large ?? small)}
        srcSet={large ? `${publicUrl(small)} 960w, ${publicUrl(large)} 1800w` : undefined}
        sizes={sizes}
        alt={asset.alt_text}
        loading={eager ? 'eager' : 'lazy'}
        fetchPriority={eager ? 'high' : 'auto'}
        decoding="async"
        onLoad={onLoad}
      />
    </picture>
  );
}

function Opening({ scene, story, earth }: { scene: Scene; story: StoryDocument; earth: Asset }) {
  const lastWord = scene.title.lastIndexOf(' ');
  return (
    <section className="opening" id={scene.id} aria-labelledby="opening-title">
      <div className="opening-shot">
        <div className="opening-art">
          <Photo asset={earth} sizes="100vw" eager />
        </div>
        <div className="wrap opening-inner">
          <div className="opening-copy">
            <h1 id="opening-title" tabIndex={-1}>
              {scene.title.slice(0, lastWord)} <em>{scene.title.slice(lastWord + 1)}</em>
            </h1>
            <p className="opening-subtitle">{story.subtitle}</p>
            <a className="opening-scroll-cue" href="#prologue" onClick={(event) => jumpToScene(event, 'prologue')}>Scroll to begin</a>
          </div>
          <p className="opening-caption">
            {scene.caption}{' '}
            {earth.source_page_url && <a href={earth.source_page_url} target="_blank" rel="noreferrer">{earth.attribution_text}</a>}
          </p>
        </div>
      </div>
      <p className="wrap opening-body">{scene.body}</p>
    </section>
  );
}

const archiveFrames = [
  { slug: 'smoke23', year: '2023', date: 'June 7, 2023', instrument: 'GOES-16', count: '110 million people', detail: 'were affected by smoke in June 2023, NOAA estimates.' },
  { slug: 'smoke26', year: '2026', date: 'July 14, 2026', instrument: 'NOAA-21 VIIRS', count: '120 million people', detail: 'experienced unhealthy air on the worst day at their location during the 2026 event, NOAA estimates.' },
] as const;


type ArchiveFrame = typeof archiveFrames[number];

function FrameDate({ frame }: { frame: ArchiveFrame }) {
  return (
    <p className="archive-date">
      <time dateTime={frame.year === '2023' ? '2023-06-07' : '2026-07-14'}>{frame.date}</time>
      <span>{frame.instrument}</span>
    </p>
  );
}

function SatelliteFrame({ asset, frame, sizes }: { asset: Asset; frame: ArchiveFrame; sizes: string }) {
  return (
    <figure className="satellite-frame">
      <div className="archive-image"><Photo asset={asset} sizes={sizes} /></div>
      <figcaption>
        <FrameDate frame={frame} />
        <p className="archive-image-credit">{asset.attribution_text}</p>
      </figcaption>
    </figure>
  );
}

function Prologue({ scene, assets, sources }: { scene: Scene; assets: Asset[]; sources: Source[] }) {
  const [step, setStep] = useState(0);
  const [secondReady, setSecondReady] = useState(false);
  const journey = useRef<HTMLDivElement>(null);
  const evidence = scene.sourceIds.flatMap((id) => {
    const source = sources.find((entry) => entry.id === id);
    return source ? [source] : [];
  });
  const activeFrame = archiveFrames[step === 1 && secondReady ? 1 : 0];
  const activeAsset = assets.find((asset) => asset.asset_id === activeFrame.slug);

  useEffect(() => {
    const container = journey.current;
    const secondBeat = container?.querySelectorAll<HTMLElement>('.archive-beat')[1];
    if (!secondBeat) return;
    const preference = matchMedia('(min-width: 850px) and (min-height: 670px) and (prefers-reduced-motion: no-preference)');
    let frame = 0;

    function update() {
      frame = 0;
      if (preference.matches && secondBeat) {
        setStep(secondBeat.getBoundingClientRect().top <= window.innerHeight * 0.53 ? 1 : 0);
      }
    }

    function queueUpdate() {
      if (preference.matches && !frame) frame = requestAnimationFrame(update);
    }
    update();
    window.addEventListener('scroll', queueUpdate, { passive: true });
    window.addEventListener('resize', queueUpdate);
    preference.addEventListener('change', queueUpdate);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', queueUpdate);
      window.removeEventListener('resize', queueUpdate);
      preference.removeEventListener('change', queueUpdate);
    };
  }, []);

  return (
    <section className="prologue" id={scene.id} aria-labelledby="prologue-title">
      <div className="wrap">
        <div className="prologue-intro">
          <div>
            <h2 id="prologue-title" tabIndex={-1}>{scene.title}</h2>
          </div>
          <p className="prologue-body">{scene.body}</p>
        </div>

        <div className="archive-journey" ref={journey}>
          <div className="archive-stage">
            <figure className="satellite-frame">
              <div className="archive-image archive-crossfade">
                {archiveFrames.map((archiveFrame, index) => {
                  const asset = assets.find((item) => item.asset_id === archiveFrame.slug);
                  return asset && (
                    <div className="archive-layer" key={archiveFrame.year}
                      data-visible={index === 0 || activeFrame.year === archiveFrame.year}
                      aria-hidden={activeFrame.year !== archiveFrame.year}
                    >
                      <Photo asset={asset} sizes="100vw" onLoad={index === 1 ? (event) => {
                        const image = event.currentTarget;
                        if (typeof image.decode !== 'function') {
                          setSecondReady(true);
                          return;
                        }
                        void image.decode().then(() => setSecondReady(true), () => {});
                      } : undefined} />
                    </div>
                  );
                })}
              </div>
              <figcaption>
                <FrameDate frame={activeFrame} />
                {activeAsset && <p className="archive-image-credit">{activeAsset.attribution_text}</p>}
              </figcaption>
            </figure>
          </div>
          <div className="archive-beats">
            {archiveFrames.map((frame, index) => {
              const asset = assets.find((item) => item.asset_id === frame.slug);
              return (
                <article key={frame.year} className="archive-beat" data-active={step === index ? 'true' : undefined}>
                  <div className="archive-beat-copy">
                    <h3 className="archive-beat-year">{frame.year}</h3>
                    {asset && <div className="archive-beat-image"><SatelliteFrame asset={asset} frame={frame} sizes="92vw" /></div>}
                    <p className="archive-detail">About <strong>{frame.count}</strong> {frame.detail}</p>
                  </div>
                </article>
              );
            })}
          </div>
        </div>

        <div className="prologue-notes">
          <p className="prologue-caption">{scene.caption}</p>
          <details className="prologue-sources">
            <summary>Sources</summary>
            <ul>{evidence.map((source) => (
              <li key={source.id}><a href={source.url} target="_blank" rel="noreferrer">{source.title}</a></li>
            ))}</ul>
          </details>
        </div>
      </div>
    </section>
  );
}

function Documentary() {
  const [story, setStory] = useState<StoryData | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      loadJson<StoryManifest>('content/scene_manifest.json', controller.signal),
      loadJson<Asset[]>('assets/asset_manifest.json', controller.signal),
      loadJson<Source[]>('research/source_register.json', controller.signal),
    ]).then(([manifest, assets, sources]) => {
      setStory({ manifest, assets, sources });
    }).catch(() => {
      if (!controller.signal.aborted) setError(true);
    });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!story) return;
    const opening = document.getElementById('opening');
    if (!opening) return;
    const effects = matchMedia('(prefers-reduced-motion: no-preference)');
    let frame = 0;

    function measure() {
      frame = 0;
      const travel = Math.max(1, (opening?.clientHeight ?? 0) - window.innerHeight);
      const orbit = effects.matches ? Math.max(0, Math.min(1, window.scrollY / travel)) : 0;
      opening?.style.setProperty('--orbit-progress', String(orbit));
    }

    function queueMeasure() {
      if (!frame) frame = window.requestAnimationFrame(measure);
    }

    const initial = document.getElementById(window.location.hash.slice(1));
    initial?.scrollIntoView();
    measure();
    window.addEventListener('scroll', queueMeasure, { passive: true });
    window.addEventListener('resize', queueMeasure);
    effects.addEventListener('change', queueMeasure);
    return () => {
      cancelAnimationFrame(frame);
      effects.removeEventListener('change', queueMeasure);
      window.removeEventListener('scroll', queueMeasure);
      window.removeEventListener('resize', queueMeasure);
    };
  }, [story]);

  if (!story) return (
    <main className="story-loading">
      <h1>Beyond the Burn</h1>
      <p role="status">{error ? 'The story could not be loaded.' : 'Loading the documentary…'}</p>
      {error && <button type="button" onClick={() => window.location.reload()}>Reload</button>}
    </main>
  );

  const { document: storyDocument, scenes } = story.manifest;
  const opening = scenes.find((scene) => scene.id === 'opening');
  const prologue = scenes.find((scene) => scene.id === 'prologue');
  const earth = story.assets.find((asset) => asset.asset_id === 'earth');

  return (
    <>
      <a className="skip-link" href="#opening" onClick={(event) => jumpToScene(event, 'opening')}>Skip to the story</a>
      <main>
        {opening && earth && <Opening scene={opening} story={storyDocument} earth={earth} />}
        {prologue && <Prologue scene={prologue} assets={story.assets} sources={story.sources} />}
        <section className="story-question" aria-labelledby="sun-question">
          <div className="wrap">
            <h2 id="sun-question">How does smoke change sunlight?</h2>
            <p>A smoky sky can send less sunlight straight to the ground and more light in from the sides. At Penn State, instruments measured the difference.</p>
          </div>
        </section>
        {Object.keys(sceneComponents).map((id) => {
          const scene = scenes.find((item) => item.id === id);
          const Component = sceneComponents[id];
          if (!scene || !Component) return null;
          return id === 'light-lab'
            ? <Fragment key={id}><SmokePassage /><Component scene={scene} /></Fragment>
            : <Component scene={scene} key={id} />;
        })}
        <SolarSequence />
        <Agriculture scenes={scenes} assets={story.assets} sources={story.sources} />
        <Consequences sources={story.sources} />
      </main>

      <footer className="story-footer">
        <div className="wrap footer-inner">
          <p>Scroll design inspired by <a href="https://www.nationalgeographic.com/into-the-amazon/">National Geographic’s <cite>Into the Amazon</cite></a>.</p>
          <a href="?view=methods">Sources and methods</a>
          <a href="?view=storyboard">Camera studies</a>
          <a href="#opening" onClick={(event) => jumpToScene(event, 'opening')}>Back to opening</a>
        </div>
      </footer>
    </>
  );
}

export default function App() {
  const view = new URLSearchParams(window.location.search).get('view');
  if (view === 'methods') return <Methods />;
  if (view === 'storyboard') return <Storyboard />;
  return <Documentary />;
}
