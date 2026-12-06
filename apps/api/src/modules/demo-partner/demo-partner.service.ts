import { Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { parseWindows, tagLabel } from '@dd/shared';
import { z } from 'zod';
import { LlmClient } from '../../clients/llm.client';
import { ChatService, type ChatMessageEvent } from '../chat/chat.service';
import { MeetupsService } from '../meetups/meetups.service';
import { RequestsService, type RequestCreatedEvent } from '../requests/requests.service';
import { DemoPartnerRepository } from './demo-partner.repository';

// Seeded sample kids (prisma/seed.ts). Nobody real has these ids.
const SAMPLE_KID = /^00000000-0000-4000-8000-\d{12}$/;
const ACCEPT_MS = 1000;
const REPLY_MS = 1400;
const Reply = z.object({ reply: z.string() });

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * For the demo pitch only: the sample kids play along. When you send one of them a request they say yes a second
 * later, when you message them they answer right away, and when you propose a tag-along they confirm it.
 * On only with demo login (DEMO_LOGIN=true, never in production), and only for the seeded sample kids.
 */
@Injectable()
export class DemoPartnerService {
  private readonly log = new Logger(DemoPartnerService.name);

  constructor(
    private readonly repo: DemoPartnerRepository,
    private readonly requests: RequestsService,
    private readonly chat: ChatService,
    private readonly meetups: MeetupsService,
    private readonly llm: LlmClient,
  ) {}

  private on() {
    return process.env.DEMO_LOGIN === 'true' && process.env.NODE_ENV !== 'production';
  }

  @OnEvent('request.created')
  async onRequest(e: RequestCreatedEvent) {
    if (!this.on() || !SAMPLE_KID.test(e.toUserId)) return;
    await wait(ACCEPT_MS);
    try {
      const { conversationId } = await this.requests.accept(e.requestId, e.toUserId);
      await wait(REPLY_MS);
      const ctx = await this.repo.conversation(conversationId);
      if (!ctx) return;
      const myMom = ctx.request.toMom.firstName;
      await this.say(conversationId, e.toUserId, `Hi! Yes, ${myMom} would love that. When is your mom free?`);
    } catch (err) {
      this.log.warn(`demo accept failed: ${(err as Error).message}`);
    }
  }

  /** Someone wrote in a chat with a sample kid: the sample kid answers. Their own replies go out as chat.message, not chat.sent, so they never answer themselves. */
  @OnEvent('chat.sent')
  async onText(e: ChatMessageEvent) {
    const m = e.message;
    if (!this.on() || !m.senderId) return;
    const ctx = await this.repo.conversation(m.conversationId);
    if (!ctx) return;
    const partner = [ctx.request.fromUser, ctx.request.toUser].find((u) => u.id !== m.senderId);
    if (!partner || !SAMPLE_KID.test(partner.id)) return;
    await wait(REPLY_MS);
    await this.say(m.conversationId, partner.id, await this.replyFor(ctx, partner.id));
  }

  /** Someone proposed a tag-along to a sample kid: the sample kid confirms. (A filmed sample kid, like Daniel, counts too.) */
  @OnEvent('chat.message')
  async onProposal(e: ChatMessageEvent) {
    const m = e.message;
    if (!this.on() || m.kind !== 'meetup' || !m.meetup || m.meetup.status !== 'proposed') return;
    if (!m.senderId) return;
    const ctx = await this.repo.conversation(m.conversationId);
    const partner = ctx && [ctx.request.fromUser, ctx.request.toUser].find((u) => u.id !== m.senderId);
    if (!partner || !SAMPLE_KID.test(partner.id)) return;
    await wait(REPLY_MS);
    try {
      await this.meetups.confirm(partner.id, m.meetup.id);
      await wait(600);
      await this.say(m.conversationId, partner.id, 'Confirmed! My mom is really looking forward to it.');
    } catch (err) {
      this.log.warn(`demo confirm failed: ${(err as Error).message}`);
    }
  }

  private say(conversationId: string, senderId: string, body: string) {
    return this.chat.post({ conversationId, senderId, kind: 'text', body });
  }

  private async replyFor(ctx: NonNullable<Awaited<ReturnType<DemoPartnerRepository['conversation']>>>, me: string) {
    const iAmFrom = ctx.request.fromUser.id === me;
    const kid = (iAmFrom ? ctx.request.fromUser : ctx.request.toUser).name.split(' ')[0];
    const mom = iAmFrom ? ctx.request.fromMom : ctx.request.toMom;
    const p = mom.profile;
    const free = parseWindows(p?.freeWindows).map((w) => `${w.day} ${w.start}-${w.end}`).join(', ');
    const likes = [...(p?.hobbies ?? []), ...(p?.tagalongs ?? [])].map((t) => tagLabel(t)).join(', ');
    const system = `You are ${kid}, a friendly Korean American adult texting another adult kid on Eomma, an app where
kids set up their immigrant moms as friends. Your mom is ${mom.firstName}. She likes: ${likes || 'walks and cooking'}.
She is usually free: ${free || 'weekend mornings'}. ${p?.summary ?? ''}
Reply like a real text: one or two short, warm sentences, no more than 30 words, and no emoji. Use her real free times when
asked about scheduling, and suggest tapping "Plan a tag-along" once a day comes up. Never invent private details.
Return JSON {"reply": "..."}.`;
    const history = ctx.messages
      .filter((x) => x.kind === 'text' && x.senderId)
      .map((x) => ({ role: x.senderId === me ? ('assistant' as const) : ('user' as const), content: x.body }));
    try {
      return (await this.llm.parse(Reply, system, history)).reply;
    } catch {
      const last = history.at(-1)?.content.toLowerCase() ?? '';
      if (/free|when|time|day|week|schedule/.test(last)) return `${mom.firstName} is usually free ${free || 'on weekend mornings'}. Want to plan a tag-along?`;
      if (/thank|great|awesome|perfect/.test(last)) return 'Of course! Looking forward to it.';
      return `Love that! ${mom.firstName} has been wanting a friend nearby. Want to plan a tag-along?`;
    }
  }
}
