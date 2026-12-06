// Demo helper: sample kids ask the agent for things no profile covers, so the agent asks around and questions
// about your mom land in "Get to know your mom".
//   npm run db:demo-ask -w @dd/api                      several sample kids each ask something different
//   npm run db:demo-ask -w @dd/api -- "salsa dancing"   keep asking one thing until a real kid gets the question
import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import type { AskResult } from '@dd/shared';
import { call, tokenFor } from './demo-reply';

const SAMPLE_PREFIX = '00000000-0000-4000-8000-';
const db = new PrismaClient();

const STARTERS = [
  'someone who watches Korean dramas',
  'a mom who plays cards on Sundays',
  'someone who bakes bread',
  'a friend for crossword puzzles',
  'someone who sings Bollywood karaoke',
  'a mom who feeds the birds every morning',
];

async function main() {
  const prompt = process.argv[2];
  const samples = await db.user.findMany({ where: { id: { startsWith: SAMPLE_PREFIX } }, orderBy: { id: 'asc' }, select: { id: true, name: true } });
  if (!prompt) {
    // One different ask per sample kid, so the network has a spread of topics to reuse.
    for (const [i, p] of STARTERS.entries()) {
      const kid = samples[i % samples.length];
      const res = await call<AskResult>(await tokenFor(kid.id), 'POST', '/explore/ask', { prompt: p });
      console.log(res.asked
        ? `${kid.name} asked "${p}" → ${res.asked.kids.map((k) => k.name).join(', ')}: "${res.asked.question}"`
        : `${kid.name} asked "${p}" → profiles already covered it, nobody was asked.`);
    }
    return;
  }
  // Keep asking as different sample kids until a real (signed-up) kid gets the question.
  for (const kid of samples) {
    const res = await call<AskResult>(await tokenFor(kid.id), 'POST', '/explore/ask', { prompt });
    if (!res.asked) continue;
    const real = res.asked.kids.filter((k) => !k.id.startsWith(SAMPLE_PREFIX));
    console.log(`${kid.name} asked "${prompt}". The agent asked ${res.asked.kids.map((k) => k.name).join(', ')}: "${res.asked.question}"`);
    if (real.length) {
      console.log(`Done: ${real.map((k) => k.name).join(', ')} should see the question now.`);
      return;
    }
  }
  console.log('No real kid got a question (they may have been asked about this topic already). Try another prompt.');
}

main()
  .catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
