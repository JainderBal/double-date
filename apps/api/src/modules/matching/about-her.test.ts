import { describe, expect, it } from 'vitest';
import type { MomWithProfile } from './candidate.repository';
import { keywordAnswer } from './about-her.service';
import { refinements } from './facts';

const mom = (over: Partial<MomWithProfile> & { hobbies?: string[]; yes?: string[] } = {}) => ({
  id: over.id ?? 'm1', firstName: over.firstName ?? 'Harpreet', firstLanguage: over.firstLanguage ?? 'punjabi', otherLanguages: ['english'],
  country: 'IN', community: '', kid: { id: 'k1', name: 'Simran Kaur' },
  profile: { summary: 'Warm and chatty.', hobbies: over.hobbies ?? ['gardening'], tagalongs: ['costco'], freeWindows: [{ day: 'sat', start: '09:00', end: '11:00' }] },
  questionsAbout: (over.yes ?? []).map((t) => ({ answer: 'yes', detail: '', ask: { topic: t } })),
}) as unknown as MomWithProfile;

describe('keywordAnswer', () => {
  it('answers from her interests and what her kid told us', () => {
    expect(keywordAnswer(mom(), 'Simran', 'Does she like gardening?').known).toBe(true);
    expect(keywordAnswer(mom({ yes: ['salsa dancing'] }), 'Simran', 'Is she into salsa?').known).toBe(true);
  });
  it('answers when she is free with her times, not a yes', () => {
    expect(keywordAnswer(mom(), 'Simran', 'When is she free?').answer).toBe("She's usually free Saturday mornings.");
  });
  it('answers what she does for fun from her interests', () => {
    expect(keywordAnswer(mom(), 'Simran', 'What does she do for fun?').known).toBe(true);
  });
  it('only says yes to a yes-or-no question, and keeps capitals', () => {
    expect(keywordAnswer(mom(), 'Simran', 'Does she speak Punjabi?').answer).toBe('Yes! From what I know: speaks Punjabi.');
    expect(keywordAnswer(mom(), 'Simran', 'What languages, Punjabi?').answer).not.toMatch(/^Yes/);
  });
  it('offers to ask her kid when it does not know', () => {
    expect(keywordAnswer(mom({ hobbies: ['card_games'] }), 'Simran', 'Does she play badminton?').known).toBe(false);
    const a = keywordAnswer(mom(), 'Simran', 'Does Harpreet like board games?');
    expect(a.known).toBe(false);
    expect(a.askKid).toMatchObject({ kidName: 'Simran', question: 'Does your mom like board games?' });
  });
});

describe('refinements', () => {
  it('suggests what some moms have, minus what was already asked', () => {
    const pool = [mom({ id: 'a' }), mom({ id: 'b', hobbies: ['walking'], firstLanguage: 'hindi' }), mom({ id: 'c', hobbies: ['walking'] })];
    const r = refinements(['Someone to walk with'], pool);
    expect(r).not.toContain('Someone to walk with');
    expect(r).toContain('Speaks Punjabi');
    expect(r).not.toContain('From India'); // every mom is, so it wouldn't narrow anything
  });
});
