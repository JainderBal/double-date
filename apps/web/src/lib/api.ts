import type {
  ConversationView, CreateMomInput, ExploreItem, InterviewReply, InterviewView, InviteView, MeetupView, MeView,
  MessageView, MomSummary, MutualView, OutcomeInput, ProposeMeetupInput, RequestView, Suggestion,
} from '@dd/shared';
import { accessToken } from './supabase';

export const API_URL = (import.meta.env.VITE_API_URL as string | undefined) ?? 'http://localhost:3000';

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

async function call<T>(method: string, path: string, body?: unknown): Promise<T> {
  const token = await accessToken();
  const res = await fetch(`${API_URL}${path}`, {
    method,
    headers: {
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  if (!res.ok) {
    const msg = typeof data?.message === 'string' ? data.message : Array.isArray(data?.message) ? data.message.join(', ') : res.statusText;
    throw new ApiError(res.status, msg);
  }
  return data as T;
}

const get = <T>(p: string) => call<T>('GET', p);
const post = <T>(p: string, b: unknown = {}) => call<T>('POST', p, b);

/** One function per API route. Pages never call fetch directly. */
export const api = {
  me: () => get<MeView>('/me'),
  rename: (name: string) => call<MeView>('PATCH', '/me', { name }),

  mutuals: () => get<MutualView[]>('/mutuals'),
  createInvite: () => post<InviteView>('/mutuals/invites'),
  acceptInvite: (code: string) => post<MutualView>(`/mutuals/invites/${encodeURIComponent(code)}/accept`),

  createMom: (body: CreateMomInput) => post<InterviewReply>('/moms', body),
  deleteMom: (momId: string) => call<{ deleted: true }>('DELETE', `/moms/${momId}`),
  interview: (momId: string) => get<InterviewView>(`/onboarding/${momId}`),
  answer: (momId: string, text: string) => post<InterviewReply>(`/onboarding/${momId}/messages`, { text }),
  finish: (momId: string) => post<MomSummary>(`/onboarding/${momId}/finish`),

  explore: (page = 0) => get<ExploreItem[]>(`/explore?page=${page}`),

  sendRequest: (toMomId: string, note?: string) => post<RequestView>('/requests', { toMomId, note: note || undefined }),
  requests: (box: 'in' | 'out') => get<RequestView[]>(`/requests?box=${box}`),
  accept: (id: string) => post<{ conversationId: string }>(`/requests/${id}/accept`),
  decline: (id: string) => post<RequestView>(`/requests/${id}/decline`),

  conversations: () => get<ConversationView[]>('/conversations'),
  messages: (id: string, before?: string) =>
    get<MessageView[]>(`/conversations/${id}/messages${before ? `?before=${encodeURIComponent(before)}` : ''}`),
  suggestions: (id: string) => get<Suggestion[]>(`/conversations/${id}/suggestions`),

  propose: (body: ProposeMeetupInput) => post<MeetupView>('/meetups', body),
  confirm: (id: string) => post<MeetupView>(`/meetups/${id}/confirm`),
  outcome: (id: string, body: OutcomeInput) => post<MeetupView>(`/meetups/${id}/outcome`, body),
  upcoming: () => get<MeetupView[]>('/meetups/upcoming'),
};
