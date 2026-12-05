import type { ScoreInput } from './types';

export function tagsOf(m: ScoreInput): Set<string> {
  return new Set([...m.hobbies, ...m.tagalongs]);
}

export function sharedTags(a: ScoreInput, b: ScoreInput): string[] {
  const tb = tagsOf(b);
  return [...tagsOf(a)].filter((t) => tb.has(t));
}

/** Shared hobby and tag-along tags divided by the smaller set. */
export function interestsScore(a: ScoreInput, b: ScoreInput): number {
  const smaller = Math.min(tagsOf(a).size, tagsOf(b).size);
  return smaller === 0 ? 0 : sharedTags(a, b).length / smaller;
}
