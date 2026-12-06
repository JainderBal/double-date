import { Injectable } from '@nestjs/common';
import type { Breakdown } from '@dd/shared';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../common/prisma.service';
import { answeredFacts } from './facts';

export interface ScoreRow {
  momAId: string;
  momBId: string;
  score: number;
  breakdown: Breakdown;
}

const mom = Prisma.validator<Prisma.MomDefaultArgs>()({
  include: { profile: true, kid: { select: { id: true, name: true } }, questionsAbout: answeredFacts },
});

export const orderPair = (x: string, y: string) => (x < y ? { momAId: x, momBId: y } : { momAId: y, momBId: x });

@Injectable()
export class MatchScoreRepository {
  constructor(private readonly db: PrismaService) {}

  /** Writes new scores; a changed score clears the old reason so the AI rewrites it. */
  async upsertMany(rows: ScoreRow[]) {
    await this.db.$transaction(
      rows.map((r) =>
        this.db.matchScore.upsert({
          where: { momAId_momBId: { momAId: r.momAId, momBId: r.momBId } },
          create: { ...r, breakdown: { ...r.breakdown } },
          update: { score: r.score, breakdown: { ...r.breakdown }, reason: null },
        }),
      ),
    );
  }

  pageFor(momId: string, take: number, skip: number) {
    return this.db.matchScore.findMany({
      where: { OR: [{ momAId: momId }, { momBId: momId }] },
      orderBy: [{ score: 'desc' }, { computedAt: 'desc' }],
      take,
      skip,
      include: { momA: mom, momB: mom },
    });
  }

  setReason(momAId: string, momBId: string, reason: string) {
    return this.db.matchScore.update({ where: { momAId_momBId: { momAId, momBId } }, data: { reason } });
  }
}

export type ScoreWithMoms = Awaited<ReturnType<MatchScoreRepository['pageFor']>>[number];
