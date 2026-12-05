import type { Breakdown } from '@dd/shared';
import { cultureScore } from './culture';
import { distanceScore } from './distance';
import { interestsScore } from './interests';
import { languageScore } from './language';
import { routineScore } from './routine';
import type { ScoreInput } from './types';

export { sharedTags } from './interests';
export { withinReach } from './distance';
export type { ScoreInput } from './types';

/** Language and culture are 60% of every score. */
export const WEIGHTS: Breakdown = { language: 35, culture: 25, interests: 20, routine: 15, distance: 5 };

export function scorePair(a: ScoreInput, b: ScoreInput): { score: number; breakdown: Breakdown } {
  const breakdown: Breakdown = {
    language: languageScore(a, b),
    culture: cultureScore(a, b),
    interests: interestsScore(a, b),
    routine: routineScore(a, b),
    distance: distanceScore(a, b),
  };
  const total = (Object.keys(WEIGHTS) as (keyof Breakdown)[])
    .reduce((sum, k) => sum + WEIGHTS[k] * breakdown[k], 0);
  return { score: Math.round(total), breakdown };
}
