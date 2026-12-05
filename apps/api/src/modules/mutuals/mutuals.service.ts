import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import type { InviteView, MutualView } from '@dd/shared';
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

  // Used by Matching and Requests: everything in the app is limited to mutuals.
  isMutual(a: string, b: string): Promise<boolean> {
    return this.mutuals.exists(a, b);
  }

  mutualIdsOf(userId: string): Promise<string[]> {
    return this.mutuals.idsFor(userId);
  }
}
