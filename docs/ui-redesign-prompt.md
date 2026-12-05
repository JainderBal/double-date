# Prompt: redesign the Double Date web app UI

Paste everything below the line into the new chat, then attach your reference images.

---

I'm redesigning the UI of a hackathon web app called **Double Date**. I'll attach reference images for the look and layout. Rework the screens to match them. Keep the app's behavior, data and API the same unless I say otherwise. The code is at `/Users/jainderbal/repos/double-date`.

## The product

Second-generation adult kids set up their immigrant moms with new mom friends. **The kids are the users.** Moms never get accounts and only their first names are shown.

1. A kid signs in with an emailed 6-digit code (Supabase Auth).
2. **Mom setup (selections):** the mom's first name, the language she's most at home in, her other languages, her English level (very little / gets by / comfortable), the country she grew up in, an optional community (e.g. Sikh, Jalisco, Tamil), and her home ZIP.
3. **Interview (AI chat):** Claude asks the kid about the mom in three topics, in order: **personality → routine (her week) → hobbies**. When done, the kid taps Finish and Claude turns the chat into her profile card: personality tags, hobbies, places she already goes, free time windows and a two-sentence summary.
4. **Explore:** a feed of moms belonging to the kid's **mutuals** (friends who accepted an invite link), ranked by a 0–100 match score. The score weights **language 35, culture 25, interests 20, routine 15, distance 5**. Each card has a one-line "why they'd click" reason that Claude writes in the background, so it can be missing for a few seconds or entirely.
5. **Request:** the kid taps "Set them up" (optional note) → the other kid sees it in Requests → Accept opens a chat between **the two kids**.
6. **Chat:** the kids plan a side-by-side **tag-along**, a low-pressure outing the moms already do (Costco run, Indian grocery run, mall walk, park loop, gurdwara/temple/church event…), with both kids there, like a double date with their moms. "Plan a tag-along" suggests up to 3 times that fit both moms' free windows. One kid proposes (activity, place, start/end); the **other** kid confirms. Afterwards either kid records how it went, and if the moms swapped numbers they've "graduated" 🎓.

The tone is warm, family-like and a bit playful. The current palette is cream, clay/terracotta, sage and saffron, with a serif display font (Fraunces) and Inter for body text. Replace it if the references say otherwise.

## Tech you're working in

- npm workspaces monorepo: `apps/web` (React 19, Vite 7, TypeScript, **Tailwind 4** via `@tailwindcss/vite`, React Router 7 imported from `react-router`, TanStack Query 5, supabase-js, socket.io-client), `apps/api` (NestJS 11, Prisma, Postgres), `packages/shared` (`@dd/shared`: Zod schemas, tag lists, response types, socket event names).
- **The UI work belongs in `apps/web/src`.** Don't change `apps/api` or `packages/shared` unless a design truly needs new data. If it does, tell me first, and keep the API layering: controller → service → repository/client, which lint enforces.
- The design is phone-first: the layout is a `max-w-md` column with a fixed bottom tab bar. It should also look fine on a laptop for the demo.

### Web file map

| File | What it is |
| --- | --- |
| `src/index.css` | Tailwind import plus the `@theme` tokens (`cream, paper, ink, muted, line, clay, clay-dark, sage, sage-soft, saffron`, `font-display`, `font-sans`). Restyle here first. |
| `src/components/ui.tsx` | Shared pieces: `Button` (primary/secondary/ghost/danger), `Field`, `Input`, `Select`, `Textarea`, `Card`, `Chip` (plain/sage/clay), `Spinner`, `Empty`, `ErrorNote`, `ScoreRing`, `Bar`, `PageHeader` |
| `src/components/Layout.tsx` | Signed-in shell: content area plus bottom tabs (Explore, Requests, Chats, Mutuals) with badges for pending requests and unread chats. It also listens on the socket and refreshes queries. |
| `src/App.tsx` | Routes (below) |
| `src/lib/api.ts` | `api.*` has one typed function per endpoint. **Pages never call fetch directly; keep it that way.** |
| `src/lib/socket.ts` | Shared Socket.IO connection and `sendMessage(conversationId, body, clientId)` with an ack |
| `src/lib/auth.tsx` | `AuthProvider`, `useAuth()`, and an invite code remembered across sign-in |
| `src/lib/hooks.ts` | `useMe()` |
| `src/lib/format.ts` | `language()`, `country()`, `when()`, `timeRange()`, `clock()`, datetime-local helpers |
| `src/pages/*.tsx` | One file per screen (below) |

