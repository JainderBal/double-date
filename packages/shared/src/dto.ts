import { z } from 'zod';
import { ENGLISH_LEVELS, TAGALONGS, type InterviewTopic } from './tags.js';

// ---------- Request bodies (validated by the API's ZodPipe) ----------

const language = z.string().trim().min(2).max(40).transform((s) => s.toLowerCase());

export const CreateMomBody = z.object({
  firstName: z.string().trim().min(1).max(40),
  firstLanguage: language,
  otherLanguages: z.array(language).max(6).default([]),
  englishLevel: z.enum(ENGLISH_LEVELS),
  country: z.string().trim().length(2).transform((s) => s.toUpperCase()),
  community: z.string().trim().max(60).default(''),
  zip: z.string().trim().regex(/^\d{5}$/, 'five-digit ZIP'),
});

export const UpdateMeBody = z.object({ name: z.string().trim().min(1).max(60) });
export const AnswerBody = z.object({ text: z.string().trim().min(1).max(2000) });
export const SendRequestBody = z.object({
  toMomId: z.uuid(),
  note: z.string().trim().max(280).optional(),
});
const Criterion = z.string().trim().min(2).max(120);
/**
 * An ask to the matchmaker. Either one free-text prompt ("someone who loves Costco runs near Fremont") or a stack
 * of criteria the kid builds up and trims ("someone to walk with", "speaks Punjabi"), newest last.
 */
export const AskBody = z
  .object({ prompt: Criterion.optional(), criteria: z.array(Criterion).min(1).max(6).optional() })
  .refine((b) => b.prompt || b.criteria, { message: 'Say what she is looking for' })
  .transform((b) => ({ criteria: b.criteria ?? [b.prompt!] }));

/** A question about one mom, with the chat so far. */
export const AboutHerBody = z.object({
  question: z.string().trim().min(2).max(300),
  history: z.array(z.object({ role: z.enum(['user', 'assistant']), content: z.string().max(1200) })).max(20).default([]),
});
/** Ask her kid the question the agent couldn't answer. */
export const AskKidBody = z.object({
  topic: z.string().trim().min(2).max(60),
  question: z.string().trim().min(5).max(200),
});
export const ANSWERS = ['yes', 'no', 'unsure'] as const;
export const QuestionAnswerBody = z.object({
  answer: z.enum(ANSWERS),
  detail: z.string().trim().max(140).optional(),
});
export const SendMessageBody = z.object({
  conversationId: z.uuid(),
  body: z.string().trim().min(1).max(2000),
  clientId: z.string().max(64).optional(),
});
export const ProposeMeetupBody = z.object({
  conversationId: z.uuid(),
  activitySlug: z.enum(TAGALONGS),
  place: z.string().trim().min(1).max(120),
  startsAt: z.iso.datetime({ offset: true }),
  endsAt: z.iso.datetime({ offset: true }),
});
export const OutcomeBody = z.object({
  swappedNumbers: z.boolean(),
  wantAgain: z.boolean(),
});

export type CreateMomInput = z.input<typeof CreateMomBody>;
export type CreateMomData = z.output<typeof CreateMomBody>;
export type SendMessageInput = z.input<typeof SendMessageBody>;
export type ProposeMeetupInput = z.input<typeof ProposeMeetupBody>;
export type OutcomeInput = z.input<typeof OutcomeBody>;

// ---------- Response views ----------

export interface MomSummary {
  id: string;
  firstName: string;
  status: 'interviewing' | 'complete';
  topic: InterviewTopic;
}

export interface MeView {
  id: string;
  name: string;
  email: string | null;
  mom: MomSummary | null;
  /** The moms' area time zone (IANA). Free times and tag-alongs are wall-clock times there. */
  timeZone: string;
}

export interface InviteView {
  code: string;
  expiresAt: string;
}

/** Person id (kid or mom) → where the family is from, and a kid's photo. Drives the avatars. */
export type CultureMap = Record<string, { country: string; community: string; photo?: string | null }>;

