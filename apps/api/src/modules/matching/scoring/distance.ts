import type { ScoreInput } from './types';

export const ZERO_AT_KM = 25;
export const MAX_KM = 40;

export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(lat2 - lat1);
  const dLng = rad(lng2 - lng1);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

/** Kilometres apart, or null when a ZIP had no centroid. */
export function kmApart(a: ScoreInput, b: ScoreInput): number | null {
  if (a.lat == null || a.lng == null || b.lat == null || b.lng == null) return null;
  return haversineKm(a.lat, a.lng, b.lat, b.lng);
}

/** 1 minus km divided by 25, never below 0. Unknown distance scores a neutral 0.5. */
export function distanceScore(a: ScoreInput, b: ScoreInput): number {
  const km = kmApart(a, b);
  return km == null ? 0.5 : Math.max(0, 1 - km / ZERO_AT_KM);
}

/** Hard filter: more than 40 km apart never shows up. Unknown distance passes. */
export function withinReach(a: ScoreInput, b: ScoreInput): boolean {
  const km = kmApart(a, b);
  return km == null || km <= MAX_KM;
}
