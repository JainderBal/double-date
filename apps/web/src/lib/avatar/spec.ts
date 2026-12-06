// Voxel avatars: every mom and kid gets a little 3D head built from their id, dressed for where their family is from.
// The same id always gives the same face; different ids give different faces (check-avatars.ts checks the seeded
// people). The family's country picks the range skin tone and natural hair colours are drawn from, with lots of
// variety inside each range. Clothing touches (a chunni, a hijab, a gele) come only from the community the family
// named, never guessed from a country, and even then not everyone wears one.

import { regionOf } from '@dd/shared';

export type Kind = 'mom' | 'kid';
export interface Culture { country: string; community: string }

export interface AvatarSpec {
  kind: Kind;
  skin: string;
  hair: string;
  hairAlt: string; // second hair colour, for salt-and-pepper and highlights
  style: 'crop' | 'bob' | 'long' | 'bun' | 'perm' | 'ponytail' | 'fringe' | 'buzz' | 'spiky' | 'waves';
  eyes: 'open' | 'happy';
  glasses: 'none' | 'round' | 'gold';
  earrings: 'none' | 'gold' | 'pearl';
  blush: boolean;
  outfit: string;
  trim: string; // collar / inner shirt
  layer: 'cardigan' | 'tee' | 'hoodie';
  wrap: 'none' | 'chunni' | 'hijab' | 'gele';
  wrapColor: string;
  wrapTrim: string;
  dupatta: boolean; // a scarf across one shoulder
  print: boolean; // a little pattern on the top
}

const SKIN = ['#f6d9c4', '#efc6a8', '#e3b18e', '#d59f7a', '#c48a63', '#ad744f', '#91603f', '#734a32'];
// Overlapping ranges per region, wide on purpose: people from one country don't all look alike.
const SKIN_BY_REGION: Record<string, string[]> = {
  south_asia: ['#e6b893', '#d9a47c', '#c99068', '#b47a54', '#9c6744', '#80533a'],
  east_asia: ['#f7dfca', '#f1d3b8', '#ebc8a8', '#e2bb96', '#d6ab84'],
  southeast_asia: ['#ecc8a4', '#e0b590', '#d2a37c', '#c39068', '#ae7c56'],
  latin_america: ['#f2d3b6', '#e6bb97', '#d8a57e', '#c89068', '#b07a52', '#93623f'],
  caribbean: ['#d6a27a', '#c08a62', '#a6714c', '#8a5a3a', '#6e452c'],
  west_africa: ['#9a6646', '#845436', '#6e452c', '#5a3824', '#4a2e1e'],
  east_africa: ['#a8714e', '#93603f', '#7d5034', '#68422b', '#553624'],
  mena: ['#f2d2b6', '#e8c09f', '#dcae8a', '#cd9b76', '#ba8763'],
  eastern_europe: ['#fae4d4', '#f5d7c3', '#efcbb2', '#e6bda0'],
};
const DARK: [string, string][] = [['#1c1817', '#2c2624'], ['#241f1d', '#3a312c'], ['#2e2321', '#45352f'], ['#3d2a22', '#55392c']];
const BROWN: [string, string][] = [['#5c3d2b', '#7d5640'], ['#4a3022', '#6a4632'], ['#6e4a30', '#8f6a4a']];
const LIGHT: [string, string][] = [['#8a6a48', '#a8875f'], ['#b08d5c', '#cdb07e'], ['#7a3f2a', '#9a5a3e']];
const GRAY: [string, string][] = [['#5e5a5a', '#a19d9b'], ['#a9a6aa', '#d4d2d6'], ['#2e2624', '#7d7876']];
const DYED: [string, string][] = [['#5a2a24', '#7a3a30'], ['#4a1e2c', '#6b2b3f']]; // henna and burgundy, common with moms everywhere
const HAIR_BY_REGION: Record<string, [string, string][]> = {
  eastern_europe: [...BROWN, ...LIGHT], mena: [...DARK, ...BROWN], latin_america: [...DARK, ...BROWN],
};
const OUTFIT = ['#997791', '#D39ABE', '#E4B2C8', '#AE87AA', '#6f8fbf', '#6aa38f', '#e2b15b', '#c96b5a', '#3d3a4f', '#8fa7c9', '#b85c7a'];
const VIVID = ['#c2185b', '#e07a1f', '#0f8b8d', '#2e7d32', '#283593', '#8e24aa', '#d4a017', '#b71c1c']; // jewel tones
const TRIM = ['#ffffff', '#F7E5EF', '#f3ead9', '#2f2a33'];
const GOLDS = ['#d9a93a', '#e8c25a', '#f3ead9'];
const MOM_STYLES: AvatarSpec['style'][] = ['crop', 'bob', 'long', 'bun', 'perm', 'fringe', 'waves'];
const KID_STYLES: AvatarSpec['style'][] = ['crop', 'long', 'ponytail', 'fringe', 'buzz', 'spiky', 'bob', 'waves'];

