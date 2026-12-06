// Demo helper: fills the demo kid's home screen so there's something going on when you sign in:
// two questions about their mom from other kids, an answer to one of their own asks, a planned tag-along with
// Sarah, and a new request from Kevin. Safe to rerun: it clears what it made last time first.
//   npm run db:demo-home -w @dd/api
import 'dotenv/config';
import { PrismaClient } from '@prisma/client';

const db = new PrismaClient();
const sample = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const DEMO_ID = 'aaaaaaaa-0000-4000-8000-000000000001'; // the demo-login kid
const NOTE = '[demo-home]';

/** Next given weekday (0 = Sunday) at a local hour, at least a day out. */
function next(day: number, hour: number) {
  const d = new Date();
  d.setDate(d.getDate() + 1 + ((day - d.getDay() - 1 + 7) % 7));
  d.setHours(hour, 0, 0, 0);
  return d;
}

async function main() {
  const me = await db.user.findUnique({ where: { id: DEMO_ID }, include: { mom: true } });
  if (!me?.mom) throw new Error('Sign in as the demo kid and finish their mom first.');
  const myMom = me.mom;
  const kidMom = async (n: number) => {
    const m = await db.mom.findUnique({ where: { kidId: sample(n) } });
    if (!m) throw new Error(`Sample ${n} has no mom; run db:seed first.`);
    return m;
  };
  const [sarah, eric, kevin, christine] = await Promise.all([kidMom(1), kidMom(2), kidMom(7), kidMom(8)]);

  // Clear last run.
  await db.ask.deleteMany({ where: { prompt: { startsWith: NOTE } } });
  await db.matchRequest.deleteMany({ where: { OR: [{ fromUserId: me.id }, { toUserId: me.id }] } }); // chats go with them

  // Other kids asked about Mi-ran.
  for (const [from, topic, question] of [
    [eric, 'Korean dramas', 'Does your mom watch Korean dramas?'],
    [christine, 'hiking', 'Does your mom like to hike?'],
  ] as const) {
    await db.ask.create({
      data: {
        askerId: from.kidId, momId: from.id, prompt: `${NOTE} someone into ${topic}`, topic, question,
        questions: { create: { momId: myMom.id, kidId: me.id } },
      },
    });
  }

  // Chris asked around, and Eric answered.
  await db.ask.create({
    data: {
      askerId: me.id, momId: myMom.id, prompt: `${NOTE} someone who goes to the Korean spa`, topic: 'Korean spa days',
      question: 'Does your mom go to the Korean spa?',
      questions: { create: { momId: eric.id, kidId: eric.kidId, answer: 'yes', detail: 'Every other Sunday with her church friends', answeredAt: new Date() } },
    },
  });

  // A chat with Sarah and a confirmed H Mart run.
  const req = await db.matchRequest.create({
    data: {
      fromUserId: me.id, toUserId: sarah.kidId, fromMomId: myMom.id, toMomId: sarah.id,
      status: 'accepted', respondedAt: new Date(), note: 'Both our moms live at H Mart on weekends!',
    },
  });
  const starts = next(6, 10);
  const conv = await db.conversation.create({
    data: {
      requestId: req.id,
      members: { create: [{ userId: me.id }, { userId: sarah.kidId }] },
    },
  });
  const meetup = await db.meetup.create({
    data: {
      conversationId: conv.id, activitySlug: 'h_mart', place: 'H Mart, Milpitas', startsAt: starts,
      endsAt: new Date(starts.getTime() + 60 * 60_000), status: 'confirmed', proposedById: me.id,
    },
  });
  const t = (min: number) => new Date(Date.now() - min * 60_000);
  await db.message.createMany({
    data: [
      { conversationId: conv.id, senderId: sarah.kidId, body: 'Hi! My mom would love a shopping buddy', createdAt: t(90) },
      { conversationId: conv.id, senderId: me.id, body: 'Same! Saturday morning H Mart run?', createdAt: t(80) },
      { conversationId: conv.id, senderId: me.id, kind: 'meetup', body: 'H Mart run', meetupId: meetup.id, createdAt: t(79) },
      { conversationId: conv.id, senderId: sarah.kidId, body: 'Confirmed! See you there', createdAt: t(60) },
    ],
  });

  // Kevin wants to meet Mi-ran.
  await db.matchRequest.create({
    data: {
      fromUserId: kevin.kidId, toUserId: me.id, fromMomId: kevin.id, toMomId: myMom.id,
      note: 'My mom walks the park loop every morning too',
    },
  });

  console.log(`Filled ${me.name}'s home: 2 questions, 1 answer, a tag-along with ${sarah.firstName} on ${starts.toDateString()}, a request from Kevin.`);
}

main().finally(() => db.$disconnect());
