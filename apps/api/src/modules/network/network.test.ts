import { describe, expect, it } from 'vitest';
import { aboutHer } from './network.service';

describe('aboutHer', () => {
  it('puts her name where the question says "your mom"', () => {
    expect(aboutHer('Does your mom enjoy salsa dancing?', 'Young-hee')).toBe('Does Young-hee enjoy salsa dancing?');
    expect(aboutHer('Would Your Mother like a walk?', 'Lan')).toBe('Would Lan like a walk?');
  });

  it('prefixes her name when the question never says "your mom"', () => {
    expect(aboutHer('Is she into knitting?', 'Rosa')).toBe('About Rosa: Is she into knitting?');
  });
});

describe('questionOf', () => {
  it('turns a prompt into a yes/no question about your mom', async () => {
    const { questionOf } = await import('../matching/matching.service');
    expect(questionOf('someone who loves salsa dancing')).toEqual({ topic: 'salsa dancing', question: 'Is your mom into salsa dancing?' });
    expect(questionOf('a mom who plays cards on Sundays').question).toBe('Does your mom play cards on Sundays?');
    expect(questionOf('someone who watches Korean dramas').question).toBe('Does your mom watch Korean dramas?');
    expect(questionOf('a friend for crossword puzzles')).toEqual({ topic: 'crossword puzzles', question: 'Is your mom into crossword puzzles?' });
  });
});
