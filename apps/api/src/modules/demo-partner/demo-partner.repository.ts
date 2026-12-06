import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../common/prisma.service';

@Injectable()
export class DemoPartnerRepository {
  constructor(private readonly db: PrismaService) {}

  /** A conversation's two kids, their moms (with profiles), and the latest messages, oldest first. */
  async conversation(conversationId: string) {
    const conv = await this.db.conversation.findUnique({
      where: { id: conversationId },
      include: {
        request: {
          include: {
            fromUser: { select: { id: true, name: true } },
            toUser: { select: { id: true, name: true } },
            fromMom: { include: { profile: true } },
            toMom: { include: { profile: true } },
          },
        },
        messages: { orderBy: { createdAt: 'desc' }, take: 12 },
      },
    });
    if (!conv) return null;
    return { ...conv, messages: conv.messages.reverse() };
  }
}
