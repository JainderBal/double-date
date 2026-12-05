import { regionOf } from '@dd/shared';
import { norm, type ScoreInput } from './types';

/** 1.0 same country and community; 0.8 same country; 0.5 same world region; else 0.1. */
export function cultureScore(a: ScoreInput, b: ScoreInput): number {
  if (a.country.toUpperCase() === b.country.toUpperCase()) {
    const ca = norm(a.community);
    return ca && ca === norm(b.community) ? 1 : 0.8;
  }
  const ra = regionOf(a.country);
  return ra && ra === regionOf(b.country) ? 0.5 : 0.1;
}
