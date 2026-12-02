import { useEffect, useRef, useState } from 'react';
import type { ReactNode, RefObject } from 'react';
import type { CanopyLayer, ReelRenderer } from './landscape.js';
import { publicUrl } from '../shared';
import SceneSkip from '../SceneSkip';
import './reel.css';

export const clamp = (value: number) => Math.min(1, Math.max(0, value));
const motionQuery = '(prefers-reduced-motion: reduce), (max-height: 590px)';

export function useStage() {
  const section = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState(() => ({ progress: 0, still: matchMedia(motionQuery).matches }));
  useEffect(() => {
    const preference = matchMedia(motionQuery);
    let queued = 0;
    function update() {
      queued = 0;
      if (!section.current || !stage.current) return;
      const length = section.current.offsetHeight - stage.current.offsetHeight;
      const progress = clamp(-section.current.getBoundingClientRect().top / Math.max(1, length - window.innerHeight * .65));
      const still = preference.matches;
      setPosition(previous => previous.progress === progress && previous.still === still ? previous : { progress, still });
    }
    function queue() {
      if (!queued) queued = requestAnimationFrame(update);
    }
    const resize = new ResizeObserver(queue);
    if (stage.current) resize.observe(stage.current);
    update();
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue);
    preference.addEventListener('change', queue);
    return () => {
      cancelAnimationFrame(queued);
      resize.disconnect();
      window.removeEventListener('scroll', queue);
      window.removeEventListener('resize', queue);
      preference.removeEventListener('change', queue);
    };
  }, []);
  return { section, stage, ...position };
}

export function Stage({ id, label, className, refs, children }: {
  id: string;
  label: string;
  className: string;
  refs: { section: RefObject<HTMLElement | null>; stage: RefObject<HTMLDivElement | null>; still: boolean };
  children: ReactNode;
}) {
  return <section id={id} className={`cinematic ${className}`} ref={refs.section} aria-label={label} data-scroll-scene>
    <div className="cinematic-stage" ref={refs.stage}>
      {!refs.still && <SceneSkip />}
      {children}
    </div>
  </section>;
}

export function SceneCanvas({ kind, progress, haze, still, fallback, leaf }: {
  kind: 'plant' | 'city' | 'solar';
  progress: number;
  haze: number;
  still: boolean;
  fallback: string;
  leaf?: CanopyLayer;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const latest = useRef({ progress, haze, still, leaf });
  const [unavailable, setUnavailable] = useState(false);
  latest.current = { progress, haze, still, leaf };

  useEffect(() => {
    const node = canvas.current;
    if (!node) return;
    let renderer: ReelRenderer | undefined;
    let loading = false;
    let visible = false;
    let disposed = false;
    let frame = 0;
    let last = 0;
    let time = 0;
    let previous = '';
    function fail() {
      setUnavailable(true);
      cancelAnimationFrame(frame);
      renderer?.dispose();
      renderer = undefined;
    }
    function tick(now: number) {
      if (!visible || !renderer) return;
      const state = latest.current;
      const key = [state.progress, state.haze, state.leaf, node!.clientWidth, node!.clientHeight].join(':');
      if (now - last >= 32 && (!state.still || previous !== key)) {
        if (!state.still && last) time += Math.min((now - last) / 1000, .06);
        try {
          renderer.draw(state.progress, state.haze, time, state.still, state.leaf);
        } catch {
          fail();
          return;
        }
        previous = key;
        last = now;
      }
      frame = requestAnimationFrame(tick);
    }
    async function load() {
      loading = true;
      try {
        if (kind === 'solar') {
          const { createSolar } = await import('./solar.js');
          if (disposed) return;
          renderer = createSolar(node!);
        } else {
          const { createLandscape } = await import('./landscape.js');
          if (disposed) return;
          renderer = createLandscape(node!, kind);
        }
        if (visible) frame = requestAnimationFrame(tick);
      } catch {
        if (!disposed) fail();
      }
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      cancelAnimationFrame(frame);
      if (!visible) return;
      if (renderer) frame = requestAnimationFrame(tick);
      else if (!loading) void load();
    });
    observer.observe(node);
    node.addEventListener('webglcontextlost', fail);
    return () => {
      disposed = true;
      observer.disconnect();
      cancelAnimationFrame(frame);
      node.removeEventListener('webglcontextlost', fail);
      renderer?.dispose();
    };
  }, [kind]);

  return <div className={`cinematic-art cinematic-art-${kind}`} aria-hidden="true"
    data-leaf-layer={leaf} data-scattered-light={leaf && haze > 0 ? true : undefined}>
    <img src={publicUrl(fallback)} alt="" loading="lazy" decoding="async" />
    <canvas ref={canvas} hidden={unavailable} />
  </div>;
}
