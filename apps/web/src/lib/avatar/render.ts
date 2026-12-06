import * as THREE from 'three';
import { avatarSpec, type Culture, type Kind } from './spec';
import { buildVoxels } from './voxels';

// One WebGL renderer for the whole app (browsers allow only a few live contexts). Each avatar is rendered once
// at FRAMES angles into a strip; the on-screen avatars then flip through their strip, so a list of twenty
// turning heads costs no more than drawing twenty small images.

export const FRAMES = 48;

let renderer: THREE.WebGLRenderer | null = null;
let failed = false;
const cache = new Map<string, HTMLCanvasElement>();
const waiting = new Map<string, ((c: HTMLCanvasElement | null) => void)[]>();
const queue: { key: string; id: string; kind: Kind; px: number; culture?: Culture }[] = [];
let pumping = false;

function getRenderer(): THREE.WebGLRenderer | null {
  if (renderer || failed) return renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
  } catch {
    failed = true; // no WebGL: callers fall back to initials
  }
  return renderer;
}

function buildScene(id: string, kind: Kind, culture?: Culture) {
  const spec = avatarSpec(id, kind, culture);
  const voxels = buildVoxels(spec, id);
  const geo = new THREE.BoxGeometry(1, 1, 1);
  const mat = new THREE.MeshLambertMaterial();
  const mesh = new THREE.InstancedMesh(geo, mat, voxels.length);
  const m = new THREE.Matrix4();
  const c = new THREE.Color();
  voxels.forEach(([x, y, z, col], i) => {
    m.makeTranslation(x + 0.5, y + 0.5, z + 0.5);
    mesh.setMatrixAt(i, m);
    mesh.setColorAt(i, c.set(col));
  });
  const bust = new THREE.Group();
  bust.add(mesh);
  bust.position.set(0, 0, 0);
  const pivot = new THREE.Group(); // turns around the head's vertical axis
  pivot.add(bust);
  bust.position.set(0, spec.wrap === 'gele' ? -9 : -7.5, 0); // a gele stands tall, so sit that bust a little lower

  const scene = new THREE.Scene();
  scene.add(pivot);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xc9a3b8, 1.15));
  const key = new THREE.DirectionalLight(0xffffff, 2.1);
  key.position.set(9, 12, 10);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xf5d7de, 0.7);
  rim.position.set(-10, 4, -6);
  scene.add(rim);

  // Framed like a portrait, seen from a little above so the top and sides of the head read as 3D.
  const cam = new THREE.OrthographicCamera(-8.9, 8.9, 8.9, -8.9, 0.1, 100);
  cam.position.set(0, 11, 28);
  cam.lookAt(0, 1.1, 0);
  return { scene, cam, pivot, dispose: () => { geo.dispose(); mat.dispose(); mesh.dispose(); } };
}

function renderStrip(id: string, kind: Kind, px: number, culture?: Culture): HTMLCanvasElement | null {
  const r = getRenderer();
  if (!r) return null;
  const { scene, cam, pivot, dispose } = buildScene(id, kind, culture);
  r.setPixelRatio(1);
  r.setSize(px, px, false);
  const strip = document.createElement('canvas');
  strip.width = px * FRAMES;
  strip.height = px;
  const ctx = strip.getContext('2d')!;
  for (let i = 0; i < FRAMES; i++) {
    pivot.rotation.y = (i / FRAMES) * Math.PI * 2;
    r.render(scene, cam);
    ctx.drawImage(r.domElement, i * px, 0);
  }
  dispose();
  return strip;
}

function pump() {
  if (pumping) return;
  pumping = true;
  const step = () => {
    const t0 = performance.now();
    while (queue.length && performance.now() - t0 < 12) { // a few per frame, so scrolling stays smooth
      const job = queue.shift()!;
      const strip = renderStrip(job.id, job.kind, job.px, job.culture);
      if (strip) cache.set(job.key, strip);
      for (const cb of waiting.get(job.key) ?? []) cb(strip);
      waiting.delete(job.key);
    }
    if (queue.length) requestAnimationFrame(step);
    else pumping = false;
  };
  requestAnimationFrame(step);
}

/** The 360° strip for this person at this pixel size: right away if cached, else when it's been rendered. */
export function stripFor(id: string, kind: Kind, px: number, cb: (strip: HTMLCanvasElement | null) => void, culture?: Culture): void {
  const key = `${kind}:${id}:${px}:${culture ? `${culture.country}/${culture.community}` : ''}`;
  const hit = cache.get(key);
  if (hit) return cb(hit);
  if (!waiting.has(key)) { waiting.set(key, []); queue.push({ key, id, kind, px, culture }); }
  waiting.get(key)!.push(cb);
  pump();
}

// One clock for every avatar on screen.
type Tick = (now: number) => void;
const ticks = new Set<Tick>();
let running = false;
export function onTick(fn: Tick): () => void {
  ticks.add(fn);
  if (!running) {
    running = true;
    const loop = (now: number) => {
      if (!ticks.size) { running = false; return; }
      for (const f of ticks) f(now);
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }
  return () => ticks.delete(fn);
}
