import type {
  AboutHerView, Answer, AskResult, AskSent, AskUpdateView, CultureMap, QuestionView,
  ConversationView, CreateMomInput, ExploreItem, InterviewReply, InterviewView, InviteView, MeetupView, MeView,
  MessageView, MomSummary, MutualView, OutcomeInput, ProposeMeetupInput, RequestView, Suggestion,
} from '@dd/shared';
import { API_URL, accessToken, clearToken } from './token';

export { API_URL };

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

async function call<T>(method: string, path: string, body?: unknown, retried = false): Promise<T> {
  const token = await accessToken();
  const res = await fetch(`${API_URL}${path}`, {
    method,
    headers: {
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      Authorization: `Bearer ${token}`,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  // A stale token (the API restarted with a new secret): get a fresh one and try once more.
  if (res.status === 401 && !retried) {
    clearToken();
    return call<T>(method, path, body, true);
  }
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
  cultures: () => get<CultureMap>('/mutuals/cultures'),
  createInvite: () => post<InviteView>('/mutuals/invites'),
  acceptInvite: (code: string) => post<MutualView>(`/mutuals/invites/${encodeURIComponent(code)}/accept`),

  createMom: (body: CreateMomInput) => post<InterviewReply>('/moms', body),
  deleteMom: (momId: string) => call<{ deleted: true }>('DELETE', `/moms/${momId}`),
  interview: (momId: string) => get<InterviewView>(`/onboarding/${momId}`),
  answer: (momId: string, text: string) => post<InterviewReply>(`/onboarding/${momId}/messages`, { text }),
  finish: (momId: string) => post<MomSummary>(`/onboarding/${momId}/finish`),

  explore: (page = 0) => get<ExploreItem[]>(`/explore?page=${page}`),
  /** Everything she's looking for so far, newest last. */
  ask: (criteria: string[]) => post<AskResult>('/explore/ask', { criteria }),
  aboutHer: (momId: string, question: string, history: { role: 'user' | 'assistant'; content: string }[]) =>
    post<AboutHerView>(`/explore/moms/${momId}/about`, { question, history }),
  askKid: (momId: string, topic: string, question: string) => post<AskSent | null>(`/explore/moms/${momId}/ask-kid`, { topic, question }),

  questions: () => get<QuestionView[]>('/questions'),
  moreQuestions: () => post<QuestionView[]>('/questions/more'),
  answerQuestion: (id: string, answer: Answer, detail?: string) =>
    post<{ ok: true }>(`/questions/${id}/answer`, { answer, detail: detail || undefined }),
  updates: () => get<AskUpdateView[]>('/questions/updates'),
  /** Demo only: put the demo kid's home back to its starting state. A no-op for anyone else. */
  demoReset: () => post<{ reset: boolean }>('/demo-login/reset'),
  markUpdatesSeen: () => post<{ ok: true }>('/questions/updates/seen'),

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
