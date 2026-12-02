export type CanopyLayer = 'upper' | 'lower';

export interface ReelRenderer {
  draw(progress: number, haze: number, time: number, paused?: boolean, leaf?: CanopyLayer): void;
  dispose(): void;
}
export function createLandscape(canvas: HTMLCanvasElement, kind: 'plant' | 'city'): ReelRenderer;
