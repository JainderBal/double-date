# Manual test: the whole Double Date pipeline

On a laptop the app shows inside an iPhone frame in the middle of the page (add `?noframe` to the URL to turn it off).
On a phone, or a window narrower than 700px, it fills the screen. Each step says what to do and what you should see.

## Before you start

- The demo stack must be running: API on `http://localhost:3999`, web on `http://localhost:5199`.
  There's no sign-in in the demo: the app is always the test kid **Jainder** (mom **Kulwant**).
  The API needs `DEMO_LOGIN=true` and a `SUPABASE_JWT_SECRET` in `apps/api/.env` to hand out that kid's token.
- **Real AI answers need an OpenRouter key.** Put `OPENROUTER_API_KEY=sk-or-...` in `apps/api/.env` (and optionally `OPENROUTER_MODEL`) and restart the API.
  Without one, everything still works on keyword matching, and Explore says "The AI is offline".
- Sample kids can't sign in, so two helpers play the other kids:

  ```bash
  npm run db:demo-ask -w @dd/api
  ```

  Sample kids ask the AI for things no profile covers ("someone who watches Korean dramas"). The AI asks around,
  and questions about Kulwant land in **Get to know Kulwant**.

  ```bash
  npm run db:demo-reply -w @dd/api
  ```

  Sample kids answer the AI's questions about their moms, accept requests sent to them, and confirm tag-alongs.

## 1. Opening loader

1. Reload. A frosted screen: the pearl, "Double Date", a thin line filling. After about 2 seconds it blurs away.

## 2. Home

1. Top left: the menu button (with a badge when chats or requests need you). Top right: your avatar (your circle).
2. The date and "Good evening, Jainder" rise in. There is no tab bar.
3. If kids asked about Kulwant: a card "Kids have questions about Kulwant". Tap it to go to step 4.
4. **Heard back**: answers to your earlier asks, e.g. "Divya says Lakshmi is into knitting sweaters" with **Meet her**.
   Only yeses get a card; "3 other kids said no or weren't sure" sums up the rest. A blue dot marks new ones and fades after a moment.

## 3. Find a friend (Explore)

1. Tap **Type a message**. The greeting blurs away; suggestion chips float above the input.
2. Type `Someone to walk with` and press Enter. The input flies to the top and becomes the **ask bar**:
   "Kulwant is looking for", your words as a dark pill, **+ Add**, and **Start over**.
3. Thinking: a line draws to a viewfinder, the counter climbs, status lines swap.
4. A card arrives under the ask bar. If nothing we know says she fits, it says **Closest so far**.
5. Under the card: **Add to what she's looking for**, floating chips built from the moms in your network
   ("+ Speaks Punjabi", "+ Does Costco runs", "+ Free Saturday mornings"). Tap one: it becomes a second pill and it searches again.
6. Tap **×** on a pill to take it away; it searches again. Remove the last one and you're back at the question.
7. Type something nobody's profile covers with **+ Add**, e.g. `badminton`. Under the ask bar:
   "Nobody's profile says badminton yet, so I asked Simran, Rohan and 3 more…" with their initials.
8. The **+** in the dotted halo branches into two more matches; tap one to make it the main card.

## 4. Ask about her, then set them up

1. Tap **Open · ask about [name]** on the card. It grows to full screen.
2. Under her story: **Ask about [name]** with starter chips ("What's she like?", "When is she free?"…). Tap one, or type a question.
3. The AI answers from her profile and from what kids have told it. Ask something it can't know (`Does she play badminton?`):
   it says it doesn't know yet and offers **Ask Simran: "Does your mom play badminton?"**. Tap it: "Done! I asked Simran."
4. Tap **+** to add a note, then **Set them up**. It changes to "Sent to [kid]".
5. Tap **‹** to go back to the card. Leave and come back: Explore reopens on your last result, chat included.

## 5. Get to know Kulwant

1. Menu → **Get to know Kulwant** (or the home card). It's a chat: the AI explains, then asks the first question
   with who's asking ("Simran is finding a friend for Harpreet") and **Yes / No / Not sure** buttons.
2. Tap **Yes**. Your answer appears in blue, the AI replies ("Love that! I'll let Simran know…") and asks the next one.
3. Or type in your own words: `nah not her thing` counts as no, `maybe` as not sure, anything else as yes with your words as the detail.
4. When you run out, it pulls more questions from topics other kids have asked about. When there are none:
   "That's everything for now" with **Check for more**.
5. As Simran (the asker) would see it: run `npm run db:demo-ask -w @dd/api -- "salsa dancing"`, answer in the app, and the
   answer shows on that kid's home under **Heard back**.

## 6. The other kid says yes

1. Open the menu. **Waiting on them** lists your sent request with a pulsing dot.
2. Run `npm run db:demo-reply -w @dd/api`. Within a moment, without reloading, it moves to **Talking now** and the menu button gets a badge.

## 7. Chat and plan a tag-along

1. Open the chat. Header: both moms' initials, "Kulwant + [mom]", "with [kid]", and a dark **Plan** button.
2. With no messages yet there are icebreaker chips ("Hi Simran! 👋"). Tap one to send it.
3. Your messages are blue on the right; theirs are white on the left. Messages in a row run together, with the time on the last one.
4. Tap **Plan** (or **+** beside the input). A sheet slides up with times that fit both moms. Pick one, enter a place, **Propose**.
5. A ticket-style card appears: the date on the left, the tag-along, time and place, and "Waiting for [kid] to confirm".
6. Run `npm run db:demo-reply -w @dd/api` again. The card flips to **Confirmed** live.
7. Tap **They swapped numbers**. It says "They don't need you anymore. 🎓".

## 8. Your circle

1. Tap your avatar (top right). Invite a friend (**Create invite link**, **Copy**), see your mutuals, rename yourself.

## 9. Edge cases

- **Empty prompt:** the send button stays disabled (2 characters minimum). At most 6 pills.
- **AI offline:** the interview (scripted questions, profile read from your answers), results, answers about her and the questions to other kids all still work, on keywords.
- **Time zones:** tag-along times show in the moms' time zone (the API's `TZ`), with the zone named when your browser is somewhere else, e.g. "10:00 AM–11:30 AM PST".
- **Already asked:** asking around about a topic skips moms someone already asked about. Tapping **Ask [kid]** twice says someone already asked.
- **Reduced motion:** turn on Reduce Motion in your OS and reload. Everything appears without animation and still works.
- **No matches:** a mom with no mutuals sees "No matches yet" with an invite link.
