import { Injectable } from '@nestjs/common';
import type { CreateMomData, InterviewTopic, MomProfileT } from '@dd/shared';
import { PrismaService } from '../../common/prisma.service';
import type { Tx } from '../../common/tx.runner';

@Injectable()
export class MomRepository {
  constructor(private readonly db: PrismaService) {}

  create(kidId: string, data: CreateMomData & { lat: number | null; lng: number | null }) {
    return this.db.mom.create({ data: { kidId, ...data } });
  }

  findById(id: string) {
    return this.db.mom.findUnique({ where: { id } });
  }

  findByKid(kidId: string) {
    return this.db.mom.findUnique({ where: { kidId } });
  }

  zipCentroid(zip: string) {
    return this.db.zipCentroid.findUnique({ where: { zip } });
  }

  setTopic(id: string, topic: InterviewTopic) {
    return this.db.mom.update({ where: { id }, data: { interviewTopic: topic } });
  }

  async saveProfile(id: string, profile: MomProfileT, tx: Tx = this.db) {
    const data = { ...profile, freeWindows: profile.freeWindows, extractedAt: new Date() };
    await tx.momProfile.upsert({ where: { momId: id }, create: { momId: id, ...data }, update: data });
    await tx.mom.update({ where: { id }, data: { status: 'complete', interviewTopic: 'done' } });
  }

  /** Removes her profile, transcript, scores and requests (cascades). */
  delete(id: string) {
    return this.db.mom.delete({ where: { id } });
  }
}
