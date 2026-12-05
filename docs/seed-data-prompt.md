# Prompt: write seed data for Double Date

For Nathan. Clone the repo, open it in Claude Code, and paste everything below the line.

```bash
git clone https://github.com/JainderBal/double-date.git
```

---

I'm working on **Double Date**, a hackathon web app in this repo. Second-generation adult kids sign in and set up their immigrant moms with new mom friends who share their language and culture. The kids then plan low-pressure "tag-along" outings for the moms together (a Costco run, a mall walk, a gurdwara/temple/church event). Moms never get accounts.

**Your job: write the sample data the demo runs on.** Make the moms realistic, varied and warm, so that Explore, the match scores, the "why they'd click" lines and tag-along suggestions all look great live.

## Where the data goes

- **Edit only `apps/api/prisma/seed-data.ts`.** It exports `ZIPS` (ZIP → lat/lng) and `SAMPLES` (one entry per sample kid and their mom). The seeding logic is in `seed.ts`; don't change it.
- Each sample's **`n`** is permanent: it becomes the kid's and mom's database ids. Never renumber or reuse one. Existing moms are 1–12; continue from 13.
- Read `packages/shared/src/tags.ts` and `countries.ts` for the allowed values. Running the seed rejects anything not on these lists, so stick to them:
  - `personality`: warm, talkative, quiet, funny, organized, spontaneous, caring, direct, curious, homebody
  - `hobbies`: cooking, gardening, walking, k_dramas, bollywood, telenovelas, reality_tv, sewing, dancing, prayer_group, card_games, deal_hunting
  - `tagalongs` (places she already goes): costco, asian_grocery, indian_grocery, latin_grocery, farmers_market, mall_walk, park_loop, garden_center, temple_church_gurdwara, fabric_store
  - `english`: none, some, fluent
  - `country`: ISO-2 codes listed in `COUNTRIES`
  - `windows`: `w('sat', '09:00', '12:00')`, with days mon–sun and 24-hour times in the moms' local time (Pacific)
  - `zip`: must be in `ZIPS`; add a new one with its approximate centre lat/lng
- `lang` / `other`: language names like `'Punjabi'`, `'Hindi'`. The seed lowercases them. Moms who share a language must spell it the same way.
- `summary`: two warm sentences, third person, **first name only**, specific and a little funny. Nothing sensitive: no health, immigration status, religion-as-a-problem, money trouble or exact addresses.
- `interview` (optional but wanted): the 3-turn chat the kid had with Claude, one turn each for `personality`, `routine` and `hobbies`, in that order. `q` is Claude's question; `a` is the kid's casual answer, in the kid's voice ("my mom", texting style). **The tags, windows and summary must be things the kid actually said in the interview.** Sample #1 (Harpreet) shows the format. Add interviews to the existing 12 moms too.

## What the data needs to show

How matching scores pairs (out of 100): **language 35, culture 25, shared hobbies and places 20, overlapping free time 15, distance 5**. Moms more than 40 km apart never match.

- Language: same first language 1.0, another shared home language 0.7, English only (both comfortable) 0.3.
- Culture: same country and community 1.0, same country 0.8, same world region 0.5.

Aim for **about 40 moms in total** (28 more), mostly in Fremont, Union City, Hayward, Milpitas, San Jose, Santa Clara, Sunnyvale and Cupertino, plus a few in Tracy/Mountain House:

1. **Every mom has at least one good match (60+).** Right now Lan, Marites and Wai Ling have none, so give them friends.
2. **Clusters of 3–5 moms per community:** Punjabi Sikh, Gujarati, Hindi-speaking North Indian, Tamil, Telugu, Malayalam, Bengali, Pakistani (Urdu/Punjabi), Korean, Mandarin (mainland and Taiwan), Cantonese (Hong Kong), Vietnamese, Filipino (Tagalog), Mexican (from several states), Salvadoran, Guatemalan, plus 2–3 from elsewhere (Afghan/Dari, Iranian/Farsi, Ethiopian/Amharic). Add any country you need to `COUNTRIES` in `packages/shared/src/countries.ts` with its region.
3. **Interesting near-misses that show the scoring is smart:**
   - Same language, different country (Punjabi from India vs Pakistan; Spanish from Mexico vs El Salvador).
   - Same country, different language (Tamil vs Gujarati).
   - Two moms who'd be perfect but live 50 km apart (Tracy vs San Jose), which the filter hides.
   - Two moms whose schedules never overlap (one free weekday mornings only, the other weekends only).
   - English-only pairs: fluent moms from different countries who both love mall walks.
4. **Variety inside a community:** the quiet homebody, the talkative organizer, the deal hunter, the gardener, the K-drama addict. Not every Punjabi mom is identical.
5. **Realistic weeks:** 2–4 free windows each, mostly mornings and weekends, some evenings. Make sure each cluster has some overlapping windows so tag-along suggestions appear.
6. Kid names should fit second-gen kids (Simran, Kevin, Andrea, Daniel…), not famous people. Everyone must be fictional.

## Running it

You need Postgres. Either use the team's Supabase project (ask Jainder for `apps/api/.env`) or run a local one with Docker:

```bash
docker run -d --name dd-db -e POSTGRES_PASSWORD=pg -p 54329:5432 postgres:16
```

Then, in `apps/api/.env` (copy `apps/api/.env.example`), set both `DATABASE_URL` and `DIRECT_URL` to `postgresql://postgres:pg@localhost:54329/postgres`. The other variables can be dummy values for seeding.

From the repo root:

```bash
npm install
```

```bash
npm run db:deploy -w @dd/api
```

```bash
npm run db:seed -w @dd/api
```

Running the seed again is safe. It lists every invalid value at once ("#14 Priya: unknown hobby 'golf'"), so fix and rerun.

**Check the matches without signing in.** This prints each mom's top 3 using the real scoring code and lists anyone without a 50+ match:

```bash
npm run db:score-matrix -w @dd/api
```

Tune the data until every mom has a believable top 3 and the near-misses above show up the way you intended.

Before finishing, run `npm run typecheck && npm test` from the repo root. Commit only `seed-data.ts` (and `countries.ts` if you added countries) on a branch named `seed-data`, push it, and open a pull request.

## Don't

- Don't edit `seed.ts`, `link-demo.ts`, the Prisma schema or anything in `apps/web`.
- Don't use real people's names, real addresses or photos.
- Don't put anything sensitive in summaries or interviews.
