import { hash, rng, type AvatarSpec } from './spec';

// Builds a head-and-shoulders bust out of 1×1×1 voxels. x runs left→right, y up, z toward the viewer.
// The head is 8 wide (x −4..3), 9 tall (y 4..12) and 8 deep (z −4..3); the face is the z = 3 side.

export type Voxel = [x: number, y: number, z: number, color: string];

const EYE = '#2a2226', WHITE = '#ffffff', LIPS = '#b4525c', BLUSH = '#ee9aa6', GOLD = '#d9a93a', PEARL = '#f4efe6', FRAME = '#2a2226';

function shade(hex: string, k: number): string {
  const n = parseInt(hex.slice(1), 16);
  const c = (v: number) => Math.max(0, Math.min(255, Math.round(v * k))).toString(16).padStart(2, '0');
  return `#${c(n >> 16)}${c((n >> 8) & 255)}${c(n & 255)}`;
}

export function buildVoxels(s: AvatarSpec, id: string): Voxel[] {
  const grid = new Map<string, string>();
  const set = (x: number, y: number, z: number, c: string) => grid.set(`${x},${y},${z}`, c);
  const has = (x: number, y: number, z: number) => grid.has(`${x},${y},${z}`);
  const r = rng(hash(`voxels:${id}`));
  const hairAt = () => (r() < 0.22 ? s.hairAlt : s.hair);

  // shoulders and chest
  for (let x = -6; x <= 5; x++) for (let y = 0; y <= 1; y++) for (let z = -3; z <= 2; z++) set(x, y, z, s.outfit);
  for (let x = -5; x <= 4; x++) for (let z = -3; z <= 2; z++) set(x, 2, z, s.outfit);
  // neck
  for (let x = -2; x <= 1; x++) for (let y = 2; y <= 3; y++) for (let z = -2; z <= 1; z++) set(x, y, z, shade(s.skin, 0.92));
  if (s.layer === 'cardigan') { // an open cardigan over a light top
    for (let x = -1; x <= 0; x++) for (let y = 0; y <= 2; y++) set(x, y, 2, s.trim);
    set(-2, 2, 2, shade(s.outfit, 1.12)); set(1, 2, 2, shade(s.outfit, 1.12));
  } else if (s.layer === 'hoodie') { // hood bunched behind the neck, strings in front
    for (let x = -4; x <= 3; x++) for (let y = 2; y <= 3; y++) set(x, y, -3, shade(s.outfit, 0.9));
    set(-1, 1, 3, s.trim); set(0, 1, 3, s.trim);
  } else { // tee with a collar
    for (let x = -2; x <= 1; x++) set(x, 2, 2, s.trim);
  }

  // head
  for (let x = -4; x <= 3; x++) for (let y = 4; y <= 12; y++) for (let z = -4; z <= 3; z++) set(x, y, z, s.skin);
  // jaw: round the bottom corners
  for (const x of [-4, 3]) for (const z of [-4, 3]) set(x, 4, z, ''), grid.delete(`${x},4,${z}`);
  // ears
  for (const x of [-5, 4]) for (let y = 7; y <= 8; y++) for (let z = -1; z <= 0; z++) set(x, y, z, shade(s.skin, 0.95));

  // face
  if (s.eyes === 'open') {
    set(-3, 8, 3, WHITE); set(-2, 8, 3, EYE); set(1, 8, 3, EYE); set(2, 8, 3, WHITE);
  } else { // smiling eyes: a little arch
    set(-3, 8, 3, EYE); set(-2, 9, 3, EYE); set(1, 9, 3, EYE); set(2, 8, 3, EYE);
  }
  const brow = shade(s.hair, 0.85);
  set(-3, 10, 3, brow); set(-2, 10, 3, brow); set(1, 10, 3, brow); set(2, 10, 3, brow);
  set(-1, 7, 4, shade(s.skin, 0.9)); set(0, 7, 4, shade(s.skin, 0.9)); // nose
  set(-1, 5, 3, LIPS); set(0, 5, 3, LIPS); set(-2, 6, 3, LIPS); set(1, 6, 3, LIPS); // smile
  if (s.blush) { set(-3, 6, 3, BLUSH); set(2, 6, 3, BLUSH); }

  // hair: a cap over the head, then volume by style
  const top = s.style === 'buzz' ? 12 : 13;
  for (let x = -4; x <= 3; x++) for (let z = -4; z <= 3; z++) { set(x, 12, z, hairAt()); if (top === 13) set(x, 13, z, hairAt()); }
  for (let x = -4; x <= 3; x++) set(x, 12, 3, hairAt()); // hairline
  const sides = (yLow: number, zFrom = -4, zTo = 2) => {
    for (let y = yLow; y <= 12; y++) for (let z = zFrom; z <= zTo; z++) { set(-5, y, z, hairAt()); set(4, y, z, hairAt()); }
  };
  const back = (yLow: number) => { for (let x = -4; x <= 3; x++) for (let y = yLow; y <= 12; y++) set(x, y, -5, hairAt()); };
  switch (s.style) {
    case 'buzz': for (let x = -4; x <= 3; x++) for (let y = 10; y <= 12; y++) set(x, y, -4, hairAt()); break;
    case 'crop': sides(9, -4, 1); back(7); break;
    case 'fringe':
      sides(8, -4, 1); back(6);
      for (let x = -4; x <= 1; x++) set(x, 11, 4, hairAt());
      for (let x = -4; x <= -1; x++) set(x, 10, 4, hairAt());
      break;
    case 'bob': sides(5); back(5); for (let x = -4; x <= 3; x++) set(x, 11, 4, hairAt()); break;
    case 'waves': sides(4); back(3); for (let y = 4; y <= 10; y += 2) { set(-6, y, -1, hairAt()); set(5, y, -1, hairAt()); } break;
    case 'long':
      sides(1, -4, 1); back(1);
      for (let x = -4; x <= 3; x++) for (let y = 1; y <= 4; y++) set(x, y, -4, hairAt());
      break;
    case 'bun':
      sides(9, -4, 1); back(7);
      for (let x = -2; x <= 1; x++) for (let y = 11; y <= 14; y++) for (let z = -7; z <= -5; z++) set(x, y, z, hairAt());
      break;
    case 'ponytail':
      sides(9, -4, 1); back(7);
      for (let x = -1; x <= 0; x++) for (let y = 3; y <= 11; y++) for (let z = -7; z <= -6; z++) set(x, y, z, hairAt());
      break;
    case 'spiky':
      sides(9, -4, 1); back(8);
      for (let x = -4; x <= 3; x++) for (let z = -4; z <= 3; z++) if (r() < 0.45) set(x, 14, z, hairAt());
      break;
    case 'perm': { // tight curls: a bumpy shell all round
      sides(6); back(5);
      for (let x = -4; x <= 3; x++) for (let z = -4; z <= 3; z++) set(x, 14, z, hairAt());
      for (let y = 6; y <= 13; y++) for (let z = -5; z <= 2; z++) {
        if (r() < 0.5) set(-6, y, z, hairAt());
        if (r() < 0.5) set(5, y, z, hairAt());
      }
      for (let x = -5; x <= 4; x++) for (let y = 6; y <= 13; y++) if (r() < 0.5) set(x, y, -6, hairAt());
      for (let x = -4; x <= 3; x++) set(x, 12, 4, hairAt());
      break;
    }
  }

  // head coverings, drawn over the hair
  const wc = s.wrapColor, wt = s.wrapTrim;
  const fold = (x: number, y: number, z: number) => ((x + y + z) % 4 === 0 ? shade(wc, 0.88) : wc); // soft folds
  if (s.wrap === 'chunni') { // draped loosely over the head, hairline showing, falling over the shoulders
    for (let x = -5; x <= 4; x++) for (let z = -5; z <= 1; z++) set(x, 14, z, fold(x, 14, z));
    for (let x = -5; x <= 4; x++) set(x, 14, 2, wt); // border along the front edge
    for (const x of [-6, 5]) for (let y = 3; y <= 13; y++) for (let z = -5; z <= 1; z++) set(x, y, z, z === 1 ? wt : fold(x, y, z));
    for (let x = -5; x <= 4; x++) for (let y = 3; y <= 13; y++) set(x, y, -6, fold(x, y, -6));
    for (let x = -7; x <= -4; x++) for (let y = 0; y <= 2; y++) set(x, y, 3, x === -4 ? wt : fold(x, y, 3)); // the end over one shoulder
  } else if (s.wrap === 'hijab') { // wraps the hair, ears and neck, framing the face
    for (let x = -5; x <= 4; x++) for (let z = -5; z <= 3; z++) set(x, 14, z, fold(x, 14, z));
    for (let x = -4; x <= 3; x++) { set(x, 13, 4, fold(x, 13, 4)); set(x, 12, 4, wt); }
    for (const x of [-5, 4]) for (let y = 3; y <= 13; y++) for (let z = -5; z <= 3; z++) set(x, y, z, fold(x, y, z));
    for (let x = -5; x <= 4; x++) for (let y = 3; y <= 13; y++) set(x, y, -5, fold(x, y, -5));
    for (let x = -5; x <= 4; x++) for (let z = -5; z <= 3; z++) { set(x, 3, z, fold(x, 3, z)); set(x, 2, z, fold(x, 2, z)); }
  } else if (s.wrap === 'gele') { // a tall, sculpted head wrap: a snug band, then pleats fanning up and out
    for (let x = -5; x <= 4; x++) for (let z = -5; z <= 2; z++) set(x, 13, z, wc);
    for (let x = -4; x <= 3; x++) { set(x, 13, 3, wt); set(x, 12, 4, wc); }
    for (let x = -5; x <= 4; x++) for (let z = -6; z <= 2; z++) set(x, 14, z, fold(x, 14, z));
    for (let x = -6; x <= 5; x++) for (let z = -6; z <= 1; z++) set(x, 15, z, x % 2 ? wc : wt);
    for (let x = -6; x <= 6; x++) if (x % 2 === 0) for (let z = -5; z <= 0; z++) { set(x, 16, z, wc); if (Math.abs(x) <= 4) set(x, 17, z - 1, fold(x, 17, z)); }
  }
  if (s.dupatta) { // a scarf across the chest and over the left shoulder
    for (let x = -6; x <= 5; x++) {
      const y = Math.max(0, Math.min(2, Math.floor((5 - x) / 4)));
      set(x, y, 3, wc); if (y + 1 <= 2) set(x, y + 1, 3, x % 3 === 0 ? wt : wc);
    }
    for (let z = -3; z <= 3; z++) set(-6, 2, z, wc);
  }
  if (s.print) { // a little pattern on the top
    for (let x = -6; x <= 5; x++) for (let y = 0; y <= 1; y++) for (const z of [-3, 2]) if ((x + 2 * y) % 3 === 0 && grid.get(`${x},${y},${z}`) === s.outfit) set(x, y, z, s.trim === '#2f2a33' ? GOLD : s.trim);
  }

  // glasses: frames in front of the eyes, arms back to the ears
  if (s.glasses !== 'none') {
    const f = s.glasses === 'gold' ? GOLD : FRAME;
    for (const [x0, x1] of [[-4, -1], [0, 3]]) {
      for (let x = x0; x <= x1; x++) { set(x, 9, 4, f); if (x !== -1 && x !== 0) set(x, 7, 4, f); } // the nose sits between
      set(x0, 8, 4, f); set(x1, 8, 4, f);
    }
    for (let z = -1; z <= 3; z++) { if (!has(-5, 9, z)) set(-5, 9, z, f); if (!has(4, 9, z)) set(4, 9, z, f); }
  }
  if (s.earrings !== 'none' && s.wrap !== 'hijab') { const c = s.earrings === 'gold' ? GOLD : PEARL; set(-5, 6, 0, c); set(4, 6, 0, c); }

  return [...grid].filter(([, c]) => c).map(([k, c]) => { const [x, y, z] = k.split(',').map(Number); return [x, y, z, c]; });
}
