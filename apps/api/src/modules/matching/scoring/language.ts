import { norm, type ScoreInput } from './types';

/** 1.0 same first language; 0.7 share another home language; 0.3 English only, both comfortable; else 0. */
export function languageScore(a: ScoreInput, b: ScoreInput): number {
  if (norm(a.firstLanguage) === norm(b.firstLanguage)) return 1;
  const langs = (m: ScoreInput) => new Set([m.firstLanguage, ...m.otherLanguages].map(norm));
  const la = langs(a);
  const shared = [...langs(b)].filter((l) => la.has(l) && l !== 'english');
  if (shared.length > 0) return 0.7;
  const comfortable = (m: ScoreInput) => m.englishLevel !== 'none';
  return comfortable(a) && comfortable(b) ? 0.3 : 0;
}
