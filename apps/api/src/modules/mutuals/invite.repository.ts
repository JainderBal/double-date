import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../common/prisma.service';
import type { Tx } from '../../common/tx.runner';

@Injectable()
export class InviteRepository {
  constructor(private readonly db: PrismaService) {}

  create(code: string, inviterId: string, expiresAt: Date) {
    return this.db.invite.create({ data: { code, inviterId, expiresAt } });
  }

  findByCode(code: string) {
    return this.db.invite.findUnique({ where: { code } });
  }

  markUsed(code: string, usedById: string, tx: Tx = this.db) {
    return tx.invite.update({ where: { code }, data: { usedById } });
  }
}
