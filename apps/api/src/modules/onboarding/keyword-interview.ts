import {
  HOBBIES, PERSONALITY, TAGALONGS, TAGALONG_NAMES, tagLabel,
  type Day, type FreeWindowT, type Hobby, type MomProfileT, type Personality, type Tagalong, type Topic,
} from '@dd/shared';
import { FIRST_QUESTION } from './prompts';

// When the AI can't be reached (no key, outage), the interview still runs on a script and the profile is
// pulled from the kid's own words by keyword. Rougher than the AI, but a new mom can still finish and match.

type Row = { role: string; topic: string; content: string };

const QUESTIONS: Record<Topic, { first: string; followUp: string }> = {
  personality: {
    first: FIRST_QUESTION,
    followUp: 'Love that. What makes her laugh, or what is she like when friends come over?',
  },
  routine: {
    first: 'What does a normal week look like for her? Which days and times is she usually free, and which stores or places does she already go to?',
    followUp: 'Got it. Any regular spots, like a grocery store, a place of worship or a park she walks in?',
  },
  hobbies: {
    first: 'Last one: what does she love doing? Cooking, shows, gardening, cards, anything.',
    followUp: 'Anything else she enjoys, or used to love back home?',
  },
};
export const THANKS = "Thank you! That's everything I need to introduce her.";
const NEXT: Record<Topic, Topic | null> = { personality: 'routine', routine: 'hobbies', hobbies: null };

/** One scripted turn: a follow-up if the only answer so far is short, otherwise on to the next topic. */
export function scriptedTurn(topic: Topic, rows: Row[]): { reply: string; topicDone: boolean } {
  const answers = rows.filter((r) => r.role === 'user' && r.topic === topic);
  const last = answers[answers.length - 1]?.content ?? '';
  if (answers.length < 2 && last.trim().split(/\s+/).length < 15) {
    return { reply: QUESTIONS[topic].followUp, topicDone: false };
  }
  const next = NEXT[topic];
  return { reply: next ? QUESTIONS[next].first : THANKS, topicDone: true };
}

