import type { MouseEvent } from 'react';

export interface Scene {
  id: string;
  chapter: string;
  title: string;
  body: string;
  caption: string;
  claimIds: string[];
  sourceIds: string[];
  assetIds: string[];
  methodAnchor: string;
  methodUrl: string;
  transition: string;
  interaction: string;
  accessibleFallback: string;
  editions: string[];
  [key: string]: unknown;
}

export function publicUrl(path: string) {
  return import.meta.env.BASE_URL + path.replace(/^\/+/, '');
}

export function jumpToScene(event: MouseEvent<HTMLAnchorElement>, id: string) {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const scene = document.getElementById(id);
  if (!scene) return;
  event.preventDefault();
  if (window.location.hash !== '#' + id) window.history.pushState(null, '', '#' + id);
  scene.querySelector<HTMLElement>('h1, h2')?.focus({ preventScroll: true });
  scene.scrollIntoView({ block: 'start' });
}
