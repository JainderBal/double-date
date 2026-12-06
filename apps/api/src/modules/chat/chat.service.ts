import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import type { ConversationView, MessageView } from '@dd/shared';
import { ForbiddenError } from '../../common/domain-errors';
import type { Tx } from '../../common/tx.runner';
import { ConversationRepository } from './conversation.repository';
import { MessageRepository, type NewMessage } from './message.repository';
import { toMessageView } from './views';

export interface ChatMessageEvent {
  message: MessageView;
}

const OPENING = "You're connected! Tap Plan a tag-along for times that fit both moms' weeks.";

@Injectable()
export class ChatService {
  constructor(
    private readonly conversations: ConversationRepository,
    private readonly messages: MessageRepository,
    private readonly events: EventEmitter2,
  ) {}

  /** Called by RequestsService inside its accept transaction. */
  async openConversation(req: { id: string; fromUserId: string; toUserId: string }, tx: Tx): Promise<string> {
    const conversation = await this.conversations.create(req.id, [req.fromUserId, req.toUserId], tx);
    await this.messages.create({ conversationId: conversation.id, senderId: null, kind: 'system', body: OPENING }, tx);
    return conversation.id;
  }

  async assertMember(conversationId: string, userId: string): Promise<void> {
    if (!(await this.conversations.isMember(conversationId, userId))) {
      throw new ForbiddenError("you aren't in this conversation");
    }
  }

  conversationIdsFor(userId: string): Promise<string[]> {
    return this.conversations.idsFor(userId);
  }

  async listFor(userId: string): Promise<ConversationView[]> {
    const rows = await this.conversations.listFor(userId);
    return Promise.all(
      rows.map(async (c) => {
        const iSent = c.request.fromUser.id === userId;
        const lastReadAt = c.members[0]?.lastReadAt ?? new Date(0);
        return {
          id: c.id,
          otherKid: iSent ? c.request.toUser : c.request.fromUser,
          otherMom: iSent ? c.request.toMom : c.request.fromMom,
          myMom: iSent ? c.request.fromMom : c.request.toMom,
          lastMessage: c.messages[0] ? toMessageView(c.messages[0]) : null,
          unread: await this.conversations.countUnread(c.id, userId, lastReadAt),
        };
      }),
    );
  }

  async history(userId: string, conversationId: string, before?: Date): Promise<MessageView[]> {
    await this.assertMember(conversationId, userId);
    const rows = await this.messages.history(conversationId, before, 50);
    if (!before) await this.conversations.markRead(conversationId, userId);
    return rows.map(toMessageView);
  }

  async send(userId: string, conversationId: string, body: string): Promise<MessageView> {
    await this.assertMember(conversationId, userId);
    const view = toMessageView(await this.messages.create({ conversationId, senderId: userId, kind: 'text', body }));
    // The gateway broadcasts typed messages itself; this is for anyone else listening (the demo partner).
    const event: ChatMessageEvent = { message: view };
    this.events.emit('chat.sent', event);
    return view;
  }

  /** Posts a system or meetup card message and broadcasts it (used by MeetupsService). */
  async post(message: NewMessage): Promise<MessageView> {
    const view = toMessageView(await this.messages.create(message));
    const event: ChatMessageEvent = { message: view };
    this.events.emit('chat.message', event);
    return view;
  }
}
