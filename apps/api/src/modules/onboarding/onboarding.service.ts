import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import {
  countryName, InterviewTurn, MomProfile, nextTopic, parseWindows,
  type CreateMomData, type InterviewReply, type InterviewTopic, type InterviewView, type MomSummary,
} from '@dd/shared';
import { ClaudeClient, type ChatMessage } from '../../clients/claude.client';
import { ConflictError, ForbiddenError, NotFoundError } from '../../common/domain-errors';
import { InterviewRepository } from './interview.repository';
import { MomRepository } from './mom.repository';
import { extractionSystem, FIRST_QUESTION, interviewSystem, OPENING_USER_TURN } from './prompts';

type MomRow = NonNullable<Awaited<ReturnType<MomRepository['findById']>>>;

export interface ProfileCompletedEvent {
  momId: string;
}

@Injectable()
export class OnboardingService {
  constructor(
    private readonly moms: MomRepository,
    private readonly interview: InterviewRepository,
    private readonly claude: ClaudeClient,
    private readonly events: EventEmitter2,
  ) {}

  async createMom(userId: string, body: CreateMomData): Promise<InterviewReply> {
    if (await this.moms.findByKid(userId)) throw new ConflictError('you already added your mom');
    const centroid = await this.moms.zipCentroid(body.zip);
    const mom = await this.moms.create(userId, { ...body, lat: centroid?.lat ?? null, lng: centroid?.lng ?? null });
    await this.interview.append(mom.id, 'assistant', 'personality', FIRST_QUESTION);
    return { momId: mom.id, reply: FIRST_QUESTION, topic: 'personality', done: false };
  }

  async transcript(userId: string, momId: string): Promise<InterviewView> {
    const mom = await this.ownedMom(userId, momId);
    const rows = await this.interview.list(mom.id);
    const topic = mom.interviewTopic as InterviewTopic;
    return {
      momId: mom.id,
      topic,
      done: topic === 'done',
      messages: rows.map((r) => ({ role: r.role as 'user' | 'assistant', content: r.content })),
    };
  }

  async answer(userId: string, momId: string, text: string): Promise<InterviewReply> {
    const mom = await this.ownedMom(userId, momId);
    const topic = mom.interviewTopic as InterviewTopic;
    if (topic === 'done') throw new ConflictError('the interview is already finished');

    await this.interview.append(mom.id, 'user', topic, text);
    const history = await this.interview.list(mom.id);
    const turn = await this.claude.parse(
      InterviewTurn,
      interviewSystem(topic, selectionsOf(mom)),
      toClaudeMessages(history),
      'low',
    );

    const next = turn.topicDone ? nextTopic(topic) : topic;
    await this.interview.append(mom.id, 'assistant', next, turn.reply);
    if (next !== topic) await this.moms.setTopic(mom.id, next);
    return { momId: mom.id, reply: turn.reply, topic: next, done: next === 'done' };
  }

  async finish(userId: string, momId: string): Promise<MomSummary> {
    const mom = await this.ownedMom(userId, momId);
    if (mom.interviewTopic !== 'done' && mom.status !== 'complete') {
      throw new ConflictError('answer all three topics first');
    }
    const history = await this.interview.list(mom.id);
    const transcript = history.map((m) => `${m.role === 'user' ? 'Kid' : 'Interviewer'}: ${m.content}`).join('\n');
    const profile = await this.claude.parse(
      MomProfile,
      extractionSystem(selectionsOf(mom)),
      [{ role: 'user', content: transcript }],
      'medium',
    );
    await this.moms.saveProfile(mom.id, { ...profile, freeWindows: parseWindows(profile.freeWindows) });

    const event: ProfileCompletedEvent = { momId: mom.id };
    this.events.emit('profile.completed', event);
    return { id: mom.id, firstName: mom.firstName, status: 'complete', topic: 'done' };
  }

  async deleteMom(userId: string, momId: string): Promise<{ deleted: true }> {
    const mom = await this.ownedMom(userId, momId);
    await this.moms.delete(mom.id);
    return { deleted: true };
  }

  private async ownedMom(userId: string, momId: string): Promise<MomRow> {
    const mom = await this.moms.findById(momId);
    if (!mom) throw new NotFoundError('mom');
    if (mom.kidId !== userId) throw new ForbiddenError("that isn't your mom's profile");
    return mom;
  }
}

function selectionsOf(mom: MomRow): string {
  const langs = [mom.firstLanguage, ...mom.otherLanguages].join(', ');
  const community = mom.community ? `, ${mom.community} community` : '';
  return `${mom.firstName}, from ${countryName(mom.country)}${community}; speaks ${langs}; English: ${mom.englishLevel}`;
}

/** Starts with a user turn and merges repeats (left behind if a Claude call failed mid-turn). */
function toClaudeMessages(rows: { role: string; content: string }[]): ChatMessage[] {
  const out: ChatMessage[] = [{ role: 'user', content: OPENING_USER_TURN }];
  for (const r of rows) {
    const role = r.role === 'user' ? 'user' : 'assistant';
    const last = out[out.length - 1];
    if (last.role === role) last.content += `\n\n${r.content}`;
    else out.push({ role, content: r.content });
  }
  return out;
}
