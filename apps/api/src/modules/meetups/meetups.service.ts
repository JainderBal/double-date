import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { parseWindows, type MeetupView, type Suggestion } from '@dd/shared';
import { ConflictError, ForbiddenError, NotFoundError } from '../../common/domain-errors';
import { ChatService } from '../chat/chat.service';
import { isGraduated, toMeetupView } from '../chat/views';
import { ActivityRepository } from './activity.repository';
import { MeetupRepository } from './meetup.repository';
import { overlappingSlots, slotLabel } from './slots';

const FALLBACK_ACTIVITIES = ['costco', 'mall_walk', 'park_loop'];
const AHEAD_DAYS = 30; // how far ahead home lists planned tag-alongs

@Injectable()
export class MeetupsService {
  constructor(
    private readonly meetups: MeetupRepository,
    private readonly activities: ActivityRepository,
    private readonly chat: ChatService,
    private readonly events: EventEmitter2,
  ) {}

  /** Three tag-alongs that fit both moms' routines over the next week. */
  async suggest(userId: string, conversationId: string): Promise<Suggestion[]> {
    await this.chat.assertMember(conversationId, userId);
    const ctx = await this.meetups.contextFor(conversationId);
    if (!ctx) throw new NotFoundError('conversation');
    const a = ctx.request.fromMom.profile;
    const b = ctx.request.toMom.profile;
    if (!a || !b) return [];

    const catalog = await this.activities.all();
    const shared = a.tagalongs.filter((t) => b.tagalongs.includes(t));
    const slugs = shared.length ? shared : FALLBACK_ACTIVITIES;
    const acts = catalog.filter((c) => slugs.includes(c.slug));
    const slots = overlappingSlots(parseWindows(a.freeWindows), parseWindows(b.freeWindows), new Date());
    if (!acts.length || !slots.length) return [];

    const picks: Suggestion[] = [];
    for (let i = 0; picks.length < 3 && i < Math.max(slots.length, acts.length); i++) {
      const slot = slots[i % slots.length];
      const act = acts[i % acts.length];
      const end = new Date(Math.min(slot.end.getTime(), slot.start.getTime() + act.typicalMinutes * 60_000));
      picks.push({
        activitySlug: act.slug,
        activityName: act.name,
        startsAt: slot.start.toISOString(),
        endsAt: end.toISOString(),
        label: slotLabel(act.name, slot.start, end),
      });
    }
    return picks;
  }

  async propose(
    userId: string,
    body: { conversationId: string; activitySlug: string; place: string; startsAt: string; endsAt: string },
  ): Promise<MeetupView> {
    await this.chat.assertMember(body.conversationId, userId);
    const startsAt = new Date(body.startsAt);
    const endsAt = new Date(body.endsAt);
    if (endsAt <= startsAt) throw new ConflictError('a tag-along must end after it starts');
    if (!(await this.activities.bySlug(body.activitySlug))) throw new NotFoundError('activity');

    const meetup = await this.meetups.create({ ...body, startsAt, endsAt, proposedById: userId });
    const view = toMeetupView(meetup);
    await this.chat.post({
      conversationId: body.conversationId, senderId: userId, kind: 'meetup', meetupId: meetup.id,
      body: `Proposed: ${slotLabel(meetup.activity.name, startsAt, endsAt)} at ${meetup.place}`,
    });
    return view;
  }

  async confirm(userId: string, id: string): Promise<MeetupView> {
    const meetup = await this.memberMeetup(userId, id);
    if (meetup.proposedById === userId) throw new ForbiddenError('the other kid confirms');
    if (meetup.status !== 'proposed') throw new ConflictError('this tag-along is not waiting for a yes');

    const view = toMeetupView(await this.meetups.update(id, { status: 'confirmed' }));
    this.events.emit('meetup.updated', view);
    await this.chat.post({
      conversationId: view.conversationId, senderId: null, kind: 'system',
      body: `Confirmed: ${slotLabel(view.activityName, new Date(view.startsAt), new Date(view.endsAt))} at ${view.place}. Tell your moms it's set!`,
    });
    return view;
  }

  async recordOutcome(
    userId: string, id: string, outcome: { swappedNumbers: boolean; wantAgain: boolean },
  ): Promise<MeetupView> {
    const meetup = await this.memberMeetup(userId, id);
    if (meetup.status !== 'confirmed' && meetup.status !== 'done') {
      throw new ConflictError('confirm the tag-along first');
    }
    const wasGraduated = isGraduated(meetup.outcome);
    type Outcomes = Record<string, { swappedNumbers: boolean; wantAgain: boolean }>;
    const merged: Outcomes = { ...((meetup.outcome as Outcomes | null) ?? {}), [userId]: outcome };
    const view = toMeetupView(await this.meetups.update(id, { status: 'done', outcome: merged }));
    this.events.emit('meetup.updated', view);
    if (view.graduated && !wasGraduated) {
      await this.chat.post({
        conversationId: view.conversationId, senderId: null, kind: 'system',
        body: 'The moms swapped numbers. They graduated!',
      });
    }
    return view;
  }

  async upcoming(userId: string): Promise<MeetupView[]> {
    const now = new Date();
    const until = new Date(now.getTime() + AHEAD_DAYS * 24 * 3600_000);
    return (await this.meetups.upcomingFor(userId, now, until)).map(toMeetupView);
  }

  private async memberMeetup(userId: string, id: string) {
    const meetup = await this.meetups.findById(id);
    if (!meetup) throw new NotFoundError('tag-along');
    await this.chat.assertMember(meetup.conversationId, userId);
    return meetup;
  }
}
