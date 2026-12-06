# Double Date

Second-gen kids set up their immigrant moms with new friends. Kids sign in, describe their mom in a short AI-led chat, and browse their mutuals' moms ranked by a match score that weights language and culture most. A request goes to the other kid; when they accept, a chat opens to plan a side-by-side "tag-along" (a Costco run, a mall walk) with both kids there.

```
apps/web        React 19 + Vite + Tailwind 4 (phone-width web app)
apps/api        NestJS 11, layered: controller → service → repository / client
packages/shared Zod schemas, tag lists, DTOs and socket event names used by both
```

## Layers (enforced by lint)

| Layer | Files | May import |
| --- | --- | --- |
| Controller | `*.controller.ts`, `*.gateway.ts` | services only |
| Service | `*.service.ts` | repositories, clients, other modules' exported services |
| Repository | `*.repository.ts` | Prisma (the only place) |
| Client | `src/clients/*.client.ts` | outside services: OpenRouter (the AI), Supabase Auth (the only place) |

`npm run lint` fails if a controller imports a repository, or a service imports `@prisma/client` or `jose`. Services throw domain errors (`NotFoundError`, `ConflictError`…) and `DomainErrorFilter` maps them to HTTP codes. Multi-step writes run in `TxRunner`; repositories take an optional `tx`. Modules talk through exported services or events (`profile.completed`, `mutual.created`, `request.accepted`, `chat.message`, `meetup.updated`).

## Setup

Needs Node 22.12+ (Node 24 recommended) and a free Supabase project.

1. **Supabase.** Create a project, then:
   - Authentication → Sign In / Providers: keep **Email** on.
   - Authentication → Emails → **Magic Link** template: put `{{ .Token }}` in the body so the email carries a 6-digit code (the app signs in with a code, not a link).
   - The built-in mailer sends only a few emails an hour. For a demo, add your team's emails ahead of time or set up custom SMTP.
2. **Env files.**
   ```bash
   cp apps/api/.env.example apps/api/.env
   ```
   ```bash
   cp apps/web/.env.example apps/web/.env.local
   ```
   Fill in the database URLs, `SUPABASE_URL`, `OPENROUTER_API_KEY` (and optionally `OPENROUTER_MODEL`), and the web app's Supabase URL and anon key. Leave `SUPABASE_JWT_SECRET` empty unless your project still uses the legacy HS256 secret.
3. **Install, migrate, seed.**
   ```bash
   npm install
   ```
   ```bash
   npm run db:deploy -w @dd/api
   ```
   ```bash
   npm run db:seed -w @dd/api
   ```
   The seed adds the tag-along catalog, Bay Area ZIP centroids and the sample kids with finished moms from `apps/api/prisma/seed-data.ts`. It validates every tag, ZIP and time first, and running it again is safe. `npm run db:score-matrix -w @dd/api` prints each sample mom's top matches without a database. Guidance for writing more sample data is in [docs/seed-data-prompt.md](docs/seed-data-prompt.md).
4. **Run.**
   ```bash
   npm run dev:api
   ```
   ```bash
   npm run dev:web
   ```
   Open http://localhost:5173, sign in, set up your mom, and finish the interview.
5. **Fill Explore for a demo.** After at least one real sign-in:
   ```bash
   npm run db:link-demo -w @dd/api
   ```
   This makes every real user a mutual of all 12 sample kids and scores any finished mom against theirs. Run it again after a teammate signs up. Without it, Explore shows only moms of mutuals you invited with the link on the Mutuals tab.

## Checks

```bash
npm run typecheck && npm run lint && npm test && npm run build
```

Tests cover the scoring weights (the Harpreet/Manjit example scores 86) and the overlapping-slot finder.

## Deploy

- **API on Railway (or Render/Fly).** Root directory: repo root. Build: `npm ci && npm run build -w @dd/shared && npm run build -w @dd/api`. Start: `npm run db:deploy -w @dd/api && npm start -w @dd/api`. Set the same env vars as `apps/api/.env`, with `WEB_ORIGIN` set to your Vercel URL. It needs a long-running process for Socket.IO, so serverless hosts won't work.
- **Web on Vercel.** Root directory `apps/web`, framework Vite, set the three `VITE_` vars. `vercel.json` rewrites every path to the SPA so invite links work.

## Things to know

- **npm workspaces, not pnpm.** pnpm wasn't installed; switching is just a `pnpm-workspace.yaml`.
- **Time zones.** Moms' free windows are wall-clock times. The API reads them in its own `TZ` (default `America/Los_Angeles`), so set `TZ` to where the moms live. The web app shows tag-along times in that same zone (sent as `timeZone` on `/me`), naming it when the viewer is elsewhere.
- **One pending request per pair** is enforced in `RequestsService`, not by a partial unique index (Prisma would drop a hand-written one on the next migrate).
- **Explore "why they'd click" lines** are written by the AI in the background for the top 10 and appear within a few seconds. If the AI is unavailable the cards still work without them.
- **AI calls** go through `LlmClient`, which calls OpenRouter's chat completions with a strict JSON schema built from the Zod schema, then validates the reply. Pick the model with `OPENROUTER_MODEL` (default `openai/gpt-4o-mini`; it must support structured outputs). With no key, or on any failure, the interview, asks, answers about a mom and the questions to other kids run on keyword fallbacks.
- **Moms never get accounts.** Only first names are shown; deleting a mom from the Mutuals tab removes her profile, scores, requests and chats.
