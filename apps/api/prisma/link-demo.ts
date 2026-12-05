// Demo helper: makes every real (signed-up) kid a mutual of all twelve sample kids,
// then scores any finished real mom against the sample moms so Explore fills up at once.
// Run after `npm run db:seed` and after you have signed in once.
import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { parseWindows } from '@dd/shared';
import { scorePair, withinReach, type ScoreInput } from '../src/modules/matching/scoring';

const db = new PrismaClient();
const SAMPLE_PREFIX = '00000000-0000-4000-8000-';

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
  const samples = users.filter((u) => u.id.startsWith(SAMPLE_PREFIX));
  const real = users.filter((u) => !u.id.startsWith(SAMPLE_PREFIX));
  if (!samples.length) throw new Error('No sample kids. Run `npm run db:seed` first.');
  if (!real.length) throw new Error('No real users yet. Sign in to the web app once, then rerun.');

  const sampleMoms = (await Promise.all(samples.map((s) => loadMom(s.id)))).filter((m): m is MomRow => !!m?.profile);

  for (const u of real) {
    for (const s of samples) {
      const [userAId, userBId] = u.id < s.id ? [u.id, s.id] : [s.id, u.id];
      await db.mutual.upsert({ where: { userAId_userBId: { userAId, userBId } }, create: { userAId, userBId }, update: {} });
    }
    const mine = await loadMom(u.id);
    let scored = 0;
    if (mine?.profile) {
      for (const other of sampleMoms) {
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
    console.log(`${u.name}: mutual with ${samples.length} sample kids, ${note}.`);
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
