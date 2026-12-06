import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import type { RequestStatus, RequestView } from '@dd/shared';
import { BadInputError, ConflictError, ForbiddenError, NotFoundError } from '../../common/domain-errors';
import { TxRunner } from '../../common/tx.runner';
import { ChatService } from '../chat/chat.service';
import { MutualsService } from '../mutuals/mutuals.service';
import { RequestRepository, type RequestWithView } from './request.repository';

const EXPIRES_AFTER_DAYS = 7;

export interface RequestCreatedEvent {
  requestId: string;
  toUserId: string;
}

export interface RequestAcceptedEvent {
  conversationId: string;
  userIds: [string, string];
}

@Injectable()
export class RequestsService {
  constructor(
    private readonly requests: RequestRepository,
    private readonly mutuals: MutualsService,
    private readonly chat: ChatService,
    private readonly tx: TxRunner,
    private readonly events: EventEmitter2,
  ) {}

  async send(userId: string, toMomId: string, note?: string): Promise<RequestView> {
    const mine = await this.requests.momByKid(userId);
    if (!mine || mine.status !== 'complete') throw new ConflictError("finish your mom's profile first");
    const theirs = await this.requests.momById(toMomId);
    if (!theirs || theirs.status !== 'complete') throw new NotFoundError('mom');
    if (theirs.kidId === userId) throw new BadInputError("that's your own mom");
    if (!(await this.mutuals.inNetwork(userId, theirs.kidId))) {
      throw new ForbiddenError('you can only send requests to your mutuals and their friends');
    }
    const open = await this.requests.findPendingBetween(mine.id, theirs.id);
    if (open && !isExpired(open.createdAt)) throw new ConflictError('a request between these moms is already open');

    const created = await this.requests.create({
      fromUserId: userId, toUserId: theirs.kidId, fromMomId: mine.id, toMomId: theirs.id, note,
    });
    const event: RequestCreatedEvent = { requestId: created.id, toUserId: theirs.kidId };
    this.events.emit('request.created', event);
    return toView(created);
  }

  async list(userId: string, box: 'in' | 'out'): Promise<RequestView[]> {
    return (await this.requests.listFor(userId, box)).map(toView);
  }

  async accept(id: string, userId: string): Promise<{ conversationId: string }> {
    const req = await this.requests.findById(id);
    if (!req || req.toUserId !== userId) throw new NotFoundError('request');
    if (req.status !== 'pending') throw new ConflictError('request already answered');
    if (isExpired(req.createdAt)) throw new ConflictError('request expired');

    const conversationId = await this.tx.run(async (tx) => {
      await this.requests.markAccepted(id, tx);
      return this.chat.openConversation(req, tx);
    });
    const event: RequestAcceptedEvent = { conversationId, userIds: [req.fromUserId, req.toUserId] };
    this.events.emit('request.accepted', event);
    return { conversationId };
  }

  async decline(id: string, userId: string): Promise<RequestView> {
    const req = await this.requests.findById(id);
    if (!req || req.toUserId !== userId) throw new NotFoundError('request');
    if (req.status !== 'pending') throw new ConflictError('request already answered');
    return toView(await this.requests.markDeclined(id));
  }
}

function isExpired(createdAt: Date): boolean {
  return Date.now() - createdAt.getTime() > EXPIRES_AFTER_DAYS * 86400_000;
}

function toView(r: RequestWithView): RequestView {
  const status: RequestStatus = r.status === 'pending' && isExpired(r.createdAt) ? 'expired' : (r.status as RequestStatus);
  return {
    id: r.id,
    status,
    fromKid: r.fromUser,
    toKid: r.toUser,
    fromMom: r.fromMom,
    toMom: r.toMom,
    note: r.note,
    createdAt: r.createdAt.toISOString(),
    conversationId: r.conversation?.id ?? null,
  };
}
