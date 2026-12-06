import { Prisma } from '@prisma/client';
import { countryName, parseWindows, tagLabel } from '@dd/shared';
import type { MomWithProfile } from './candidate.repository';

/** Answers other kids gave the agent about a mom ("salsa dancing: yes"). They travel with her profile. */
export const answeredFacts = Prisma.validator<Prisma.Mom$questionsAboutArgs>()({
  where: { answer: { in: ['yes', 'no'] } },
  orderBy: { answeredAt: 'desc' },
  take: 20,
  select: { answer: true, detail: true, ask: { select: { topic: true } } },
});

const HOBBY_PHRASE: Record<string, string> = {
  cooking: 'Loves to cook', gardening: 'Into gardening', walking: 'Someone to walk with', k_dramas: 'Watches K-dramas',
  bollywood: 'Loves Bollywood', telenovelas: 'Watches telenovelas', reality_tv: 'Into reality TV', sewing: 'Likes to sew',
  dancing: 'Loves to dance', prayer_group: 'Goes to a prayer group', card_games: 'Plays cards', deal_hunting: 'Loves a good deal',
};
const PLACE_PHRASE: Record<string, string> = {
  costco: 'Does Costco runs', asian_grocery: 'Shops at Asian groceries', indian_grocery: 'Shops at Indian groceries',
  latin_grocery: 'Shops at Latin groceries', farmers_market: 'Goes to the farmers market', mall_walk: 'Walks at the mall',
  park_loop: 'Walks the park loop', garden_center: 'Visits garden centers', temple_church_gurdwara: 'Goes to temple or gurdwara',
  fabric_store: 'Shops for fabric',
};
const DAY_NAME: Record<string, string> = { mon: 'Monday', tue: 'Tuesday', wed: 'Wednesday', thu: 'Thursday', fri: 'Friday', sat: 'Saturday', sun: 'Sunday' };
const title = (s: string) => s.replace(/\b\w/g, (c) => c.toUpperCase());

/** Mom facts the matchmaker shares, in the form the AI and the keyword fallback both read. */
export function describe(m: MomWithProfile) {
  return {
    firstName: m.firstName,
    languages: [m.firstLanguage, ...m.otherLanguages],
    from: countryName(m.country),
    community: m.community,
    summary: m.profile?.summary,
    interests: phrasesFor(m),
    freeTimes: parseWindows(m.profile?.freeWindows),
    fromFriends: m.questionsAbout.map((q) => `${q.ask.topic}: ${q.answer}${q.detail ? ` (${q.detail})` : ''}`),
  };
}

/** Plain phrases for what she's like: "Speaks Punjabi", "Does Costco runs", "Free Saturday mornings". */
export function phrasesFor(m: MomWithProfile): string[] {
  const p = m.profile;
  const langs = [m.firstLanguage, ...m.otherLanguages].filter((l) => l.toLowerCase() !== 'english').map((l) => `Speaks ${title(l)}`);
  const free = parseWindows(p?.freeWindows).map((w) => {
    const h = Number(w.start.slice(0, 2));
    return `Free ${DAY_NAME[w.day]} ${h < 12 ? 'mornings' : h < 17 ? 'afternoons' : 'evenings'}`;
  });
  const told = m.questionsAbout.filter((q) => q.answer === 'yes').map((q) => `Into ${q.ask.topic}`);
  return [...new Set([
    ...langs,
    ...(p?.hobbies ?? []).map((h) => HOBBY_PHRASE[h] ?? `Into ${h.replace(/_/g, ' ')}`),
    ...(p?.tagalongs ?? []).map((t) => PLACE_PHRASE[t] ?? tagLabel(t)),
    ...free,
    ...told,
    `From ${countryName(m.country)}`,
  ])];
}

const REFINE_MAX = 8;

/**
 * Things to add to an ask, from what the moms in the pool are like. A phrase that fits some of them but not
 * all narrows the search, so those come first; ones already asked for are left out.
 */
export function refinements(criteria: string[], pool: MomWithProfile[]): string[] {
  const have = new Set(criteria.map((c) => c.toLowerCase()));
  const counts = new Map<string, number>();
  for (const m of pool) for (const p of phrasesFor(m)) counts.set(p, (counts.get(p) ?? 0) + 1);
  return [...counts]
    .filter(([p, n]) => !have.has(p.toLowerCase()) && (n < pool.length || pool.length < 3))
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, REFINE_MAX)
    .map(([p]) => p);
}
