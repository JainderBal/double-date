import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../common/prisma.service';
import type { Tx } from '../../common/tx.runner';

const ordered = (a: string, b: string) => (a < b ? { userAId: a, userBId: b } : { userAId: b, userBId: a });

@Injectable()
export class MutualRepository {
  constructor(private readonly db: PrismaService) {}

  async create(a: string, b: string, tx: Tx = this.db) {
    await tx.mutual.upsert({
      where: { userAId_userBId: ordered(a, b) },
      create: ordered(a, b),
      update: {},
    });
  }

  async exists(a: string, b: string) {
    return (await this.db.mutual.count({ where: ordered(a, b) })) > 0;
  }

  async idsFor(userId: string): Promise<string[]> {
    const rows = await this.db.mutual.findMany({
      where: { OR: [{ userAId: userId }, { userBId: userId }] },
      select: { userAId: true, userBId: true },
    });
    return rows.map((r) => (r.userAId === userId ? r.userBId : r.userAId));
  }

  /** Every mutual pair that touches any of these kids. */
  pairsTouching(ids: string[]) {
    return this.db.mutual.findMany({
      where: { OR: [{ userAId: { in: ids } }, { userBId: { in: ids } }] },
      select: { userAId: true, userBId: true },
    });
  }

  names(ids: string[]) {
    return this.db.user.findMany({ where: { id: { in: ids } }, select: { id: true, name: true } });
  }

  /** Country and community of these kids' moms, for avatars. */
  momCultures(kidIds: string[]) {
    return this.db.mom.findMany({
      where: { kidId: { in: kidIds } },
      select: { id: true, kidId: true, country: true, community: true, kid: { select: { photoUrl: true } } },
    });
  }

  usersWithMoms(ids: string[]) {
    return this.db.user.findMany({
      where: { id: { in: ids } },
      select: { id: true, name: true, mom: { select: { firstName: true } } },
      orderBy: { name: 'asc' },
    });
  }
}
