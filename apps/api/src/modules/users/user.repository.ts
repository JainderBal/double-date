import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../common/prisma.service';

@Injectable()
export class UserRepository {
  constructor(private readonly db: PrismaService) {}

  /** Creates the row on first sign-in; later calls just read it. */
  ensure(id: string, name: string) {
    return this.db.user.upsert({
      where: { id },
      create: { id, name },
      update: {},
      include: { mom: true },
    });
  }

  rename(id: string, name: string) {
    return this.db.user.update({ where: { id }, data: { name }, include: { mom: true } });
  }
}
