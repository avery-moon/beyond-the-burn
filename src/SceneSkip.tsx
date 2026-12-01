import { useEffect } from 'react';

function skipScene(scene: HTMLElement, focusNext: boolean) {
  if (focusNext) {
    const next = scene.nextElementSibling as HTMLElement | null;
    const target = next?.querySelector<HTMLElement>('h2, h3, p') ?? next ?? scene.parentElement?.nextElementSibling;
    if (target instanceof HTMLElement) {
      if (!target.hasAttribute('tabindex')) target.tabIndex = -1;
      target.focus({ preventScroll: true });
    }
  }
  window.scrollTo({ top: Math.ceil(window.scrollY + scene.getBoundingClientRect().bottom), behavior: 'instant' });
}

export function useEdgeSceneSkip() {
  useEffect(() => {
    const pointer = matchMedia('(any-pointer: fine)');
    let lastSkip = -Infinity;

    function skipFromEdge(event: WheelEvent) {
      if (!pointer.matches || event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey ||
          event.deltaY <= Math.abs(event.deltaX) || !(event.target instanceof Element)) return;
      const width = document.documentElement.clientWidth;
      if (event.clientX >= 24 && event.clientX < width - 24) return;
      const scene = event.target.closest<HTMLElement>('[data-scroll-scene]') ??
        document.elementFromPoint(width / 2, event.clientY)?.closest<HTMLElement>('[data-scroll-scene]');
      if (!scene || scene.getBoundingClientRect().bottom <= 1) return;

      event.preventDefault();
      if (event.timeStamp - lastSkip > 400) skipScene(scene, false);
      lastSkip = event.timeStamp;
    }

    window.addEventListener('wheel', skipFromEdge, { passive: false });
    return () => window.removeEventListener('wheel', skipFromEdge);
  }, []);
}

export default function SceneSkip() {
  return <button type="button" className="scene-skip" title="You can also scroll down at either edge to skip" onClick={event => {
    const scene = event.currentTarget.closest<HTMLElement>('[data-scroll-scene]');
    if (scene) skipScene(scene, true);
  }}>Skip scene <span aria-hidden="true">↓</span></button>;
}
