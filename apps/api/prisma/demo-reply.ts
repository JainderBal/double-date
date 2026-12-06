// Demo helper: plays the other kid. Sample kids can't sign in, so this answers for them through the real API:
// answers the agent's questions about their moms (about half "yes"), accepts every pending request sent to a
// sample kid, then confirms every tag-along a real kid proposed to one.
// Needs the API running and SUPABASE_JWT_SECRET (local HS256 setup). `npm run db:demo-reply -w @dd/api`
import 'dotenv/config';
import { SignJWT } from 'jose';
import { PrismaClient } from '@prisma/client';
import type { MessageView, QuestionView, RequestView } from '@dd/shared';

const SAMPLE_PREFIX = '00000000-0000-4000-8000-';
const API = process.env.API_URL ?? `http://localhost:${process.env.PORT ?? 3000}`;
const db = new PrismaClient();

export async function tokenFor(userId: string) {
  const secret = process.env.SUPABASE_JWT_SECRET;
  if (!secret) throw new Error('Set SUPABASE_JWT_SECRET (this helper only works with the local HS256 setup).');
  return new SignJWT({ role: 'authenticated' })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(userId)
    .setIssuer(`${(process.env.SUPABASE_URL ?? '').replace(/\/$/, '')}/auth/v1`)
    .setAudience('authenticated')
    .setIssuedAt()
    .setExpirationTime('10m')
    .sign(new TextEncoder().encode(secret));
}

export async function call<T>(token: string, method: string, path: string, body?: unknown): Promise<T> {
  const res = await fetch(API + path, {
    method,
    headers: { authorization: `Bearer ${token}`, ...(body ? { 'content-type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) throw new Error(`${method} ${path}: ${res.status} ${await res.text()}`);
  return res.json() as Promise<T>;
}

async function main() {
  const samples = await db.user.findMany({ where: { id: { startsWith: SAMPLE_PREFIX } }, select: { id: true, name: true } });
  let accepted = 0;
  let confirmed = 0;
  let answered = 0;
  for (const kid of samples) {
    const token = await tokenFor(kid.id);
    for (const q of await call<QuestionView[]>(token, 'GET', '/questions')) {
      const yes = hash(q.id) % 2 === 0;
      await call(token, 'POST', `/questions/${q.id}/answer`, yes
        ? { answer: 'yes', detail: `${q.momFirstName} would love that!` }
        : { answer: 'no' });
      console.log(`${kid.name}: "${q.question}" → ${yes ? 'yes' : 'no'}`);
      answered++;
    }
    const inbox = await call<RequestView[]>(token, 'GET', '/requests?box=in');
    for (const r of inbox.filter((x) => x.status === 'pending')) {
      await call(token, 'POST', `/requests/${r.id}/accept`);
      console.log(`${kid.name} accepted ${r.fromKid.name}'s request (${r.fromMom.firstName} + ${r.toMom.firstName}).`);
      accepted++;
    }
    const convs = await call<{ id: string }[]>(token, 'GET', '/conversations');
    for (const c of convs) {
      const messages = await call<MessageView[]>(token, 'GET', `/conversations/${c.id}/messages`);
      for (const m of messages) {
        if (m.meetup?.status === 'proposed' && m.meetup.proposedById !== kid.id) {
          await call(token, 'POST', `/meetups/${m.meetup.id}/confirm`);
          console.log(`${kid.name} confirmed the ${m.meetup.activityName}.`);
          confirmed++;
        }
      }
    }
  }
  console.log(`Done: ${answered} questions answered, ${accepted} requests accepted, ${confirmed} tag-alongs confirmed.`);
}

function hash(s: string) {
  let h = 0;
  for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return h;
}

if (require.main === module) main()
  .catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
