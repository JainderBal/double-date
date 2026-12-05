import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../common/prisma.service';

const withProfile = { profile: true, kid: { select: { id: true, name: true } } } as const;

/** Read-only queries Matching needs about moms and requests. */
@Injectable()
export class CandidateRepository {
  constructor(private readonly db: PrismaService) {}

  momWithProfile(id: string) {
    return this.db.mom.findUnique({ where: { id }, include: withProfile });
  }

  momByKid(kidId: string) {
    return this.db.mom.findUnique({ where: { kidId }, include: withProfile });
  }

  completeMomsOfKids(kidIds: string[]) {
    return this.db.mom.findMany({
      where: { kidId: { in: kidIds }, status: 'complete' },
      include: withProfile,
    });
  }

  /** Moms with a request involving `momId` in the given statuses, since `since`. */
  async momsWithRequests(momId: string, statuses: string[], since?: Date): Promise<Set<string>> {
    const rows = await this.db.matchRequest.findMany({
      where: {
        status: { in: statuses },
        OR: [{ fromMomId: momId }, { toMomId: momId }],
        ...(since ? { respondedAt: { gte: since } } : {}),
      },
      select: { fromMomId: true, toMomId: true },
    });
    return new Set(rows.map((r) => (r.fromMomId === momId ? r.toMomId : r.fromMomId)));
  }
}

export type MomWithProfile = NonNullable<Awaited<ReturnType<CandidateRepository['momWithProfile']>>>;
