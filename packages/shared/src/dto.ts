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
}

export interface InviteView {
  code: string;
  expiresAt: string;
}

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
