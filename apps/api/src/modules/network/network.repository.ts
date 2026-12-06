import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../common/prisma.service';

const name = { select: { name: true } } as const;
const firstName = { select: { id: true, firstName: true } } as const;

/** Asks and the questions they send to other kids. The only file here that touches Prisma. */
@Injectable()
export class NetworkRepository {
  constructor(private readonly db: PrismaService) {}

  /** Moms among `momIds` someone has already asked about this topic, answered or not. */
  async alreadyAsked(momIds: string[], topic: string): Promise<Set<string>> {
    const rows = await this.db.askQuestion.findMany({
      where: { momId: { in: momIds }, ask: { topic: { equals: topic, mode: 'insensitive' } } },
      select: { momId: true },
    });
    return new Set(rows.map((r) => r.momId));
  }

  createAsk(
    ask: { askerId: string; momId: string; prompt: string; topic: string; question: string },
    targets: { momId: string; kidId: string }[],
  ) {
    return this.db.ask.create({ data: { ...ask, questions: { create: targets } } });
  }

  pendingFor(kidId: string) {
    return this.db.askQuestion.findMany({
      where: { kidId, answer: null },
      orderBy: { createdAt: 'asc' },
      include: { mom: firstName, ask: { include: { asker: name, mom: firstName } } },
    });
  }

  questionFor(id: string, kidId: string) {
    return this.db.askQuestion.findFirst({
      where: { id, kidId },
      include: { mom: firstName, kid: { select: { id: true, name: true } }, ask: { select: { askerId: true, topic: true } } },
    });
  }

  answer(id: string, answer: string, detail: string) {
    return this.db.askQuestion.update({ where: { id }, data: { answer, detail, answeredAt: new Date() } });
  }

  updatesFor(askerId: string, since: Date) {
    return this.db.askQuestion.findMany({
      where: { ask: { askerId }, answer: { not: null }, answeredAt: { gte: since } },
      orderBy: { answeredAt: 'desc' },
      include: { mom: firstName, kid: { select: { id: true, name: true } }, ask: { select: { topic: true } } },
    });
  }

  momOf(kidId: string) {
    return this.db.mom.findFirst({ where: { kidId, status: 'complete' }, select: { id: true } });
  }

  /** Recent asks by these kids, newest first, with the topic and question to reuse. */
  recentAsksBy(askerIds: string[], take: number) {
    return this.db.ask.findMany({
      where: { askerId: { in: askerIds } },
      orderBy: { createdAt: 'desc' },
      take,
      select: { id: true, topic: true },
    });
  }

  /** Every topic this mom has already been asked about, in lower case. */
  async topicsAskedAbout(momId: string): Promise<Set<string>> {
    const rows = await this.db.askQuestion.findMany({ where: { momId }, select: { ask: { select: { topic: true } } } });
    return new Set(rows.map((r) => r.ask.topic.toLowerCase()));
  }

  addQuestions(rows: { askId: string; momId: string; kidId: string }[]) {
    return this.db.askQuestion.createMany({ data: rows, skipDuplicates: true });
  }

  markSeen(askerId: string) {
    return this.db.askQuestion.updateMany({
      where: { ask: { askerId }, answer: { not: null }, seenAt: null },
      data: { seenAt: new Date() },
    });
  }
}

export type AnsweredQuestion = Awaited<ReturnType<NetworkRepository['updatesFor']>>[number];
