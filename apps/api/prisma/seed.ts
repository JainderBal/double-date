// Seeds the activity catalog, ZIP centroids and the sample kids with finished moms from seed-data.ts.
// Safe to run more than once. Sample kids have fake ids, so nobody can sign in as them.
import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import {
  COUNTRIES, DAYS, ENGLISH_LEVELS, HOBBIES, PERSONALITY, TAGALONG_NAMES, TAGALONGS, TOPICS, parseWindows, type Tagalong,
} from '@dd/shared';
import { SAMPLES, ZIPS, type Sample } from './seed-data';

const db = new PrismaClient();

const MINUTES: Record<Tagalong, number> = {
  costco: 90, asian_grocery: 60, indian_grocery: 60, latin_grocery: 60, farmers_market: 90,
  mall_walk: 60, park_loop: 45, garden_center: 60, temple_church_gurdwara: 120, fabric_store: 60,
};

// link-demo.ts finds sample kids by this prefix.
const SAMPLE_KID_PREFIX = '00000000-0000-4000-8000-';
const kidId = (n: number) => `${SAMPLE_KID_PREFIX}${String(n).padStart(12, '0')}`;
const momId = (n: number) => `10000000-0000-4000-8000-${String(n).padStart(12, '0')}`;

/** Every problem in the sample data, so one run shows them all. */
function problems(samples: Sample[]): string[] {
  const out: string[] = [];
  const seen = new Set<number>();
  const zips = new Set(ZIPS.map(([z]) => z));
  const countries = new Set(COUNTRIES.map((c) => c.code));
  const inList = (list: readonly string[], v: string) => list.includes(v);
  for (const s of samples) {
    const who = `#${s.n} ${s.mom}`;
    if (!Number.isInteger(s.n) || s.n < 1 || s.n > 999) out.push(`${who}: n must be 1-999`);
    if (seen.has(s.n)) out.push(`${who}: n ${s.n} is used twice`);
    seen.add(s.n);
    if (!s.mom.trim() || s.mom.trim().split(/\s+/).length > 2) out.push(`${who}: first name only`);
    if (!zips.has(s.zip)) out.push(`${who}: ZIP ${s.zip} is not in ZIPS (add its lat/lng)`);
    if (!countries.has(s.country)) out.push(`${who}: country ${s.country} is not in COUNTRIES`);
    if (!inList(ENGLISH_LEVELS, s.english)) out.push(`${who}: english must be one of ${ENGLISH_LEVELS.join(', ')}`);
    for (const t of s.personality) if (!inList(PERSONALITY, t)) out.push(`${who}: unknown personality tag "${t}"`);
    for (const t of s.hobbies) if (!inList(HOBBIES, t)) out.push(`${who}: unknown hobby "${t}"`);
    for (const t of s.tagalongs) if (!inList(TAGALONGS, t)) out.push(`${who}: unknown tag-along "${t}"`);
    if (parseWindows(s.windows).length !== s.windows.length) {
      out.push(`${who}: a free window is invalid (day ${DAYS.join('/')}, "HH:MM" 24-hour, start before end)`);
    }
    for (const turn of s.interview ?? []) if (!inList(TOPICS, turn.topic)) out.push(`${who}: unknown interview topic "${turn.topic}"`);
    if (s.summary.split(/[.!?](\s|$)/).filter((x) => x?.trim()).length > 3) out.push(`${who}: summary should be two sentences`);
  }
  return out;
}

async function main() {
  const issues = problems(SAMPLES);
  if (issues.length) throw new Error(`Fix seed-data.ts:\n  ${issues.join('\n  ')}`);

  for (const slug of TAGALONGS) {
    const data = { name: TAGALONG_NAMES[slug], typicalMinutes: MINUTES[slug] };
    await db.activity.upsert({ where: { slug }, create: { slug, ...data }, update: data });
  }
  for (const [zip, lat, lng] of ZIPS) {
    await db.zipCentroid.upsert({ where: { zip }, create: { zip, lat, lng }, update: { lat, lng } });
  }

  // Sample kids removed from seed-data.ts are removed here too (cascades to their moms, chats, scores).
  const keep = SAMPLES.map((s) => kidId(s.n));
  const removed = await db.user.deleteMany({ where: { id: { startsWith: SAMPLE_KID_PREFIX, notIn: keep } } });

  for (const s of SAMPLES) {
    const kid = kidId(s.n);
    const id = momId(s.n);
    const centroid = ZIPS.find(([z]) => z === s.zip);
    // Baby photos of the sample kids: AI-made Polaroids (no real people), served by the web app from public/kids.
    const photoUrl = `/kids/${s.n}.jpg`;
    await db.user.upsert({ where: { id: kid }, create: { id: kid, name: s.kid, photoUrl }, update: { name: s.kid, photoUrl } });
    const mom = {
      firstName: s.mom, firstLanguage: s.lang.toLowerCase(), otherLanguages: s.other.map((l) => l.toLowerCase()),
      englishLevel: s.english, country: s.country, community: s.community, zip: s.zip,
      lat: centroid?.[1] ?? null, lng: centroid?.[2] ?? null, interviewTopic: 'done', status: 'complete',
    };
    await db.mom.upsert({ where: { id }, create: { id, kidId: kid, ...mom }, update: mom });
    const profile = {
      personality: s.personality, hobbies: s.hobbies, tagalongs: s.tagalongs,
      freeWindows: s.windows.map((x) => ({ ...x })), summary: s.summary,
    };
    await db.momProfile.upsert({ where: { momId: id }, create: { momId: id, ...profile }, update: profile });

    if (s.interview?.length) {
      await db.interviewMessage.deleteMany({ where: { momId: id } });
      const start = Date.now() - 86400_000;
      await db.interviewMessage.createMany({
        data: s.interview.flatMap((t, i) => [
          { momId: id, role: 'assistant', topic: t.topic, content: t.q, createdAt: new Date(start + i * 2000) },
          { momId: id, role: 'user', topic: t.topic, content: t.a, createdAt: new Date(start + i * 2000 + 1000) },
        ]),
      });
    }
  }
  console.log(
    `Seeded ${TAGALONGS.length} activities, ${ZIPS.length} ZIPs, ${SAMPLES.length} sample moms` +
      (removed.count ? `, removed ${removed.count} old sample kids.` : '.'),
  );
}

main()
  .catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