### Screens (routes)

| Route | Page | Shows / does |
| --- | --- | --- |
| `/signin` | `SignIn` | Email → "Email me a code" → 6-digit code → sign in. Shows a setup notice if Supabase env vars are missing. |
| `/` | `Home` | Redirect only: no mom → `/mom/new`, interview unfinished → `/interview`, else `/explore`. A pending invite code goes to `/invite/:code`. |
| `/invite/:code` | `InviteAccept` | Accepts the invite and shows "You and X are mutuals" |
| `/mom/new` | `MomSetup` | The selections form (step 1 of 2) |
| `/interview` | `Interview` | Chat with Claude, a 3-step topic progress bar, then a "Finish {name}'s profile" button (step 2 of 2) |
| `/explore` | `Explore` | Match cards: score ring, first name, "{kid}'s mom · country · community", language chips, reason, summary, shared-tag chips, collapsible score breakdown bars, "Set them up" with an optional note, or "Request sent" |
| `/requests` | `Requests` | Toggle between "For your mom" (incoming) and "You sent"; cards show status and note; incoming pending ones have Accept and chat / Not now; there's an Open chat link |
| `/chats` | `Chats` | A "Coming up" banner for confirmed tag-alongs within 36 h; a conversation list with the other kid, "MyMom + TheirMom", last message, time and unread badge |
| `/chats/:id` | `Chat` | Header with a "Plan a tag-along" toggle; the planner (3 suggestions or a custom form); message list with text bubbles, centered system lines and **meetup cards** (status chip; Confirm for the non-proposer; outcome buttons once confirmed; graduated state); composer |
| `/me` | `Me` (the "Mutuals" tab) | Create and copy an invite link (single use, 48 h); mutuals list; your name (editable); your mom with "Delete her profile"; sign out |

### Data each screen gets (types from `@dd/shared`)

```ts
MeView { id; name; email: string|null; mom: { id; firstName; status: 'interviewing'|'complete'; topic: 'personality'|'routine'|'hobbies'|'done' } | null }
InterviewView { momId; topic; done: boolean; messages: { role: 'user'|'assistant'; content }[] }
InterviewReply { momId; reply; topic; done }
ExploreItem { momId; firstName; kidId; kidName; country /*ISO2*/; community; languages: string[]; score /*0-100*/;
  breakdown: { language; culture; interests; routine; distance } /*each 0-1*/; sharedTags: string[]; summary; reason: string|null; requested: boolean }
RequestView { id; status: 'pending'|'accepted'|'declined'|'expired'; fromKid{id,name}; toKid{id,name}; fromMom{id,firstName}; toMom{id,firstName}; note; createdAt; conversationId: string|null }
ConversationView { id; otherKid{id,name}; otherMom{id,firstName}; myMom{id,firstName}; lastMessage: MessageView|null; unread: number }
MessageView { id; conversationId; senderId: string|null /*null = system*/; kind: 'text'|'meetup'|'system'; body; meetup: MeetupView|null; createdAt }
MeetupView { id; conversationId; activitySlug; activityName; place; startsAt; endsAt; status: 'proposed'|'confirmed'|'done'|'cancelled'; proposedById; graduated: boolean }
Suggestion { activitySlug; activityName; startsAt; endsAt; label }
MutualView { id; name; momFirstName: string|null }
InviteView { code; expiresAt }
```

Fixed tag lists (in `packages/shared/src/tags.ts`; `tagLabel()` gives display names):
- Personality: warm, talkative, quiet, funny, organized, spontaneous, caring, direct, curious, homebody
- Hobbies: cooking, gardening, walking, k_dramas, bollywood, telenovelas, reality_tv, sewing, dancing, prayer_group, card_games, deal_hunting
- Tag-alongs: costco, asian_grocery, indian_grocery, latin_grocery, farmers_market, mall_walk, park_loop, garden_center, temple_church_gurdwara, fabric_store
- Countries: `COUNTRIES` in `countries.ts` (31 entries, each with a world region)