export interface MutualView {
  id: string;
  name: string;
  momFirstName: string | null;
}

export interface InterviewMessageView {
  role: 'user' | 'assistant';
  content: string;
}

export interface InterviewView {
  momId: string;
  topic: InterviewTopic;
  done: boolean;
  messages: InterviewMessageView[];
}

export interface InterviewReply {
  momId: string;
  reply: string;
  topic: InterviewTopic;
  done: boolean;
}

export interface Breakdown {
  language: number;
  culture: number;
  interests: number;
  routine: number;
  distance: number;
}

export interface ExploreItem {
  momId: string;
  firstName: string;
  kidId: string;
  kidName: string;
  country: string;
  community: string;
  languages: string[];
  score: number;
  breakdown: Breakdown;
  sharedTags: string[];
  summary: string;
  reason: string | null;
  requested: boolean;
  /** Mutuals you share with her kid: the friends who connect you. Empty for a direct mutual with none in common. */
  via: { id: string; name: string }[];
}

export interface AskPick {
  momId: string;
  /** One line, in the AI's words, on why she fits what was asked. */
  line: string;
  /** True when what we know about her shows she fits; false when she's just the closest so far. */
  known: boolean;
}

/** Sent when the agent didn't know enough and asked other kids about their moms. */
export interface AskSent {
  topic: string;
  question: string;
  kids: { id: string; name: string }[];
}

export interface AskResult {
  picks: AskPick[];
  asked: AskSent | null;
  /** More things to add to the ask, drawn from what the moms in your network are like, e.g. "Speaks Punjabi". */
  refine: string[];
  /** 'ai' normally; 'keywords' when the AI was unreachable and a simple word match stood in. */
  source: 'ai' | 'keywords';
}

export type Answer = (typeof ANSWERS)[number];

/** The agent's answer about one mom. `askKid` is set when it doesn't know and can ask her kid. */
export interface AboutHerView {
  answer: string;
  known: boolean;
  askKid: { topic: string; question: string; kidName: string } | null;
  source: 'ai' | 'keywords';
}

/** A question the agent is asking you about your mom, on another kid's behalf. */
export interface QuestionView {
  id: string;
  /** Already about her by name, e.g. "Does Harpreet enjoy salsa dancing?" */
  question: string;
  topic: string;
  momFirstName: string;
  askerName: string;
  askerMomFirstName: string;
  createdAt: string;
}

/** An answer to one of your asks. */
export interface AskUpdateView {
  id: string;
  topic: string;
  momId: string;
  momFirstName: string;
  kidId: string;
  kidName: string;
  answer: Answer;
  detail: string;
  answeredAt: string;
  seen: boolean;
}

export type RequestStatus = 'pending' | 'accepted' | 'declined' | 'expired';

export interface RequestView {
  id: string;
  status: RequestStatus;
  fromKid: { id: string; name: string };
  toKid: { id: string; name: string };
  fromMom: { id: string; firstName: string };
  toMom: { id: string; firstName: string };
  note: string | null;
  createdAt: string;
  conversationId: string | null;
}

export interface MeetupView {
  id: string;
  conversationId: string;
  activitySlug: string;
  activityName: string;
  place: string;
  startsAt: string;
  endsAt: string;
  status: 'proposed' | 'confirmed' | 'done' | 'cancelled';
  proposedById: string;
  graduated: boolean;
}

export interface MessageView {
  id: string;
  conversationId: string;
  senderId: string | null;
  kind: 'text' | 'meetup' | 'system';
  body: string;
  meetup: MeetupView | null;
  createdAt: string;
}

export interface ConversationView {
  id: string;
  otherKid: { id: string; name: string };
  otherMom: { id: string; firstName: string };
  myMom: { id: string; firstName: string };
  lastMessage: MessageView | null;
  unread: number;
}

export interface Suggestion {
  activitySlug: string;
  activityName: string;
  startsAt: string;
  endsAt: string;
  label: string;
}
