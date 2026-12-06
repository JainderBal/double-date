import { Injectable, Logger } from '@nestjs/common';
import { AboutHerAnswer, type AboutHerView, type AskSent } from '@dd/shared';
import { LlmClient, type ChatMessage } from '../../clients/llm.client';
import { NotFoundError } from '../../common/domain-errors';
import { MutualsService } from '../mutuals/mutuals.service';
import { NetworkService } from '../network/network.service';
import { ABOUT_HER_SYSTEM } from '../onboarding/prompts';
import { CandidateRepository, type MomWithProfile } from './candidate.repository';
import { describe, phrasesFor } from './facts';

const STOP = new Set(['does', 'she', 'her', 'hers', 'is', 'like', 'likes', 'love', 'loves', 'enjoy', 'enjoys', 'into', 'the', 'and',
  'what', 'how', 'would', 'can', 'could', 'will', 'about', 'with', 'any', 'kind', 'ever', 'have', 'has', 'going', 'doing', 'tell', 'more',
  // Verbs that start interest phrases ("Plays cards") would match anything else she plays, so they don't count.
  'play', 'plays', 'playing', 'go', 'goes', 'watch', 'watches', 'shop', 'shops', 'visit', 'visits', 'do', 'get', 'out']);

/**
 * "Ask about her": a kid chats with the agent about another kid's mom before setting them up. The agent answers
 * from her profile and what kids have told it; when it doesn't know, it offers to ask her kid, and that answer
 * becomes a fact for everyone after.
 */
@Injectable()
export class AboutHerService {
  private readonly log = new Logger(AboutHerService.name);

  constructor(
    private readonly candidates: CandidateRepository,
    private readonly mutuals: MutualsService,
    private readonly llm: LlmClient,
    private readonly network: NetworkService,
  ) {}

  async answer(userId: string, momId: string, question: string, history: ChatMessage[]): Promise<AboutHerView> {
    const { me, her } = await this.load(userId, momId);
    const kidName = her.kid.name.split(' ')[0];
    try {
      const facts = { her: describe(her), herKid: kidName, askersMom: me ? describe(me) : null, chatSoFar: history, question };
      const out = await this.llm.parse(AboutHerAnswer, ABOUT_HER_SYSTEM, [{ role: 'user', content: JSON.stringify(facts) }]);
      return { answer: out.answer, known: out.known, askKid: out.followUp && !out.known ? { ...out.followUp, kidName } : null, source: 'ai' };
    } catch (err) {
      this.log.warn(`about-her fell back to keywords: ${err}`);
      return keywordAnswer(her, kidName, question);
    }
  }

  /** Sends her kid the question the agent couldn't answer. Null when someone already asked about it. */
  async askKid(userId: string, momId: string, topic: string, question: string): Promise<AskSent | null> {
    const { me, her } = await this.load(userId, momId);
    if (!me) throw new NotFoundError('mom');
    return this.network.askAround(
      { userId, momId: me.id }, `About ${her.firstName}: ${question}`, { topic, question },
      [{ id: her.id, kidId: her.kid.id, kidName: her.kid.name }],
    );
  }

  /** Only moms in your network (your mutuals and theirs) can be asked about. */
  private async load(userId: string, momId: string) {
    const [her, me, network] = await Promise.all([
      this.candidates.momWithProfile(momId), this.candidates.momByKid(userId), this.mutuals.networkOf(userId),
    ]);
    if (!her || her.status !== 'complete' || !network.has(her.kidId)) throw new NotFoundError('mom');
    return { me, her };
  }
}

/** Stand-in when the AI is unreachable: look for the question's words in what we know about her. */
/** Questions a yes answers: "Does she…", "Is she…". */
const YES_NO = /^(does|do|did|is|are|was|would|will|can|could|has|have)\b/;
const lowerFirst = (t: string) => t.charAt(0).toLowerCase() + t.slice(1);
/** "a", "a and b", "a, b and c". */
const listOf = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);

export function keywordAnswer(her: MomWithProfile, kidName: string, question: string): AboutHerView {
  const q = question.toLowerCase();
  if (/\b(tell me|who is|about her|what is she like|describe)\b/.test(q) || q.split(/\s+/).length <= 2) {
    return { answer: her.profile?.summary || `${her.firstName} is ${kidName}'s mom.`, known: true, askKid: null, source: 'keywords' };
  }
  const words = q.split(/[^a-z]+/).filter((w) => w.length > 2 && !STOP.has(w));
  const yes = her.questionsAbout.filter((f) => f.answer === 'yes').map((f) => `${f.ask.topic}${f.detail ? ` (${f.detail})` : ''}`);
  const no = her.questionsAbout.filter((f) => f.answer === 'no').map((f) => f.ask.topic);
  const stem = (w: string) => w.replace(/(ing|es|s)$/, '');
  const hit = (line: string) => words.some((w) => line.toLowerCase().includes(stem(w)));
  const phrases = phrasesFor(her);
  // "When is she free?" gets her free times, not a yes.
  if (/\b(when|free|available|time|times|schedule)\b/.test(q)) {
    const free = phrases.filter((p) => p.startsWith('Free ')).map((p) => p.slice(5));
    if (free.length) return { answer: `She's usually free ${listOf(free)}.`, known: true, askKid: null, source: 'keywords' };
  }
  // "What does she do for fun?" gets what she's into.
  if (/\b(fun|hobbies|hobby|interests|free time|weekends?)\b|\bwhat does she (like|love|enjoy)\b/.test(q)) {
    const into = phrases.filter((p) => !/^(Speaks|Free|From) /.test(p));
    if (into.length) return { answer: `From what I know: ${listOf(into.slice(0, 4).map(lowerFirst))}.`, known: true, askKid: null, source: 'keywords' };
  }
  const fits = [...phrases, ...yes].filter(hit);
  if (fits.length) {
    const lead = YES_NO.test(q) ? 'Yes! ' : '';
    return { answer: `${lead}From what I know: ${listOf(fits.slice(0, 3).map(lowerFirst))}.`, known: true, askKid: null, source: 'keywords' };
  }
  const nope = no.filter(hit);
  if (nope.length) return { answer: `${kidName} told me she isn't into ${nope[0]}.`, known: true, askKid: null, source: 'keywords' };

  const phrase = q.replace(/[?.!]+$/, '').replace(new RegExp(`\\b${her.firstName.toLowerCase()}\\b`, 'g'), 'she');
  const topic = phrase.replace(/^(does|is|would|can|will|has)\s+she\s+(like|love|enjoy|into|ever|have|go to)?\s*/, '').slice(0, 60) || phrase.slice(0, 60);
  const toKid = phrase.replace(/\bshe\b/g, 'your mom').replace(/\bher\b/g, 'your mom');
  return {
    answer: `I don't know that about ${her.firstName} yet. Want me to ask ${kidName}?`,
    known: false,
    askKid: { topic, question: toKid.charAt(0).toUpperCase() + toKid.slice(1) + '?', kidName },
    source: 'keywords',
  };
}
