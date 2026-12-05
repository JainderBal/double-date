import { z } from 'zod';
import { DAYS, HOBBIES, PERSONALITY, TAGALONGS } from './tags.js';

export const FreeWindow = z.object({
  day: z.enum(DAYS),
  start: z.string(), // "09:00", 24-hour local time
  end: z.string(),
});

// One interview turn from Claude. The service, not Claude, decides the topic order.
export const InterviewTurn = z.object({
  reply: z.string(), // next question or one follow-up
  topicDone: z.boolean(), // true moves personality -> routine -> hobbies
});

// What Claude hands back after the chat.
export const MomProfile = z.object({
  personality: z.array(z.enum(PERSONALITY)),
  hobbies: z.array(z.enum(HOBBIES)),
  tagalongs: z.array(z.enum(TAGALONGS)), // places she already goes
  freeWindows: z.array(FreeWindow),
  summary: z.string(), // two warm sentences for her card
});

export const MatchReason = z.object({
  reason: z.string(),
});

export type FreeWindowT = z.infer<typeof FreeWindow>;
export type InterviewTurnT = z.infer<typeof InterviewTurn>;
export type MomProfileT = z.infer<typeof MomProfile>;

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

/** Reads free windows from a JSON column, dropping anything malformed. */
export function parseWindows(json: unknown): FreeWindowT[] {
  const parsed = z.array(FreeWindow).safeParse(json);
  if (!parsed.success) return [];
  return parsed.data.filter((w) => TIME.test(w.start) && TIME.test(w.end) && w.start < w.end);
}

export function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}
