import { useEffect, useRef } from 'react';
import { publicUrl } from './shared';
import './SmokePassage.css';

export default function SmokePassage() {
  const section = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const frame = section.current;
    const surface = canvas.current;
    if (!frame || !surface || typeof IntersectionObserver === 'undefined') return;
    const preference = matchMedia('(min-width: 760px) and (prefers-reduced-motion: no-preference)');
    let dispose: (() => void) | undefined;
    let visible = false;
    let generation = 0;

    async function update() {
      const run = ++generation;
      dispose?.();
      dispose = undefined;
      if (!preference.matches || !visible || !frame || !surface) return;
      try {
        const { startSmokePassage } = await import('./smoke-renderer');
        if (run !== generation) return;
        dispose = startSmokePassage(frame, surface);
      } catch {
        // The still illustration stays visible when WebGL is unavailable.
      }
    }

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      void update();
    }, { rootMargin: '320px 0px' });
    observer.observe(frame);
    preference.addEventListener('change', update);
    return () => {
      generation++;
      preference.removeEventListener('change', update);
      observer.disconnect();
      dispose?.();
    };
  }, []);

  return (
    <section className="smoke-passage" id="inside-haze" ref={section} aria-labelledby="passage-title" data-scroll-scene>
      <div className="smoke-passage-frame">
        <img className="smoke-passage-still" src={publicUrl('assets/optimized/smoke-passage.webp')} alt="" loading="lazy" decoding="async" />
        <canvas ref={canvas} className="smoke-passage-canvas" aria-hidden="true" />
        <div className="wrap smoke-passage-copy">
          <h2 id="passage-title">Inside the haze</h2>
        </div>
      </div>
    </section>
  );
}
