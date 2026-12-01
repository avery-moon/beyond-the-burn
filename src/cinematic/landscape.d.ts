export interface ReelRenderer {
  draw(progress: number, haze: number, time: number, paused?: boolean): void;
  dispose(): void;
}
export function createLandscape(canvas: HTMLCanvasElement, kind: 'plant' | 'descent' | 'city'): ReelRenderer;
