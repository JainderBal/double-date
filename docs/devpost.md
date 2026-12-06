## Inspiration

We're three strangers who met through Stan, and it turned out we have one thing in common: we love our moms.

Our moms left their childhood friends and their parents behind so we could have a brighter future. They spent their youth working overtime. They never got to go to a hackathon, or even a meet-and-greet. And because English was never their first language, our extroverted moms slowly became introverts.

We were luckier. We grew up between cultures, made friends easily, and found our place here. So we asked: what if we, the second-gen kids, used that to find our moms friends?

Knowing our moms, they'd never go on a coffee date with a stranger. But a Costco run with their kid's friend's mom? They'd love that.

## What it does

**Eomma** (엄마, "mom" in Korean) is a dating app for immigrant moms, run by their second-gen kids.

- **Set up mom's card.** The kid has a short chat with the AI about their mom: her language, where she's from, what she loves, and what a normal week looks like. The AI turns that into her profile, including the times she's usually free.
- **Ask for a friend in plain words.** "Someone to walk with." The AI searches the moms in your circle (your friends' moms, and their friends' moms) and explains why each match fits. The faces in the corner of each card are the friends you have in common.
- **When nobody knows, it asks around.** If no profile answers the question ("loves salsa?"), Eomma asks the kids of the best matches: "Is your mom into salsa?" Every answer becomes something Eomma knows, so the network gets smarter. Kids also learn things about their own moms when they don't know the answer.
- **Ask anything about her.** "Would she get along with my mom?" The AI answers from everything it has learned.
- **Set them up, then plan a tag-along, not a date.** One tap sends a request to the other kid. Once they accept, the kids chat, and Eomma suggests activities both moms already do, at times that fit both moms' weeks: an H Mart run, a park loop, a church or temple event. Both kids come along, so neither mom walks in alone.
- **Graduate.** After the outing, the kids tap "They swapped numbers", and the moms don't need us anymore. 🎓

The kids handle all the back-and-forth, so the moms only show up for the fun part.

## How we built it

- **Frontend:** React 19, Vite, Tailwind CSS 4 and TanStack Query. It's a phone-first web app with a soft, frosted look. Kids show their baby photos, and a home screen shows your inbox of questions, requests and upcoming meetups.
- **Backend:** NestJS 11 with Prisma on Postgres, layered as controller → service → repository, with lint rules that enforce the layers. Socket.IO powers live chat, requests and question notifications.
- **AI:** LLM calls go through OpenRouter, and every reply must match a strict JSON schema (validated with Zod). We use it for the onboarding interview, profile extraction, matching explanations, "ask about her", and deciding when to ask other kids. Every AI feature has a keyword fallback, so the app keeps working if the AI is down.
- **Matching:** a score built from shared language, culture and hometown, shared interests, overlapping free times, and distance (within about 40 km). Matches only come from your network of friends and friends of friends, so every mom is a real connection, not a stranger.
- **Scheduling:** we compare both moms' weekly free times and suggest slots where both are free, for activities they both already do.

## Challenges we ran into

- **Trust.** A stranger-matching app would never work for our moms. We had to design around real networks: friends, and friends of friends, with the connecting faces always visible.
- **Missing data.** Profiles never cover everything. Instead of guessing, we built the "ask around" loop: the AI decides when it doesn't know, writes one question, and sends it to the right kids.
- **Reliable AI output.** Free-form LLM text broke our UI, so we moved to strict JSON schemas with validation and a keyword fallback for every feature.
- **Time zones.** Tag-along times are shown in the moms' local time, not the browser's, so a kid in another city still sees "10:00 AM".

## Accomplishments that we're proud of

- The full loop works end to end: ask, match, ask around, hear back, set up, chat, plan a tag-along, graduate.
- The app gets smarter every time a kid answers a question about their mom.
- It feels warm, not clinical. It's built for our moms, and for us.

## What we learned

- The best social product for our parents isn't one they have to use; it's one their kids run for them.
- Asking a human when the AI doesn't know beats guessing.
- Low-pressure, side-by-side activities (errands, walks, church events) matter more than a "date".

## What's next for Eomma

- A view for the moms themselves, in their own language, with big text and voice.
- More communities beyond Korean American families: Indian, Chinese, Vietnamese, Filipino, Mexican and more.
- Group tag-alongs, so several moms can join a weekly walk or market trip.
- Partnerships with churches, temples and community centers to seed local networks.
