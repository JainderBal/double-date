import { describe, expect, it } from 'vitest';
import { cultureScore } from './culture';
import { languageScore } from './language';
import { haversineKm, withinReach } from './distance';
import { scorePair, type ScoreInput } from './index';

// The worked example from the design page (sample moms).
const miKyung: ScoreInput = {
  firstLanguage: 'korean', otherLanguages: ['japanese'], englishLevel: 'none',
  country: 'KR', community: 'Busan', lat: 37.74, lng: -121.43,
  hobbies: ['cooking', 'k_dramas', 'walking'], tagalongs: ['costco', 'h_mart'],
  freeWindows: [{ day: 'sat', start: '09:00', end: '12:00' }, { day: 'wed', start: '10:00', end: '12:00' }],
};
const jungSook: ScoreInput = {
  firstLanguage: 'korean', otherLanguages: ['english'], englishLevel: 'some',
  country: 'KR', community: 'busan', lat: 37.794, lng: -121.43,
  hobbies: ['k_dramas', 'gardening'], tagalongs: ['costco', 'h_mart'],
  freeWindows: [{ day: 'sat', start: '10:00', end: '13:00' }, { day: 'thu', start: '09:00', end: '11:00' }],
};

describe('scorePair', () => {
  it('reproduces the worked example: 86', () => {
    const { score, breakdown } = scorePair(miKyung, jungSook);
    expect(breakdown.language).toBe(1);
    expect(breakdown.culture).toBe(1);
    expect(breakdown.interests).toBe(0.75);
    expect(breakdown.routine).toBe(0.5);
    expect(breakdown.distance).toBeCloseTo(0.76, 2);
    expect(score).toBe(86);
  });

  it('is symmetric', () => {
    expect(scorePair(jungSook, miKyung).score).toBe(scorePair(miKyung, jungSook).score);
  });
});

describe('languageScore', () => {
  const base = { ...miKyung };
  it('gives 0.7 for a shared second language', () => {
    expect(languageScore(base, { ...jungSook, firstLanguage: 'japanese', otherLanguages: ['korean'] })).toBe(0.7);
  });
  it('gives 0.3 when only English is shared and both are comfortable', () => {
    const a = { ...base, firstLanguage: 'korean', otherLanguages: [], englishLevel: 'some' };
    const b = { ...base, firstLanguage: 'tagalog', otherLanguages: ['english'], englishLevel: 'fluent' };
    expect(languageScore(a, b)).toBe(0.3);
    expect(languageScore({ ...a, englishLevel: 'none' }, b)).toBe(0);
  });
});

describe('cultureScore', () => {
  it('steps down from community to country to region', () => {
    expect(cultureScore(miKyung, { ...jungSook, community: 'Seoul' })).toBe(0.8);
    expect(cultureScore(miKyung, { ...jungSook, country: 'JP' })).toBe(0.5);
    expect(cultureScore(miKyung, { ...jungSook, country: 'MX' })).toBe(0.1);
  });
});

describe('distance', () => {
  it('measures about 6 km for the example', () => {
    expect(haversineKm(37.74, -121.43, 37.794, -121.43)).toBeCloseTo(6, 0);
  });
  it('filters out moms more than 40 km apart', () => {
    expect(withinReach(miKyung, { ...jungSook, lat: 38.2 })).toBe(false);
    expect(withinReach(miKyung, { ...jungSook, lat: null })).toBe(true);
  });
});