/** cyrb53: a small, good string hash. */
export function hash(s: string, seed = 0): number {
  let h1 = 0xdeadbeef ^ seed, h2 = 0x41c6ce57 ^ seed;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 2654435761);
    h2 = Math.imul(h2 ^ c, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return 4294967296 * (2097151 & h2) + (h1 >>> 0);
}

/** mulberry32: a seeded random generator, so traits come out the same every time. */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const pick = <T,>(r: () => number, xs: readonly T[]): T => xs[Math.floor(r() * xs.length)];

export function avatarSpec(id: string, kind: Kind, culture?: Culture): AvatarSpec {
  const r = rng(hash(`${kind}:${id}`));
  const region = culture ? regionOf(culture.country) : undefined;
  const community = (culture?.community ?? '').toLowerCase();
  const mom = kind === 'mom';

  const natural = (region && HAIR_BY_REGION[region]) ?? DARK.concat(region ? [] : BROWN);
  const hairs = mom ? [...natural, ...GRAY, ...DYED] : [...natural, ...(region ? [] : [['#1f1b1a', '#D39ABE'] as [string, string]])];
  const [hair, hairAlt] = pick(r, hairs);
  const skin = pick(r, (region && SKIN_BY_REGION[region]) || SKIN);
  const bright = region === 'south_asia' || region === 'west_africa';
  const outfit = pick(r, bright && r() < 0.7 ? VIVID : OUTFIT);
  let style = pick(r, mom ? MOM_STYLES : KID_STYLES);
  if ((region === 'west_africa' || region === 'east_africa' || region === 'caribbean') && r() < 0.5) style = pick(r, ['perm', 'bun', 'buzz'] as const);

  // Head coverings only when the family named the community, and only some of the time.
  let wrap: AvatarSpec['wrap'] = 'none';
  const w = r();
  if (mom) {
    if (/sikh|punjab/.test(community) && w < 0.85) wrap = 'chunni';
    else if (/muslim|islam/.test(community) && w < 0.75) wrap = 'hijab';
    else if (region === 'west_africa' && w < 0.6) wrap = 'gele';
  }
  const wrapColor = pick(r, VIVID);
  const wrapTrim = pick(r, GOLDS);
  if (wrap !== 'none') style = 'crop'; // tucked under

  return {
    kind,
    skin,
    hair, hairAlt,
    style,
    eyes: r() < 0.55 ? 'open' : 'happy',
    glasses: mom ? pick(r, ['none', 'none', 'round', 'gold'] as const) : pick(r, ['none', 'none', 'none', 'round'] as const),
    earrings: wrap === 'hijab' ? 'none' : mom ? pick(r, ['none', 'gold', 'pearl'] as const) : pick(r, ['none', 'none', 'gold'] as const),
    blush: r() < 0.5,
    outfit,
    trim: pick(r, TRIM),
    layer: mom ? pick(r, ['cardigan', 'cardigan', 'tee'] as const) : pick(r, ['tee', 'hoodie', 'hoodie'] as const),
    wrap, wrapColor, wrapTrim,
    dupatta: mom && region === 'south_asia' && wrap === 'none' && r() < 0.5,
    print: bright && r() < 0.5,
  };
}

/** A short text key for a spec, to check that no two people share a face. */
export const specKey = (s: AvatarSpec) =>
  [s.skin, s.hair, s.style, s.eyes, s.glasses, s.earrings, s.blush, s.outfit, s.trim, s.layer, s.wrap, s.wrapColor, s.dupatta, s.print].join('|');
