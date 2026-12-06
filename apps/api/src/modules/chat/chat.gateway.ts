import { Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import {
  ConnectedSocket, MessageBody, OnGatewayConnection, SubscribeMessage, WebSocketGateway, WebSocketServer,
} from '@nestjs/websockets';
import { SendMessageBody, WS, type MeetupView } from '@dd/shared';
import type { Server, Socket } from 'socket.io';
import { SupabaseAuthClient } from '../../clients/supabase-auth.client';
import { webOrigins } from '../../common/config';
import { DomainError } from '../../common/domain-errors';
import type { AskCreatedEvent, QuestionAnsweredEvent } from '../network/network.service';
import type { RequestAcceptedEvent, RequestCreatedEvent } from '../requests/requests.service';
import { ChatService, type ChatMessageEvent } from './chat.service';

/** Socket.IO in, ChatService call, broadcast out. Rooms: user:<id> and conv:<id>. */
@WebSocketGateway({ cors: { origin: webOrigins(), credentials: true } })
export class ChatGateway implements OnGatewayConnection {
  private readonly log = new Logger(ChatGateway.name);
  @WebSocketServer() server!: Server;

  constructor(
    private readonly auth: SupabaseAuthClient,
    private readonly chat: ChatService,
  ) {}

  async handleConnection(socket: Socket) {
    const token = typeof socket.handshake.auth?.token === 'string' ? socket.handshake.auth.token : '';
    const user = token ? await this.auth.verify(token) : null;
    if (!user) {
      socket.disconnect(true);
      return;
    }
    socket.data.userId = user.id;
    const conversations = await this.chat.conversationIdsFor(user.id);
    await socket.join([`user:${user.id}`, ...conversations.map((id) => `conv:${id}`)]);
  }

  @SubscribeMessage(WS.messageSend)
  async onSend(@ConnectedSocket() socket: Socket, @MessageBody() raw: unknown) {
    const userId = socket.data.userId as string | undefined;
    if (!userId) return { error: 'unauthorized' };
    const parsed = SendMessageBody.safeParse(raw);
    if (!parsed.success) return { error: 'invalid message' };
    try {
      const message = await this.chat.send(userId, parsed.data.conversationId, parsed.data.body);
      this.server.to(`conv:${message.conversationId}`).emit(WS.messageNew, { ...message, clientId: parsed.data.clientId });
      return { ok: true, id: message.id };
    } catch (err) {
      if (!(err instanceof DomainError)) this.log.error(err);
      return { error: err instanceof DomainError ? err.message : 'could not send' };
    }
  }

  @OnEvent('request.created')
  onRequestCreated(e: RequestCreatedEvent) {
    this.server.to(`user:${e.toUserId}`).emit(WS.requestNew, { requestId: e.requestId });
  }

  @OnEvent('request.accepted')
  onRequestAccepted(e: RequestAcceptedEvent) {
    for (const userId of e.userIds) {
      this.server.in(`user:${userId}`).socketsJoin(`conv:${e.conversationId}`);
      this.server.to(`user:${userId}`).emit(WS.conversationNew, { conversationId: e.conversationId });
    }
  }

  @OnEvent('ask.created')
  onAskCreated(e: AskCreatedEvent) {
    for (const kidId of e.kidIds) this.server.to(`user:${kidId}`).emit(WS.questionNew, {});
  }

  @OnEvent('question.answered')
  onQuestionAnswered(e: QuestionAnsweredEvent) {
    this.server.to(`user:${e.askerId}`).emit(WS.questionAnswered, e.update);
  }

  @OnEvent('chat.message')
  onChatMessage(e: ChatMessageEvent) {
    this.server.to(`conv:${e.message.conversationId}`).emit(WS.messageNew, e.message);
  }

  @OnEvent('meetup.updated')
  onMeetupUpdated(meetup: MeetupView) {
    this.server.to(`conv:${meetup.conversationId}`).emit(WS.meetupUpdated, meetup);
  }
}
