import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../common/prisma.service';
import type { Tx } from '../../common/tx.runner';

export const messageInclude = { meetup: { include: { activity: true } } } as const;

export interface NewMessage {
  conversationId: string;
  senderId: string | null;
  kind: 'text' | 'meetup' | 'system';
  body: string;
  meetupId?: string;
}

@Injectable()
export class MessageRepository {
  constructor(private readonly db: PrismaService) {}

  create(data: NewMessage, tx: Tx = this.db) {
    return tx.message.create({ data, include: messageInclude });
  }

  async history(conversationId: string, before: Date | undefined, take: number) {
    const rows = await this.db.message.findMany({
      where: { conversationId, ...(before ? { createdAt: { lt: before } } : {}) },
      orderBy: { createdAt: 'desc' },
      take,
      include: messageInclude,
    });
    return rows.reverse();
  }
}

export type MessageRow = Awaited<ReturnType<MessageRepository['create']>>;