Note: the Explore feed doesn't currently return the other mom's personality tags, hobbies or free windows; it returns only `summary` and `sharedTags`. If a reference design shows more, tell me and we'll extend `ExploreItem`.

### API (already built; `api.*` wraps all of it)

`GET/PATCH /me` · `GET /mutuals` · `POST /mutuals/invites` · `POST /mutuals/invites/:code/accept` · `POST /moms` · `DELETE /moms/:id` · `GET /onboarding/:momId` · `POST /onboarding/:momId/messages {text}` · `POST /onboarding/:momId/finish` · `GET /explore?page=` · `POST /requests {toMomId, note?}` · `GET /requests?box=in|out` · `POST /requests/:id/accept|decline` · `GET /conversations` · `GET /conversations/:id/messages?before=` · `GET /conversations/:id/suggestions` · `POST /meetups` · `POST /meetups/:id/confirm` · `POST /meetups/:id/outcome {swappedNumbers, wantAgain}` · `GET /meetups/upcoming`

Socket events: client sends `message:send`; server pushes `message:new`, `meetup:updated`, `conversation:new`, `request:new`.

## Gotchas already found

- In this Chromium, `scrollIntoView` returns a Promise. **Never write an expression-bodied `useEffect`** like `useEffect(() => el.scrollIntoView())`; always use braces, or React crashes the page.
- The chat screen is `fixed` between the top of the viewport and the tab bar, so the window itself never scrolls. Keep that if you rework the chat layout.
- Times are formatted in the viewer's time zone; the API reads moms' windows in its `TZ` (America/Los_Angeles).
- The "why they'd click" reason may never arrive (no API key). The card must still look complete without it.

## Running it to check your work

There's no Supabase project or Anthropic key yet, so use the local demo stack (needs Docker and the local `postgres:16` image). Ports 3000 and 5173 are used by other processes on this machine, so use 3999 for the API and 5199 for the web app.

```bash
docker run -d --rm --name dd-verify -e POSTGRES_PASSWORD=pg -p 54329:5432 postgres:16
```

Create a file outside the repo (e.g. your scratchpad) called `api.env` with these test-only values:

```
DATABASE_URL=postgresql://postgres:pg@localhost:54329/postgres
DIRECT_URL=postgresql://postgres:pg@localhost:54329/postgres
SUPABASE_URL=http://localhost:54321
SUPABASE_JWT_SECRET=smoke-test-secret-smoke-test-secret
ANTHROPIC_API_KEY=sk-ant-dummy-for-smoke-test
WEB_ORIGIN=http://localhost:5173,http://localhost:5199
PORT=3999
TZ=America/Los_Angeles
```

Then, from `apps/api` with that env loaded: `npx prisma migrate deploy`, `npx tsx prisma/seed.ts`; insert a user `aaaaaaaa-0000-4000-8000-000000000001` with a finished mom; run `npx tsx prisma/link-demo.ts`; build with `npx nest build` and start with `node dist/main.js`. Run the web app with `VITE_API_URL=http://localhost:3999 npm run dev -w @dd/web -- --port 5199 --strictPort`.

To sign in without Supabase, sign an HS256 JWT with the secret above (sub = that user id, iss `http://localhost:54321/auth/v1`, aud `authenticated`) using `jose` from `apps/api`. Store it as a Supabase session in `localStorage['sb-localhost-auth-token']`. The `aaaaaaaa…`/Kulwant test user is mutuals with 12 seeded sample moms (Manjit 98, Harpreet 95, …), so Explore is full. Requests and Chats start empty: send a request, then sign a second token for sample kid `00000000-0000-4000-8000-000000000002` to accept it and see the chat.

Before you finish: `npm run typecheck`, `npm run lint`, `npm test` and `npm run build` from the repo root must pass. Screenshot each redesigned screen at phone width (375×812) and on desktop.

## What I want from you

1. Look at my reference images and say how each one maps to the screens above, including any screen they add or drop.
2. Update the design tokens in `index.css` and the shared components in `ui.tsx` first, then rework each page.
3. Keep every flow working: sign in, setup, interview, explore, request, accept, chat, plan, confirm, outcome, invite and delete mom.
4. Ask me before changing API contracts or removing a feature.
