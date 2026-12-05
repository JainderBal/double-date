import type { MeetupView, MessageView } from '@dd/shared';

interface MeetupRowLike {
  id: string;
  conversationId: string;
  activitySlug: string;
  activity: { name: string };
  place: string;
  startsAt: Date;
  endsAt: Date;
  status: string;
  proposedById: string;
  outcome: unknown;
}

interface MessageRowLike {
  id: string;
  conversationId: string;
  senderId: string | null;
  kind: string;
  body: string;
  createdAt: Date;
  meetup: MeetupRowLike | null;
}

export function isGraduated(outcome: unknown): boolean {
  if (!outcome || typeof outcome !== 'object') return false;
  return Object.values(outcome as Record<string, { swappedNumbers?: boolean }>).some((o) => o?.swappedNumbers);
}

export function toMeetupView(m: MeetupRowLike): MeetupView {
  return {
    id: m.id,
    conversationId: m.conversationId,
    activitySlug: m.activitySlug,
    activityName: m.activity.name,
    place: m.place,
    startsAt: m.startsAt.toISOString(),
    endsAt: m.endsAt.toISOString(),
    status: m.status as MeetupView['status'],
    proposedById: m.proposedById,
    graduated: isGraduated(m.outcome),
  };
}

export function toMessageView(m: MessageRowLike): MessageView {
  return {
    id: m.id,
    conversationId: m.conversationId,
    senderId: m.senderId,
    kind: m.kind as MessageView['kind'],
    body: m.body,
    meetup: m.meetup ? toMeetupView(m.meetup) : null,
    createdAt: m.createdAt.toISOString(),
  };
}
