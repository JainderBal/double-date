// Prints each sample mom's top matches among the other sample moms, using the real scoring code.
// Reads seed-data.ts directly, so it needs no database: `npm run db:score-matrix -w @dd/api`.
import { parseWindows } from '@dd/shared';
import { scorePair, sharedTags, withinReach, type ScoreInput } from '../src/modules/matching/scoring';
import { SAMPLES, ZIPS, type Sample } from './seed-data';

const TOP = Number(process.argv[2] ?? 3);

function toInput(s: Sample): ScoreInput {
  const z = ZIPS.find(([zip]) => zip === s.zip);
  return {
    firstLanguage: s.lang, otherLanguages: s.other, englishLevel: s.english, country: s.country,
    community: s.community, lat: z?.[1] ?? null, lng: z?.[2] ?? null, hobbies: s.hobbies,
    tagalongs: s.tagalongs, freeWindows: parseWindows(s.windows),
  };
}

const unmatched: string[] = [];
for (const a of SAMPLES) {
  const ranked = SAMPLES.filter((b) => b.n !== a.n && withinReach(toInput(a), toInput(b)))
    .map((b) => ({ b, ...scorePair(toInput(a), toInput(b)) }))
    .sort((x, y) => y.score - x.score)
    .slice(0, TOP);
  if (!ranked.length || ranked[0].score < 50) unmatched.push(a.mom);
  console.log(`\n#${a.n} ${a.mom} (${a.lang}, ${a.country}${a.community ? `, ${a.community}` : ''}, ${a.zip})`);
  for (const r of ranked) {
    const shared = sharedTags(toInput(a), toInput(r.b)).join(', ') || 'none';
    console.log(`   ${String(r.score).padStart(3)}  ${r.b.mom.padEnd(12)} shared: ${shared}`);
  }
}
console.log(`\n${SAMPLES.length} moms.` + (unmatched.length ? ` No match of 50+: ${unmatched.join(', ')}` : ' Everyone has a match of 50+.'));
