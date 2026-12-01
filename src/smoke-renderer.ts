import {
  Mesh, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial, Vector2, WebGLRenderer,
} from 'three';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

const vertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  varying vec2 vUv;
  uniform vec2 uSize;
  uniform float uTravel;

  float hash(vec3 p) {
    p = fract(p * .3183099 + .1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }

  float noise(vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x),
          mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
      mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
          mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y),
      f.z
    );
  }

  float density(vec3 p) {
    vec3 q = p * vec3(1.2, 2.7, 1.35);
    float band = p.y + 0.29 * sin(p.x * 0.8 + p.z * 0.44);
    float f = noise(q) * .56 + noise(q * 2.06 + 5.1) * .29 + noise(q * 4.17) * .15;
    return smoothstep(.35, .70, f) * exp(-2.5 * band * band);
  }

  void main() {
    vec2 uv = vUv * 2.0 - 1.0;
    uv.x *= uSize.x / max(uSize.y, 1.0);
    vec3 origin = vec3(-.6 + uTravel * 1.05, .75 - uTravel * 1.16, -1.4 + uTravel * 3.15);
    vec3 ray = normalize(vec3(uv * .65, 1.0));
    vec3 sun = normalize(vec3(.55, .70, .65));
    float glow = pow(max(dot(ray, sun), 0.0), 15.0);
    vec3 background = mix(vec3(.055,.073,.086), vec3(.34,.24,.18), max(vUv.y, 0.0));
    background += vec3(.83,.53,.27) * glow * 1.55;
    vec4 volume = vec4(0);
    float start = hash(vec3(gl_FragCoord.xy, .3)) * .15;
    for(int i = 0; i < 34; i++) {
      vec3 p = origin + ray * (start + float(i) * .15);
      float d = density(p);
      float shade = clamp((d - density(p + sun * .28)) * 2.0 + .46, 0.0, 1.0);
      vec3 smoke = mix(vec3(.17,.13,.12), vec3(.95,.64,.38), shade);
      smoke *= .78 + glow * .42;
      float opacity = d * .19;
      volume.rgb += (1.0 - volume.a) * smoke * opacity;
      volume.a += (1.0 - volume.a) * opacity;
      if (volume.a > .96) break;
    }
    vec3 color = background * (1.0 - volume.a) + volume.rgb;
    gl_FragColor = vec4(color, 1.0);
  }
`;

export function startSmokePassage(section: HTMLElement, canvas: HTMLCanvasElement) {
  const renderer = new WebGLRenderer({ canvas, antialias: false, powerPreference: 'low-power' });
  const scene = new Scene();
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const geometry = new PlaneGeometry(2, 2);
  const material = new ShaderMaterial({
    vertexShader, fragmentShader,
    uniforms: { uSize: { value: new Vector2() }, uTravel: { value: 0 } },
  });
  const screen = new Mesh(geometry, material);
  screen.frustumCulled = false;
  scene.add(screen);
  let lost = false;
  let lastFrame = -Infinity;

  function draw() {
    if (lost) return;
    renderer.render(scene, camera);
    const veil = Math.max(0, (material.uniforms.uTravel.value - .58) / .42);
    section.style.setProperty('--passage-veil', String(veil * veil));
  }

  function resize() {
    const width = Math.max(canvas.clientWidth, 1);
    const height = Math.max(canvas.clientHeight, 1);
    const scale = Math.min(.65, 820 / width, 485 / height);
    renderer.setSize(Math.ceil(width * scale), Math.ceil(height * scale), false);
    material.uniforms.uSize.value.set(width, height);
    draw();
  }

  function contextLost(event: Event) {
    event.preventDefault();
    lost = true;
    section.removeAttribute('data-rendering');
  }

  canvas.addEventListener('webglcontextlost', contextLost);
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(canvas);
  resize();
  section.dataset.rendering = 'true';

  gsap.registerPlugin(ScrollTrigger);
  const progress = gsap.to(material.uniforms.uTravel, {
    value: 1,
    ease: 'none',
    onUpdate: () => {
      const now = performance.now();
      if (now - lastFrame < 32) return;
      lastFrame = now;
      draw();
    },
    onComplete: draw,
    onReverseComplete: draw,
    scrollTrigger: { trigger: section, start: 'top top', end: 'bottom bottom', scrub: .55, onScrubComplete: draw },
  });

  return () => {
    progress.scrollTrigger?.kill();
    progress.kill();
    resizeObserver.disconnect();
    canvas.removeEventListener('webglcontextlost', contextLost);
    delete section.dataset.rendering;
    section.style.removeProperty('--passage-veil');
    geometry.dispose();
    material.dispose();
    renderer.dispose();
  };
}
