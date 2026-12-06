import { Injectable } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { PrismaService } from '../../common/prisma.service';

const withActivity = { activity: true } as const;

@Injectable()
export class MeetupRepository {
  constructor(private readonly db: PrismaService) {}

  /** Both moms' profiles for a conversation, through the request that opened it. */
  contextFor(conversationId: string) {
    return this.db.conversation.findUnique({
      where: { id: conversationId },
      include: {
        request: {
          include: {
            fromMom: { include: { profile: true } },
            toMom: { include: { profile: true } },
          },
        },
      },
    });
  }

  create(data: {
    conversationId: string; activitySlug: string; place: string; startsAt: Date; endsAt: Date; proposedById: string;
  }) {
    return this.db.meetup.create({ data, include: withActivity });
  }

  findById(id: string) {
    return this.db.meetup.findUnique({ where: { id }, include: withActivity });
  }

  update(id: string, data: { status?: string; outcome?: Prisma.InputJsonValue }) {
    return this.db.meetup.update({ where: { id }, data, include: withActivity });
  }

  upcomingFor(userId: string, from: Date, to: Date) {
    return this.db.meetup.findMany({
      where: {
        status: { in: ['proposed', 'confirmed'] },
        startsAt: { gte: from, lte: to },
        conversation: { members: { some: { userId } } },
      },
      orderBy: { startsAt: 'asc' },
      include: withActivity,
    });
  }
}
