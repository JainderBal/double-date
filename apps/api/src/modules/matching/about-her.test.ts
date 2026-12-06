import { describe, expect, it } from 'vitest';
import type { MomWithProfile } from './candidate.repository';
import { keywordAnswer } from './about-her.service';
import { refinements } from './facts';

const mom = (over: Partial<MomWithProfile> & { hobbies?: string[]; yes?: string[] } = {}) => ({
  id: over.id ?? 'm1', firstName: over.firstName ?? 'Young-hee', firstLanguage: over.firstLanguage ?? 'korean', otherLanguages: ['english'],
  country: 'KR', community: '', kid: { id: 'k1', name: 'Minji Kim' },
  profile: { summary: 'Warm and chatty.', hobbies: over.hobbies ?? ['gardening'], tagalongs: ['costco'], freeWindows: [{ day: 'sat', start: '09:00', end: '11:00' }] },
  questionsAbout: (over.yes ?? []).map((t) => ({ answer: 'yes', detail: '', ask: { topic: t } })),
}) as unknown as MomWithProfile;

describe('keywordAnswer', () => {
  it('answers from her interests and what her kid told us', () => {
    expect(keywordAnswer(mom(), 'Minji', 'Does she like gardening?').known).toBe(true);
    expect(keywordAnswer(mom({ yes: ['salsa dancing'] }), 'Minji', 'Is she into salsa?').known).toBe(true);
  });
  it('answers when she is free with her times, not a yes', () => {
    expect(keywordAnswer(mom(), 'Minji', 'When is she free?').answer).toBe("She's usually free Saturday mornings.");
  });
  it('answers what she does for fun from her interests', () => {
    expect(keywordAnswer(mom(), 'Minji', 'What does she do for fun?').known).toBe(true);
  });
  it('only says yes to a yes-or-no question, and keeps capitals', () => {
    expect(keywordAnswer(mom(), 'Minji', 'Does she speak Korean?').answer).toBe('Yes! From what I know: speaks Korean.');
    expect(keywordAnswer(mom(), 'Minji', 'What languages, Korean?').answer).not.toMatch(/^Yes/);
  });
  it('offers to ask her kid when it does not know', () => {
    expect(keywordAnswer(mom({ hobbies: ['card_games'] }), 'Minji', 'Does she play badminton?').known).toBe(false);
    const a = keywordAnswer(mom(), 'Minji', 'Does Young-hee like board games?');
    expect(a.known).toBe(false);
    expect(a.askKid).toMatchObject({ kidName: 'Minji', question: 'Does your mom like board games?' });
  });
});

describe('refinements', () => {
  it('suggests what some moms have, minus what was already asked', () => {
    const pool = [mom({ id: 'a' }), mom({ id: 'b', hobbies: ['walking'], firstLanguage: 'japanese' }), mom({ id: 'c', hobbies: ['walking'] })];
    const r = refinements(['Someone to walk with'], pool);
    expect(r).not.toContain('Someone to walk with');
    expect(r).toContain('Speaks Korean');
    expect(r).not.toContain('From South Korea'); // every mom is, so it wouldn't narrow anything
  });
});