const PERSONALITY_WORDS: Record<Personality, RegExp> = {
  warm: /\b(warm|kind|sweet|loving|gentle)\b/,
  talkative: /\b(talk\w*|chatty|social|outgoing)\b/,
  quiet: /\b(quiet|shy|reserved|calm)\b/,
  funny: /\b(funny|laugh\w*|jok\w*|humou?r)\b/,
  organized: /\b(organi[sz]ed|neat|tidy|plans?|planner)\b/,
  spontaneous: /\b(spontaneous|adventurous)\b/,
  caring: /\b(caring|feeds?|feeding|takes care|generous|helps?)\b/,
  direct: /\b(direct|blunt|honest|strict)\b/,
  curious: /\b(curious|learn\w*|reads?|reading)\b/,
  homebody: /\b(homebody|stays? (at )?home|indoors)\b/,
};
const HOBBY_WORDS: Record<Hobby, RegExp> = {
  cooking: /\b(cook\w*|bak\w*|feeds?|feeding|recipes?)\b/,
  gardening: /\b(garden\w*|plants?)\b/,
  walking: /\b(walk\w*)\b/,
  k_dramas: /\b(k-?dramas?|korean (drama|show)s?)\b/,
  bollywood: /\b(bollywood|hindi (movies?|films?|songs?))\b/,
  telenovelas: /\b(telenovelas?|novelas?)\b/,
  reality_tv: /\b(reality (tv|shows?))\b/,
  sewing: /\b(sew\w*|knit\w*|stitch\w*|embroider\w*|crochet\w*)\b/,
  dancing: /\b(danc\w*|salsa|bhangra|garba)\b/,
  prayer_group: /\b(pray\w*|bible|satsang|path|kirtan|bhajan)\b/,
  card_games: /\b(cards?|mahjong|rummy|teen patti)\b/,
  deal_hunting: /\b(deals?|coupons?|sales?|bargain\w*)\b/,
};
const PLACE_WORDS: Record<Tagalong, RegExp> = {
  costco: /\bcostco\b/,
  asian_grocery: /\b(asian (grocery|market|store)|h ?mart|99 ranch|ranch 99)\b/,
  indian_grocery: /\b(indian (grocery|store|market)|patel brothers|desi store)\b/,
  latin_grocery: /\b(latin\w* (grocery|market|store)|mercado|carniceria)\b/,
  farmers_market: /\bfarmers'? market\b/,
  mall_walk: /\bmall\b/,
  park_loop: /\bpark\b/,
  garden_center: /\b(garden center|nursery|home depot)\b/,
  temple_church_gurdwara: /\b(temple|church|gurdwara|mosque|mandir|masjid)\b/,
  fabric_store: /\b(fabric|joann)\b/,
};
const DAY_WORDS: [RegExp, Day[]][] = [
  [/\bmon(day)?s?\b/, ['mon']], [/\btue(s|sday)?s?\b/, ['tue']], [/\bwed(nesday)?s?\b/, ['wed']],
  [/\bthu(rs|rsday)?s?\b/, ['thu']], [/\bfri(day)?s?\b/, ['fri']], [/\bsat(urday)?s?\b/, ['sat']],
  [/\bsun(day)?s?\b/, ['sun']], [/\bweekends?\b/, ['sat', 'sun']], [/\bweekdays?\b/, ['mon', 'tue', 'wed', 'thu', 'fri']],
  [/\b(every ?day|daily|every (morning|afternoon|evening))\b/, ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun']],
];
const TIME_WORDS: [RegExp, [string, string]][] = [
  [/\bmornings?\b/, ['09:00', '12:00']], [/\bafternoons?\b/, ['13:00', '16:00']], [/\bevenings?\b/, ['17:00', '20:00']],
];

const HOBBY_LABEL: Partial<Record<Hobby, string>> = { k_dramas: 'K-dramas', bollywood: 'Bollywood', reality_tv: 'reality TV' };

const pick = <T extends string>(text: string, words: Record<T, RegExp>, order: readonly T[]) => order.filter((k) => words[k].test(text));

/** A profile from the kid's answers only (the questions name example places, so they would skew it). */
export function keywordProfile(firstName: string, rows: Row[]): MomProfileT {
  const text = rows.filter((r) => r.role === 'user').map((r) => r.content).join('\n').toLowerCase();
  const personality = pick(text, PERSONALITY_WORDS, PERSONALITY);
  const hobbies = pick(text, HOBBY_WORDS, HOBBIES);
  const tagalongs = pick(text, PLACE_WORDS, TAGALONGS);

  const days = [...new Set(DAY_WORDS.filter(([re]) => re.test(text)).flatMap(([, d]) => d))];
  const times = TIME_WORDS.filter(([re]) => re.test(text)).map(([, t]) => t);
  const freeWindows: FreeWindowT[] = days.flatMap((day) =>
    (times.length ? times : [['10:00', '12:00'] as [string, string]]).map(([start, end]) => ({ day, start, end })),
  );

  const like = personality.length ? `${firstName} is ${listOf(personality.slice(0, 3))}` : `${firstName} is a joy to be around`;
  const loves = hobbies.length ? ` and loves ${listOf(hobbies.slice(0, 3).map((h) => HOBBY_LABEL[h] ?? tagLabel(h)))}.` : '.';
  const goes = tagalongs.length ? ` You'll often find her at the ${listOf(tagalongs.slice(0, 2).map((t) => TAGALONG_NAMES[t].replace(/ (run|event)$/, '').toLowerCase()))}.` : '';
  return { personality, hobbies, tagalongs, freeWindows, summary: `${like}${loves}${goes}` };
}

/** "a", "a and b", "a, b and c". */
function listOf(xs: string[]): string {
  return xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`;
}
