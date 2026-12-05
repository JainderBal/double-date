import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../common/prisma.service';
import type { Tx } from '../../common/tx.runner';

const view = {
  fromUser: { select: { id: true, name: true } },
  toUser: { select: { id: true, name: true } },
  fromMom: { select: { id: true, firstName: true } },
  toMom: { select: { id: true, firstName: true } },
  conversation: { select: { id: true } },
} as const;

@Injectable()
export class RequestRepository {
  constructor(private readonly db: PrismaService) {}

  momByKid(kidId: string) {
    return this.db.mom.findUnique({ where: { kidId } });
  }

  momById(id: string) {
    return this.db.mom.findUnique({ where: { id } });
  }

  findById(id: string) {
    return this.db.matchRequest.findUnique({ where: { id }, include: view });
  }

  findPendingBetween(momA: string, momB: string) {
    return this.db.matchRequest.findFirst({
      where: {
        status: 'pending',
        OR: [{ fromMomId: momA, toMomId: momB }, { fromMomId: momB, toMomId: momA }],
      },
    });
  }

  create(data: { fromUserId: string; toUserId: string; fromMomId: string; toMomId: string; note?: string }) {
    return this.db.matchRequest.create({ data, include: view });
  }

  listFor(userId: string, box: 'in' | 'out') {
    return this.db.matchRequest.findMany({
      where: box === 'in' ? { toUserId: userId } : { fromUserId: userId },
      orderBy: { createdAt: 'desc' },
      take: 50,
      include: view,
    });
  }

  markAccepted(id: string, tx: Tx = this.db) {
    return tx.matchRequest.update({
      where: { id, status: 'pending' },
      data: { status: 'accepted', respondedAt: new Date() },
    });
  }

  markDeclined(id: string, tx: Tx = this.db) {
    return tx.matchRequest.update({
      where: { id, status: 'pending' },
      data: { status: 'declined', respondedAt: new Date() },
      include: view,
    });
  }
}

export type RequestWithView = NonNullable<Awaited<ReturnType<RequestRepository['findById']>>>;
