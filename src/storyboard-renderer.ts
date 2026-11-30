import {
  AmbientLight, BoxGeometry, Color, CylinderGeometry, DirectionalLight, Group, Mesh,
  MeshBasicMaterial, MeshStandardMaterial, PerspectiveCamera, PlaneGeometry, Scene,
  SRGBColorSpace, TextureLoader, WebGLRenderer,
} from 'three';
import type { ShotId } from './Storyboard';
import { publicUrl } from './shared';

const plates = {
  orbit: ['earth-1800.webp', 'storyboard-plume.webp'],
  monitor: ['storyboard-plume.webp', 'light-lab-landscape.webp'],
  canopy: ['crop-canopy.webp'],
};

function ease(value: number) {
  const p = Math.max(0, Math.min(1, value));
  return p * p * (3 - 2 * p);
}

export async function createStoryboardShot(canvas: HTMLCanvasElement, shot: ShotId, signal: AbortSignal, onLost: () => void) {
  const context = canvas.getContext('webgl2', { antialias: true });
  if (!context) return;
  const loader = new TextureLoader();
  const loaded = await Promise.allSettled(plates[shot].map((item) => loader.loadAsync(publicUrl('assets/optimized/' + item))));
  const textures = loaded.flatMap((item) => item.status === 'fulfilled' ? [item.value] : []);
  if (signal.aborted || textures.length !== plates[shot].length) {
    textures.forEach((texture) => texture.dispose());
    return;
  }

  let renderer: WebGLRenderer;
  try {
    renderer = new WebGLRenderer({ canvas, context, antialias: true });
  } catch (error) {
    textures.forEach((texture) => texture.dispose());
    throw error;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  const scene = new Scene();
  scene.background = new Color('#0b1116');
  const camera = new PerspectiveCamera(39, 1, .1, 30);
  const geometry = new PlaneGeometry(1, 1);
  const planes = textures.map((texture, i) => {
    texture.colorSpace = SRGBColorSpace;
    const material = new MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false });
    const plane = new Mesh(geometry, material);
    plane.position.z = -.9;
    plane.renderOrder = i;
    scene.add(plane);
    return plane;
  });

  const model = new Group();
  const shapes: Mesh[] = [];
  function part(g: BoxGeometry | CylinderGeometry, colour: string, x: number, y: number, z: number) {
    const partMesh = new Mesh(g, new MeshStandardMaterial({ color: colour, roughness: .62 }));
    partMesh.position.set(x, y, z);
    shapes.push(partMesh);
    model.add(partMesh);
  }
  if (shot === 'monitor') {
    part(new BoxGeometry(1.12, .12, .85), '#6d766d', 0, -1, 0);
    part(new CylinderGeometry(.045, .055, 1.55, 18), '#767e84', 0, -.25, 0);
    part(new BoxGeometry(.47, .51, .28), '#c3c9c7', .24, -.06, 0);
    part(new CylinderGeometry(.105, .105, .22, 20), '#86959a', 0, .64, 0);
    part(new CylinderGeometry(.20, .20, .065, 24), '#cfd4d2', 0, .78, 0);
    scene.add(model, new AmbientLight('#e6efff', 2));
    const sun = new DirectionalLight('#ffe2af', 3);
    sun.position.set(-4, 6, 4);
    scene.add(sun);
  }

  const rayMaterial = new MeshBasicMaterial({ color: '#fff0ac', depthWrite: false, transparent: true });
  const rayGeometry = new CylinderGeometry(.012, .012, 3.7, 8);
  const rays = Array.from({ length: 5 }, (_, i) => {
    const ray = new Mesh(rayGeometry, rayMaterial);
    ray.position.set(-.82 + i * .33, .67, 0);
    if (shot === 'canopy') scene.add(ray);
    return ray;
  });

  let progress = 0;
  let lost = false;
  function render(at: number) {
    if (lost) return;
    progress = at;
    const p = ease(at);
    const transition = ease((at - .29) / .42);
    camera.position.set(0, shot === 'canopy' ? .38 - p * .67 : 0, 7.2 - p * .75);
    camera.lookAt(0, camera.position.y * .45, 0);
    planes.forEach((plane, i) => {
      plane.material.opacity = i === 0 ? 1 : transition;
      const aspect = textures[i].image.width / textures[i].image.height;
      const height = 6.0 * Math.max(1, camera.aspect / aspect);
      plane.scale.set(height * aspect, height, 1);
      plane.position.x = shot === 'orbit' && i === 1 ? .24 * p : 0;
      plane.position.y = shot === 'canopy' ? p * .35 : 0;
    });

    if (shot === 'monitor') {
      const arrival = ease((at - .55) / .35);
      model.visible = arrival > 0;
      model.scale.setScalar(Math.max(.01, arrival));
      model.position.set(.64, -.55 * (1 - arrival), .12);
      model.rotation.y = -.56 + arrival * .9;
    }
    if (shot === 'canopy') {
      rayMaterial.opacity = .7 - p * .25;
      rays.forEach((ray, i) => {
        ray.rotation.z = .56 + (i - 2) * p * .24;
        ray.position.y = 1.02 - p * .8;
        ray.scale.y = .83 + (i % 2) * p * .29;
      });
    }
    renderer.render(scene, camera);
  }

  function resize() {
    const width = Math.max(1, canvas.clientWidth);
    const height = Math.max(1, canvas.clientHeight);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    render(progress);
  }

  function contextLost(event: Event) {
    event.preventDefault();
    lost = true;
    onLost();
  }

  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  canvas.addEventListener('webglcontextlost', contextLost);
  resize();

  return {
    render,
    dispose() {
      observer.disconnect();
      canvas.removeEventListener('webglcontextlost', contextLost);
      textures.forEach((texture) => texture.dispose());
      planes.forEach((plane) => plane.material.dispose());
      shapes.forEach((shape) => {
        shape.geometry.dispose();
        (shape.material as MeshStandardMaterial).dispose();
      });
      geometry.dispose();
      rayGeometry.dispose();
      rayMaterial.dispose();
      renderer.dispose();
    },
  };
}
