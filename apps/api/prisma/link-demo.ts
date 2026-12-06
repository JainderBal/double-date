// Demo helper: gives the sample kids a believable friend network (college friends, coworkers: a few mutuals
// each, not everyone with everyone), makes every real (signed-up) kid a mutual of a handful of them, then scores
// any finished real mom against the sample moms so Explore fills up at once. Explore reaches friends of
// friends too, so each card can show the one or two friends who connect you.
// Run after `npm run db:seed` and after you have signed in once.
// With --everyone, sample moms are scored with each other too, so you can film from a sample kid's
// account (mint a token for them) and the whole network behaves like real users.
import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { parseWindows } from '@dd/shared';
import { scorePair, withinReach, type ScoreInput } from '../src/modules/matching/scoring';

const db = new PrismaClient();
const SAMPLE_PREFIX = '00000000-0000-4000-8000-';
const sample = (n: number) => `${SAMPLE_PREFIX}${String(n).padStart(12, '0')}`;
// Sample kids by seed number (seed-data.ts): who knows whom.
const FRIENDS: [number, number][] = [
  [1, 2], [1, 3], [2, 4], [2, 6], [3, 7], [3, 12], [4, 12], [5, 6], [5, 11], [5, 13], [6, 13], [6, 14], [7, 10], [7, 11],
  [8, 9], [8, 12], [9, 10], [13, 15], [13, 16], [13, 19], [14, 17], [15, 18], [16, 19], [17, 20], [18, 20],
];
// A real kid's own mutuals: Simran, Gurpreet, Daniel, Kevin, Andrea, Ethan. Everyone else is a friend of a friend, or further.
const REAL_FRIENDS = [1, 2, 6, 7, 8, 11];

type MomRow = NonNullable<Awaited<ReturnType<typeof loadMom>>>;
const loadMom = (kidId: string) => db.mom.findUnique({ where: { kidId }, include: { profile: true } });

function toInput(m: MomRow): ScoreInput {
  return {
    firstLanguage: m.firstLanguage, otherLanguages: m.otherLanguages, englishLevel: m.englishLevel,
    country: m.country, community: m.community, lat: m.lat, lng: m.lng,
    hobbies: m.profile?.hobbies ?? [], tagalongs: m.profile?.tagalongs ?? [],
    freeWindows: parseWindows(m.profile?.freeWindows),
  };
}

async function main() {
  const users = await db.user.findMany({ select: { id: true, name: true } });
  const everyone = process.argv.includes('--everyone');
  const samples = users.filter((u) => u.id.startsWith(SAMPLE_PREFIX));
  const real = everyone ? users : users.filter((u) => !u.id.startsWith(SAMPLE_PREFIX));
  if (!samples.length) throw new Error('No sample kids. Run `npm run db:seed` first.');
  if (!real.length) throw new Error('No real users yet. Sign in to the web app once, then rerun.');

  // The demo kid (the account demo sign-in uses) gets a baby photo too, like the sample kids.
  await db.user.updateMany({ where: { id: 'aaaaaaaa-0000-4000-8000-000000000001', photoUrl: null }, data: { photoUrl: '/kids/demo.jpg' } });

  const sampleMoms = (await Promise.all(samples.map((s) => loadMom(s.id)))).filter((m): m is MomRow => !!m?.profile);

  const link = async (a: string, b: string) => {
    const [userAId, userBId] = a < b ? [a, b] : [b, a];
    await db.mutual.upsert({ where: { userAId_userBId: { userAId, userBId } }, create: { userAId, userBId }, update: {} });
  };
  // Start the sample network over, so reruns don't keep an older everyone-with-everyone graph.
  const sampleIds = samples.map((s) => s.id);
  await db.mutual.deleteMany({ where: { OR: [{ userAId: { in: sampleIds } }, { userBId: { in: sampleIds } }] } });
  for (const [a, b] of FRIENDS) await link(sample(a), sample(b));

  for (const u of real) {
    if (!u.id.startsWith(SAMPLE_PREFIX)) for (const n of REAL_FRIENDS) await link(u.id, sample(n));
    const mine = await loadMom(u.id);
    let scored = 0;
    if (mine?.profile) {
      for (const other of sampleMoms) {
        if (other.id === mine.id) continue;
        if (!withinReach(toInput(mine), toInput(other))) continue;
        const { score, breakdown } = scorePair(toInput(mine), toInput(other));
        const [momAId, momBId] = mine.id < other.id ? [mine.id, other.id] : [other.id, mine.id];
        await db.matchScore.upsert({
          where: { momAId_momBId: { momAId, momBId } },
          create: { momAId, momBId, score, breakdown: { ...breakdown } },
          update: { score, breakdown: { ...breakdown }, reason: null },
        });
        scored++;
      }
    }
    const note = mine?.profile ? `${scored} scores for ${mine.firstName}` : 'no finished mom yet (finishing the interview scores her)';
    console.log(`${u.name}: ${note}.`);
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
