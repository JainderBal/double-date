import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../common/prisma.service';
import type { Tx } from '../../common/tx.runner';
import { messageInclude } from './message.repository';

@Injectable()
export class ConversationRepository {
  constructor(private readonly db: PrismaService) {}

  create(requestId: string, memberIds: string[], tx: Tx = this.db) {
    return tx.conversation.create({
      data: { requestId, members: { create: memberIds.map((userId) => ({ userId })) } },
    });
  }

  async isMember(conversationId: string, userId: string) {
    return (await this.db.conversationMember.count({ where: { conversationId, userId } })) > 0;
  }

  async idsFor(userId: string): Promise<string[]> {
    const rows = await this.db.conversationMember.findMany({ where: { userId }, select: { conversationId: true } });
    return rows.map((r) => r.conversationId);
  }

  listFor(userId: string) {
    return this.db.conversation.findMany({
      where: { members: { some: { userId } } },
      orderBy: { createdAt: 'desc' },
      include: {
        members: { where: { userId }, select: { lastReadAt: true } },
        request: {
          select: {
            fromUser: { select: { id: true, name: true } },
            toUser: { select: { id: true, name: true } },
            fromMom: { select: { id: true, firstName: true } },
            toMom: { select: { id: true, firstName: true } },
          },
        },
        messages: { orderBy: { createdAt: 'desc' }, take: 1, include: messageInclude },
      },
    });
  }

  countUnread(conversationId: string, userId: string, since: Date) {
    return this.db.message.count({
      where: { conversationId, createdAt: { gt: since }, NOT: { senderId: userId } },
    });
  }

  markRead(conversationId: string, userId: string) {
    return this.db.conversationMember.update({
      where: { conversationId_userId: { conversationId, userId } },
      data: { lastReadAt: new Date() },
    });
  }
}

export type ConversationRow = Awaited<ReturnType<ConversationRepository['listFor']>>[number];
