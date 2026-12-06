import { z } from 'zod';
import { DAYS, HOBBIES, PERSONALITY, TAGALONGS } from './tags.js';

export const FreeWindow = z.object({
  day: z.enum(DAYS),
  start: z.string(), // "09:00", 24-hour local time
  end: z.string(),
});

// One interview turn from the AI. The service, not the AI, decides the topic order.
export const InterviewTurn = z.object({
  reply: z.string(), // next question or one follow-up
  topicDone: z.boolean(), // true moves personality -> routine -> hobbies
});

// What the AI hands back after the chat.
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

/** The AI's plan for a free-text ask: the best picks so far, and a question for the network if it doesn't know enough. */
export const AskPlan = z.object({
  picks: z.array(z.object({ momId: z.string(), line: z.string(), known: z.boolean() })),
  followUp: z
    .object({ topic: z.string(), question: z.string(), askMomIds: z.array(z.string()) })
    .nullable(),
});

/** The AI answering one kid's question about another kid's mom, from what's known about her. */
export const AboutHerAnswer = z.object({
  answer: z.string(),
  known: z.boolean(),
  /** When the facts don't say: a yes/no question about "your mom" for her kid. */
  followUp: z.object({ topic: z.string(), question: z.string() }).nullable(),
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
