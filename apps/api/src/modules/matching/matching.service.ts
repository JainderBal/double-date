import { Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { countryName, MatchReason, parseWindows, tagLabel, type Breakdown, type ExploreItem } from '@dd/shared';
import { ClaudeClient } from '../../clients/claude.client';
import { MutualsService, type MutualCreatedEvent } from '../mutuals/mutuals.service';
import type { ProfileCompletedEvent } from '../onboarding/onboarding.service';
import { REASON_SYSTEM } from '../onboarding/prompts';
import { CandidateRepository, type MomWithProfile } from './candidate.repository';
import { MatchScoreRepository, orderPair, type ScoreWithMoms } from './match-score.repository';
import { scorePair, sharedTags, withinReach, type ScoreInput } from './scoring';

const PAGE = 20;
const REASONS_FOR_TOP = 10;
const DECLINE_COOLDOWN_DAYS = 30;

@Injectable()
export class MatchingService {
  private readonly log = new Logger(MatchingService.name);
  private readonly writingReasons = new Set<string>();

  constructor(
    private readonly candidates: CandidateRepository,
    private readonly scores: MatchScoreRepository,
    private readonly mutuals: MutualsService,
    private readonly claude: ClaudeClient,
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

  /** Scores one mom against every finished mom of her kid's mutuals. */
  async rescoreMom(momId: string): Promise<number> {
    const me = await this.candidates.momWithProfile(momId);
    if (!me?.profile) return 0;
    const kidIds = await this.mutuals.mutualIdsOf(me.kidId);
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
    const mutualKids = new Set(await this.mutuals.mutualIdsOf(userId));
    const requested = await this.candidates.momsWithRequests(me.id, ['pending', 'accepted']);
    const rows = await this.scores.pageFor(me.id, PAGE, page * PAGE);

    const visible = rows.filter((r) => mutualKids.has(other(r, me.id).kidId));
    if (page === 0) this.fillReasons(me.id, visible.filter((r) => !r.reason).slice(0, REASONS_FOR_TOP));
    return visible.map((r) => toItem(r, me.id, requested));
  }

  /** Fire and forget: Claude writes "why they'd click" lines; the feed shows them on refresh. */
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
    const { reason } = await this.claude.parse(
      MatchReason, REASON_SYSTEM, [{ role: 'user', content: JSON.stringify(facts) }], 'low',
    );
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

function describe(m: MomWithProfile) {
  return {
    firstName: m.firstName,
    languages: [m.firstLanguage, ...m.otherLanguages],
    from: countryName(m.country),
    community: m.community,
    summary: m.profile?.summary,
    hobbies: m.profile?.hobbies,
    places: m.profile?.tagalongs.map(tagLabel),
    freeTimes: parseWindows(m.profile?.freeWindows),
  };
}

function toItem(r: ScoreWithMoms, momId: string, requested: Set<string>): ExploreItem {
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
  };
}
