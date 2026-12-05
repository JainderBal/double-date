import { Injectable } from '@nestjs/common';
import type { InterviewTopic } from '@dd/shared';
import { PrismaService } from '../../common/prisma.service';

@Injectable()
export class InterviewRepository {
  constructor(private readonly db: PrismaService) {}

  append(momId: string, role: 'user' | 'assistant', topic: InterviewTopic, content: string) {
    return this.db.interviewMessage.create({ data: { momId, role, topic, content } });
  }

  list(momId: string) {
    return this.db.interviewMessage.findMany({ where: { momId }, orderBy: { createdAt: 'asc' } });
  }
}
