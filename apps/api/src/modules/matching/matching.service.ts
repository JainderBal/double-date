import { Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { AskPlan, countryName, MatchReason, parseWindows, tagLabel, type AskPick, type AskResult, type Breakdown, type ExploreItem } from '@dd/shared';
import { LlmClient } from '../../clients/llm.client';
import { MutualsService, type MutualCreatedEvent } from '../mutuals/mutuals.service';
import { NetworkService } from '../network/network.service';
import type { ProfileCompletedEvent } from '../onboarding/onboarding.service';
import { ASK_SYSTEM, REASON_SYSTEM } from '../onboarding/prompts';
import { CandidateRepository, type MomWithProfile } from './candidate.repository';
import { describe, refinements } from './facts';
import { MatchScoreRepository, orderPair, type ScoreWithMoms } from './match-score.repository';
import { scorePair, sharedTags, withinReach, type ScoreInput } from './scoring';

const PAGE = 20;
const REASONS_FOR_TOP = 10;
const DECLINE_COOLDOWN_DAYS = 30;
const ASK_POOL = 20;
const ASK_PICKS = 3;

@Injectable()
export class MatchingService {
  private readonly log = new Logger(MatchingService.name);
  private readonly writingReasons = new Set<string>();

  constructor(
    private readonly candidates: CandidateRepository,
    private readonly scores: MatchScoreRepository,
    private readonly mutuals: MutualsService,
    private readonly llm: LlmClient,
    private readonly network: NetworkService,
  ) {}

  @OnEvent('profile.completed', { async: true, promisify: true })
  async onProfileCompleted(e: ProfileCompletedEvent) {
    await this.rescoreMom(e.momId).catch((err) => this.log.error(err));
  }

  @OnEvent('mutual.created', { async: true, promisify: true })
  async onMutualCreated(e: MutualCreatedEvent) {
    for (const kidId of e.userIds) {
      const mom = await this.candidates.momByKid(kidId);
      if (mom) await this.rescoreMom(mom.id).catch((err) => this.log.error(err));
    }
  }

  /** Scores one mom against every finished mom in her kid's network: mutuals and their mutuals. */
  async rescoreMom(momId: string): Promise<number> {
    const me = await this.candidates.momWithProfile(momId);
    if (!me?.profile) return 0;
    const kidIds = [...(await this.mutuals.networkOf(me.kidId)).keys()];
    const others = await this.candidates.completeMomsOfKids(kidIds);
    const since = new Date(Date.now() - DECLINE_COOLDOWN_DAYS * 86400_000);
    const declined = await this.candidates.momsWithRequests(me.id, ['declined'], since);
    const mine = toInput(me);

    const rows = others
      .filter((o) => o.id !== me.id && o.profile && !declined.has(o.id))
      .filter((o) => withinReach(mine, toInput(o)))
      .map((o) => ({ ...orderPair(me.id, o.id), ...scorePair(mine, toInput(o)) }));
    await this.scores.upsertMany(rows);
    return rows.length;
  }

  async feedFor(userId: string, page: number): Promise<ExploreItem[]> {
    const me = await this.candidates.momByKid(userId);
    if (!me || me.status !== 'complete') return [];
    const network = await this.mutuals.connectorsOf(userId);
    const requested = await this.candidates.momsWithRequests(me.id, ['pending', 'accepted']);
    const rows = await this.scores.pageFor(me.id, PAGE, page * PAGE);

    const visible = rows.filter((r) => network.has(other(r, me.id).kidId));
    if (page === 0) this.fillReasons(me.id, visible.filter((r) => !r.reason).slice(0, REASONS_FOR_TOP));
    return visible.map((r) => toItem(r, me.id, requested, network.get(other(r, me.id).kidId) ?? []));
  }

  /**
   * Free-text ask. The AI picks the matches that fit what the kid typed, from the visible feed, and says which
   * it actually knows fit. When the facts don't cover the ask, the agent asks the network: a yes/no question
   * goes to the kids of the most promising moms, and their answers become facts for every later ask.
   */
  async ask(userId: string, criteria: string[]): Promise<AskResult> {
    const empty: AskResult = { picks: [], asked: null, refine: [], source: 'ai' };
    const prompt = criteria.join('; ');
    const me = await this.candidates.momByKid(userId);
    if (!me || me.status !== 'complete' || !me.profile) return empty;
    const network = await this.mutuals.networkOf(userId);
    const rows = (await this.scores.pageFor(me.id, ASK_POOL, 0)).filter((r) => network.has(other(r, me.id).kidId));
    if (!rows.length) return empty;

    const pool = rows.map((r) => other(r, me.id));
    const byId = new Map(pool.map((m) => [m.id, m]));
    let plan: Plan | null = null;
    try {
      const facts = { askedFor: criteria, yourMom: describe(me), candidates: pool.map((m) => ({ momId: m.id, ...describe(m) })) };
      const out = await this.llm.parse(AskPlan, ASK_SYSTEM, [{ role: 'user', content: JSON.stringify(facts) }]);
      const picks = out.picks.filter((p) => byId.has(p.momId)).slice(0, ASK_PICKS);
      if (picks.length) plan = { picks, followUp: out.followUp, source: 'ai' };
    } catch (err) {
      this.log.warn(`ask fell back to keywords: ${err}`);
    }
    plan ??= keywordPlan(criteria, pool);

    let asked: AskResult['asked'] = null;
    if (plan.followUp) {
      const chosen = plan.followUp.askMomIds.filter((id) => byId.has(id));
      const order = [...chosen, ...pool.map((m) => m.id).filter((id) => !chosen.includes(id))];
      const moms = order.map((id) => byId.get(id)!).map((m) => ({ id: m.id, kidId: m.kid.id, kidName: m.kid.name }));
      asked = await this.network.askAround({ userId, momId: me.id }, prompt, plan.followUp, moms);
    }
    return { picks: plan.picks, asked, refine: refinements(criteria, pool), source: plan.source };
  }

  /** Fire and forget: the AI writes "why they'd click" lines; the feed shows them on refresh. */
  private fillReasons(momId: string, rows: ScoreWithMoms[]) {
    for (const r of rows) {
      const key = `${r.momAId}:${r.momBId}`;
      if (this.writingReasons.has(key)) continue;
      this.writingReasons.add(key);
      this.writeReason(r, momId)
        .catch((err) => this.log.warn(`reason for ${key} failed: ${err}`))
        .finally(() => this.writingReasons.delete(key));
    }
  }

  private async writeReason(r: ScoreWithMoms, momId: string) {
    const a = r.momAId === momId ? r.momA : r.momB;
    const b = other(r, momId);
    const facts = { yourMom: describe(a), otherMom: describe(b), sharedTags: sharedTags(toInput(a), toInput(b)) };
    const { reason } = await this.llm.parse(MatchReason, REASON_SYSTEM, [{ role: 'user', content: JSON.stringify(facts) }]);
    await this.scores.setReason(r.momAId, r.momBId, reason);
  }
}

function other(r: ScoreWithMoms, momId: string) {
  return r.momAId === momId ? r.momB : r.momA;
}

function toInput(m: Pick<MomWithProfile, 'firstLanguage' | 'otherLanguages' | 'englishLevel' | 'country' | 'community' | 'lat' | 'lng' | 'profile'>): ScoreInput {
  return {
    firstLanguage: m.firstLanguage,
    otherLanguages: m.otherLanguages,
    englishLevel: m.englishLevel,
    country: m.country,
    community: m.community,
    lat: m.lat,
    lng: m.lng,
    hobbies: m.profile?.hobbies ?? [],
    tagalongs: m.profile?.tagalongs ?? [],
    freeWindows: parseWindows(m.profile?.freeWindows),
  };
}

type Plan = {
  picks: AskPick[];
  followUp: { topic: string; question: string; askMomIds: string[] } | null;
  source: AskResult['source'];
};

const FILLER = new Set(['someone', 'somebody', 'who', 'that', 'loves', 'love', 'likes', 'like', 'enjoys', 'enjoy', 'friend',
  'buddy', 'mom', 'moms', 'with', 'and', 'the', 'for', 'into', 'she', 'her', 'near', 'also', 'too', 'goes', 'does', 'can']);

/**
 * Stand-in when the AI is unreachable: rank by words of the ask found in each mom's facts, keeping feed order
 * on ties. If no mom's facts mention the newest thing asked for, ask around about it.
 */
function keywordPlan(criteria: string[], pool: MomWithProfile[]): Plan {
  const wordsOf = (t: string) => t.toLowerCase().split(/[^a-z]+/).filter((w) => w.length > 2 && !FILLER.has(w));
  const words = wordsOf(criteria.join(' '));
  const newest = wordsOf(criteria[criteria.length - 1]);
  const texts = pool.map((m) => {
    // Only "yes" answers from friends count; "salsa: no" mentions salsa but rules her out.
    const { fromFriends, ...rest } = describe(m);
    return JSON.stringify({ ...rest, yes: fromFriends.filter((f) => f.includes(': yes')) }).toLowerCase();
  });
  const ranked = pool
    .map((m, rank) => ({ m, rank, hits: words.filter((w) => texts[rank].includes(w)).length }))
    .sort((a, b) => b.hits - a.hits || a.rank - b.rank);
  const picks = ranked.slice(0, ASK_PICKS).map(({ m, hits }) => ({ momId: m.id, line: m.profile?.summary ?? '', known: hits > 0 }));
  // Ask around when nobody's facts mention the newest thing they added.
  const unknown = newest.length > 0 && !texts.some((t) => newest.some((w) => t.includes(w)));
  if (!unknown) return { picks, followUp: null, source: 'keywords' };
  const { topic, question } = questionOf(criteria[criteria.length - 1]);
  return { picks, followUp: { topic, question, askMomIds: [] }, source: 'keywords' };
}

export function questionOf(prompt: string): { topic: string; question: string } {
  // The question keeps her words' capitals ("Korean dramas"); the topic is lower case so asks compare cleanly.
  const phrase = prompt.trim()
    .replace(/[.?!]+$/, '')
    .replace(/^(find |looking for )?(her |a |an )?(someone|somebody|friend|buddy|mom|lady|woman|auntie)\s*(who|that|for|to)?\s+(really\s+)?/i, '')
    .slice(0, 60);
  const likes = phrase.match(/^(loves?|likes?|enjoys?|is into|into|is a fan of)\s+/i);
  if (likes) {
    const rest = phrase.slice(likes[0].length);
    return { topic: rest.toLowerCase(), question: `Is your mom into ${rest}?` };
  }
  // "plays cards on Sundays": the first word is a verb, so ask "Does your mom play cards on Sundays?"
  const [first, ...rest] = phrase.split(/\s+/);
  const verb = first.toLowerCase();
  if (rest.length && /[a-z]s$/.test(verb) && !/ss$/.test(verb)) {
    const base = /(ch|sh|x|z|ss)es$/.test(verb) ? verb.slice(0, -2) : verb.endsWith('ies') ? `${verb.slice(0, -3)}y` : verb.slice(0, -1);
    return { topic: phrase.toLowerCase(), question: `Does your mom ${[base, ...rest].join(' ')}?` };
  }
  return { topic: phrase.toLowerCase(), question: `Is your mom into ${phrase}?` };
}

function toItem(r: ScoreWithMoms, momId: string, requested: Set<string>, via: ExploreItem['via']): ExploreItem {
  const mine = r.momAId === momId ? r.momA : r.momB;
  const o = other(r, momId);
  return {
    momId: o.id,
    firstName: o.firstName,
    kidId: o.kid.id,
    kidName: o.kid.name,
    country: o.country,
    community: o.community,
    languages: [o.firstLanguage, ...o.otherLanguages],
    score: r.score,
    breakdown: r.breakdown as unknown as Breakdown,
    sharedTags: sharedTags(toInput(mine), toInput(o)),
    summary: o.profile?.summary ?? '',
    reason: r.reason,
    requested: requested.has(o.id),
    via,
  };
}
