import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import type { Answer, AskSent, AskUpdateView, QuestionView } from '@dd/shared';
import { NotFoundError } from '../../common/domain-errors';
import { MutualsService } from '../mutuals/mutuals.service';
import { NetworkRepository, type AnsweredQuestion } from './network.repository';

const MAX_KIDS_PER_ASK = 5;
const UPDATES_DAYS = 14;
/** How many reused questions "Get to know your mom" deals at a time, and how far back it looks. */
const MORE_BATCH = 5;
const RECENT_ASKS = 200;

export interface AskCreatedEvent { kidIds: string[] }
export interface QuestionAnsweredEvent { askerId: string; update: AskUpdateView }

/**
 * The agent asking the network. When an ask needs something no profile covers, one yes/no question goes
 * to the kids of the most promising moms. Every answer becomes a fact about that mom for later asks.
 */
@Injectable()
export class NetworkService {
  constructor(
    private readonly repo: NetworkRepository,
    private readonly events: EventEmitter2,
    private readonly mutuals: MutualsService,
  ) {}

  /** Asks each mom's kid the question, skipping moms someone already asked about this topic. */
  async askAround(
    asker: { userId: string; momId: string },
    prompt: string,
    followUp: { topic: string; question: string },
    moms: { id: string; kidId: string; kidName: string }[],
  ): Promise<AskSent | null> {
    const topic = followUp.topic.trim().toLowerCase().slice(0, 60);
    if (!topic || !moms.length) return null;
    const skip = await this.repo.alreadyAsked(moms.map((m) => m.id), topic);
    const targets = moms.filter((m) => !skip.has(m.id) && m.kidId !== asker.userId).slice(0, MAX_KIDS_PER_ASK);
    if (!targets.length) return null;

    await this.repo.createAsk(
      { askerId: asker.userId, momId: asker.momId, prompt, topic, question: followUp.question.trim() },
      targets.map((m) => ({ momId: m.id, kidId: m.kidId })),
    );
    this.events.emit('ask.created', { kidIds: targets.map((m) => m.kidId) } satisfies AskCreatedEvent);
    return { topic, question: followUp.question.trim(), kids: targets.map((m) => ({ id: m.kidId, name: m.kidName })) };
  }

  async pending(kidId: string): Promise<QuestionView[]> {
    const rows = await this.repo.pendingFor(kidId);
    return rows.map((q) => ({
      id: q.id,
      question: aboutHer(q.ask.question, q.mom.firstName),
      topic: q.ask.topic,
      momFirstName: q.mom.firstName,
      askerName: q.ask.asker.name,
      askerMomFirstName: q.ask.mom.firstName,
      createdAt: q.createdAt.toISOString(),
    }));
  }

  /**
   * Deals more questions for "Get to know your mom": topics your mutuals have asked Chai about that nobody
   * has asked about your mom yet. Each becomes an ordinary question on that ask, so the asker hears back
   * when you answer. Returns everything still waiting for you.
   */
  async more(kidId: string): Promise<QuestionView[]> {
    const mom = await this.repo.momOf(kidId);
    const mutualIds = await this.mutuals.mutualIdsOf(kidId);
    if (mom && mutualIds.length) {
      const [asks, done] = await Promise.all([this.repo.recentAsksBy(mutualIds, RECENT_ASKS), this.repo.topicsAskedAbout(mom.id)]);
      const fresh = new Map<string, string>();
      for (const a of asks) {
        const topic = a.topic.toLowerCase();
        if (!done.has(topic) && !fresh.has(topic)) fresh.set(topic, a.id);
        if (fresh.size >= MORE_BATCH) break;
      }
      if (fresh.size) await this.repo.addQuestions([...fresh.values()].map((askId) => ({ askId, momId: mom.id, kidId })));
    }
    return this.pending(kidId);
  }

  async answer(kidId: string, id: string, answer: Answer, detail = ''): Promise<{ ok: true }> {
    const q = await this.repo.questionFor(id, kidId);
    if (!q) throw new NotFoundError('question');
    const saved = await this.repo.answer(id, answer, detail);
    const update = toUpdate({ ...saved, mom: q.mom, kid: q.kid, ask: { topic: q.ask.topic } });
    this.events.emit('question.answered', { askerId: q.ask.askerId, update } satisfies QuestionAnsweredEvent);
    return { ok: true };
  }

  async updates(askerId: string): Promise<AskUpdateView[]> {
    const rows = await this.repo.updatesFor(askerId, new Date(Date.now() - UPDATES_DAYS * 86400_000));
    return rows.map(toUpdate);
  }

  async markSeen(askerId: string): Promise<{ ok: true }> {
    await this.repo.markSeen(askerId);
    return { ok: true };
  }
}

/** "Does your mom enjoy salsa?" → "Does Young-hee enjoy salsa?" */
export function aboutHer(question: string, firstName: string): string {
  const named = question.replace(/\byour mom\b/gi, firstName).replace(/\byour mother\b/gi, firstName);
  return named === question ? `About ${firstName}: ${question}` : named;
}

function toUpdate(q: AnsweredQuestion): AskUpdateView {
  return {
    id: q.id,
    topic: q.ask.topic,
    momId: q.mom.id,
    momFirstName: q.mom.firstName,
    kidId: q.kid.id,
    kidName: q.kid.name,
    answer: q.answer as Answer,
    detail: q.detail,
    answeredAt: (q.answeredAt ?? new Date()).toISOString(),
    seen: !!q.seenAt,
  };
}
