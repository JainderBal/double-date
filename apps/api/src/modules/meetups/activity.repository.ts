import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../common/prisma.service';

@Injectable()
export class ActivityRepository {
  constructor(private readonly db: PrismaService) {}

  all() {
    return this.db.activity.findMany();
  }

  bySlug(slug: string) {
    return this.db.activity.findUnique({ where: { slug } });
  }
}
