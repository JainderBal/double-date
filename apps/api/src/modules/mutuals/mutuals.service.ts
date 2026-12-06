import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import type { CultureMap, InviteView, MutualView } from '@dd/shared';
import { randomBytes } from 'node:crypto';
import { BadInputError, ConflictError, NotFoundError } from '../../common/domain-errors';
import { TxRunner } from '../../common/tx.runner';
import { InviteRepository } from './invite.repository';
import { MutualRepository } from './mutual.repository';

const INVITE_HOURS = 48;

export interface MutualCreatedEvent {
  userIds: [string, string];
}

@Injectable()
export class MutualsService {
  constructor(
    private readonly invites: InviteRepository,
    private readonly mutuals: MutualRepository,
    private readonly tx: TxRunner,
    private readonly events: EventEmitter2,
  ) {}

  async createInvite(userId: string): Promise<InviteView> {
    const code = randomBytes(6).toString('base64url');
    const expiresAt = new Date(Date.now() + INVITE_HOURS * 3600_000);
    await this.invites.create(code, userId, expiresAt);
    return { code, expiresAt: expiresAt.toISOString() };
  }

  async acceptInvite(userId: string, code: string): Promise<MutualView> {
    const invite = await this.invites.findByCode(code);
    if (!invite) throw new NotFoundError('invite');
    if (invite.inviterId === userId) throw new BadInputError("you can't accept your own invite");
    if (invite.usedById && invite.usedById !== userId) throw new ConflictError('invite already used');
    if (invite.expiresAt < new Date()) throw new ConflictError('invite expired');

    await this.tx.run(async (tx) => {
      await this.invites.markUsed(code, userId, tx);
      await this.mutuals.create(invite.inviterId, userId, tx);
    });
    const event: MutualCreatedEvent = { userIds: [invite.inviterId, userId] };
    this.events.emit('mutual.created', event);

    const [inviter] = await this.list(userId, [invite.inviterId]);
    return inviter;
  }

  async list(userId: string, only?: string[]): Promise<MutualView[]> {
    const ids = only ?? (await this.mutuals.idsFor(userId));
    const users = await this.mutuals.usersWithMoms(ids);
    return users.map((u) => ({ id: u.id, name: u.name, momFirstName: u.mom?.firstName ?? null }));
  }

  /**
   * Where each family in your network is from, keyed by both the kid's id and the mom's id, so an avatar can
   * dress the part. Kids' entries also carry their photo. Only you and your mutuals: the same people Explore already shows you.
   */
  async cultures(userId: string): Promise<CultureMap> {
    const ids = [userId, ...(await this.networkOf(userId)).keys()];
    const out: CultureMap = {};
    for (const m of await this.mutuals.momCultures(ids)) {
      const c = { country: m.country, community: m.community };
      out[m.id] = c;
      out[m.kidId] = { ...c, photo: m.kid.photoUrl };
    }
    return out;
  }

  /**
   * Everyone you can meet through the app: your mutuals and their mutuals (friends of friends). Each kid maps to
   * the mutuals you share with them, the friends who connect you; a direct mutual you share no one with maps to [].
   */
  async networkOf(userId: string): Promise<Map<string, string[]>> {
    const mine = await this.mutuals.idsFor(userId);
    const out = new Map<string, string[]>(mine.map((id) => [id, []]));
    if (!mine.length) return out;
    const friends = new Set(mine);
    for (const { userAId: a, userBId: b } of await this.mutuals.pairsTouching(mine)) {
      for (const [friend, them] of [[a, b], [b, a]]) {
        if (!friends.has(friend) || them === userId) continue;
        const via = out.get(them) ?? [];
        if (!via.includes(friend)) via.push(friend);
        out.set(them, via);
      }
    }
    return out;
  }

  /** The same, with the connecting friends' names, for showing who links you. */
  async connectorsOf(userId: string): Promise<Map<string, { id: string; name: string }[]>> {
    const network = await this.networkOf(userId);
    const ids = [...new Set([...network.values()].flat())];
    const names = new Map((await this.mutuals.names(ids)).map((u) => [u.id, u]));
    return new Map([...network].map(([kid, via]) => [kid, via.map((id) => names.get(id)!).filter(Boolean)]));
  }

  // Used by Matching and Requests: everything in the app is limited to your network (mutuals and theirs).
  async inNetwork(userId: string, kidId: string): Promise<boolean> {
    return (await this.networkOf(userId)).has(kidId);
  }

  mutualIdsOf(userId: string): Promise<string[]> {
    return this.mutuals.idsFor(userId);
  }
}
