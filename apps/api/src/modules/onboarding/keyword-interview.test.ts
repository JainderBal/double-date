import { describe, expect, it } from 'vitest';
import { keywordProfile, scriptedTurn, THANKS } from './keyword-interview';

const row = (role: string, topic: string, content: string) => ({ role, topic, content });

describe('scriptedTurn', () => {
  it('asks one follow-up after a short answer, then moves on', () => {
    expect(scriptedTurn('personality', [row('user', 'personality', 'warm and funny')]).topicDone).toBe(false);
    const two = [row('user', 'personality', 'warm'), row('user', 'personality', 'feeds everyone')];
    expect(scriptedTurn('personality', two)).toMatchObject({ topicDone: true });
    expect(scriptedTurn('personality', two).reply).toMatch(/normal week/);
  });
  it('moves on at once after a long answer, and thanks them at the end', () => {
    const long = 'She walks every morning, goes to the gurdwara on Sundays and Costco on Saturdays with my dad usually';
    expect(scriptedTurn('routine', [row('user', 'routine', long)]).topicDone).toBe(true);
    expect(scriptedTurn('hobbies', [row('user', 'hobbies', 'cooking'), row('user', 'hobbies', 'cards')]).reply).toBe(THANKS);
  });
});

describe('keywordProfile', () => {
  it("reads tags, places and free times from the kid's words only", () => {
    const rows = [
      row('assistant', 'routine', 'Does she go to Costco or a park?'),
      row('user', 'personality', "She's warm and funny, always feeding everyone"),
      row('user', 'routine', 'Gurdwara on Sundays, free Saturday mornings'),
      row('user', 'hobbies', 'Loves cooking and Bollywood'),
    ];
    const p = keywordProfile('Asha', rows);
    expect(p.personality).toEqual(['warm', 'funny', 'caring']);
    expect(p.hobbies).toEqual(['cooking', 'bollywood']);
    expect(p.tagalongs).toEqual(['temple_church_gurdwara']);
    expect(p.freeWindows).toEqual(expect.arrayContaining([{ day: 'sat', start: '09:00', end: '12:00' }]));
    expect(p.summary).toBe('Asha is warm, funny and caring and loves cooking and Bollywood. You\'ll often find her at the temple, church or gurdwara.');
  });
});
