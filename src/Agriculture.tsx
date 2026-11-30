import { useEffect, useState } from 'react';
import type { Scene } from './shared';
import { publicUrl } from './shared';
import './Agriculture.css';

interface Crop {
  id: string;
  name: string;
  pollination: string;
  stage: string;
  question: string;
  sourceIds: string[];
}

interface Context {
  scenes: Scene[];
  assets: { asset_id: string; alt_text: string; paths: string[]; attribution_text: string; source_page_url: string | null }[];
  sources: { id: string; title: string; url: string }[];
}

const lightStates = [
  { id: 'direct', name: 'Direct light', text: 'Upper leaves intercept much of the direct beam. Lower leaves sit in deeper shade.' },
  { id: 'scattered', name: 'More scattered light', text: 'Light arrives from more directions and can reach some of the shaded leaves.' },
  { id: 'dim', name: 'Very dim light', text: 'When the total light drops far enough, less is available for photosynthesis.' },
] as const;

function Sources({ ids, sources }: { ids: string[]; sources: Context['sources'] }) {
  return (
    <ul className="agriculture-sources">
      {ids.map((id) => {
        const source = sources.find((entry) => entry.id === id);
        if (!source) return null;
        return <li key={id}><a href={source.url}>{source.title}</a></li>;
      })}
    </ul>
  );
}

export default function Agriculture({ scenes, assets, sources }: Context) {
  const canopy = scenes.find((scene) => scene.id === 'canopy');
  const reproduction = scenes.find((scene) => scene.id === 'reproduction');
  const bee = assets.find((asset) => asset.asset_id === 'bee');
  const [light, setLight] = useState<(typeof lightStates)[number]>(lightStates[0]);
  const [leaf, setLeaf] = useState<'upper' | 'lower'>('lower');
  const [crops, setCrops] = useState<Crop[]>([]);
  const [cropId, setCropId] = useState('corn');
  const [comparisonId, setComparisonId] = useState('');
  const [failed, setFailed] = useState(false);
  const crop = crops.find((item) => item.id === cropId);
  const pairedCrop = crops.find((item) => item.id === comparisonId && item.id !== cropId);
  const leafReadings = {
    direct: { upper: 'Upper leaves intercept the direct beam first.', lower: 'The leaves above cast shade across the lower canopy.' },
    scattered: { upper: 'Scattered light arrives at upper leaves from multiple directions.', lower: 'Scattered light can reach lower leaves through more gaps.' },
    dim: { upper: 'Upper leaves receive less light when the whole canopy is in dim conditions.', lower: 'Lower leaves can still receive some scattered light, but there is less light overall.' },
  };

  useEffect(() => {
    const controller = new AbortController();
    fetch(publicUrl('content/crops.json'), { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error('Crop profiles could not be loaded.');
        return response.json();
      })
      .then(setCrops)
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });
    return () => controller.abort();
  }, []);

  if (!canopy || !reproduction) return null;

  return (
    <div className="agriculture">
      <section id="canopy" aria-labelledby="canopy-title">
        <div className="wrap agriculture-intro">
          <h2 id="canopy-title" tabIndex={-1}>{canopy.title}</h2>
          <p>The top leaves of a corn plant shade the ones below. Change the light to see what reaches those lower leaves.</p>
        </div>
        <figure className="canopy-figure" data-light={light.id}>
          <div className="canopy-image" data-leaf={leaf}>
            <img src={publicUrl('assets/optimized/crop-canopy.webp')} alt="Illustration of a dense corn canopy, from leaves near the top to stalks and shade below." loading="lazy" width="1672" height="941" />
            <div className="canopy-observation" aria-hidden="true" />
            <div className="canopy-hotspots" role="group" aria-label="Inspect a canopy layer">
              <button type="button" className="canopy-label canopy-label-top" aria-pressed={leaf === 'upper'} onClick={() => setLeaf('upper')}>Upper leaves</button>
              <button type="button" className="canopy-label canopy-label-bottom" aria-pressed={leaf === 'lower'} onClick={() => setLeaf('lower')}>Lower leaves</button>
            </div>
            <div className="canopy-image-reading" aria-live="polite"><strong>{leaf === 'upper' ? 'Upper leaves' : 'Lower leaves'}</strong><p>{leafReadings[light.id][leaf]}</p></div>
          </div>
          <figcaption className="wrap canopy-caption">Illustration of where light reaches the leaves.</figcaption>
        </figure>
        <div className="wrap agriculture-panel">
          <div>
            <fieldset className="canopy-choices">
              <legend>Compare light at the leaves</legend>
              {lightStates.map((entry) => (
                <button key={entry.id} type="button" aria-pressed={light.id === entry.id} onClick={() => setLight(entry)}>{entry.name}</button>
              ))}
            </fieldset>
            <p className="canopy-reading" role="status">{light.text}</p>
          </div>
          <div>
            <p>{canopy.body}</p>
            <a href="?view=methods#canopy">Canopy evidence and methods</a>
          </div>
        </div>
      </section>

      <section className="wrap agriculture-reproduction" id="reproduction" aria-labelledby="reproduction-title">
        {bee && (
          <figure className="agriculture-bee">
            <picture>
              <source media="(max-width: 700px)" srcSet={publicUrl(bee.paths[0])} />
              <img src={publicUrl(bee.paths[1] ?? bee.paths[0])} alt={bee.alt_text} loading="lazy" />
            </picture>
            <figcaption>{bee.source_page_url ? <a href={bee.source_page_url}>{bee.attribution_text}</a> : bee.attribution_text}</figcaption>
          </figure>
        )}
        <div className="agriculture-crop">
          <h2 id="reproduction-title" tabIndex={-1}>{reproduction.title}</h2>
          <p>{reproduction.body}</p>
          {crops.length > 0 ? (
            <>
              <fieldset id="crop-profile" className="crop-picker">
                <legend>Choose a crop</legend>
                {crops.map((item) => (
                  <button type="button" key={item.id} aria-pressed={item.id === cropId} onClick={() => setCropId(item.id)}>{item.name}</button>
                ))}
              </fieldset>
              <label htmlFor="crop-compare">Compare with another crop</label>
              <select id="crop-compare" value={pairedCrop?.id ?? ''} onChange={(event) => setComparisonId(event.currentTarget.value)}>
                <option value="">One crop at a time</option>
                {crops.filter((item) => item.id !== cropId).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
              </select>
            </>
          ) : <p role="status">{failed ? 'The crop profiles could not load.' : 'Loading crop profiles…'}</p>}
          {crop && (
            <div className="crop-profiles" data-paired={Boolean(pairedCrop)} aria-live="polite">
              {[crop, ...(pairedCrop ? [pairedCrop] : [])].map((item) => (
                <article className="crop-profile evidence-reveal" key={item.id}>
                  <h3>{item.name}</h3>
                  <dl>
                    <div><dt>How it pollinates</dt><dd>{item.pollination}</dd></div>
                    <div><dt>Growth stage to check</dt><dd>{item.stage}</dd></div>
                    <div><dt>What to investigate</dt><dd>{item.question}</dd></div>
                  </dl>
                  <details>
                    <summary>Sources for {item.name.toLowerCase()}</summary>
                    <Sources ids={item.sourceIds} sources={sources} />
                  </details>
                </article>
              ))}
            </div>
          )}
          <a href="?view=methods#crop-explorer">Pollination evidence and methods</a>
        </div>
      </section>
    </div>
  );
}
