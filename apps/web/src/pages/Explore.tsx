import { VoxelAvatar } from '../components/VoxelAvatar';
import { tagLabel } from '@dd/shared';
import type { AboutHerView, AskResult, AskSent, AskUpdateView, ConversationView, ExploreItem, MeetupView, RequestView } from '@dd/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useMemo, useRef, useState, type CSSProperties, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router';
import { moveBackdrop } from '../components/Backdrop';
import { Avatars, Drift, Thinking, Wire, sceneFor, transition, vt } from '../components/flow';
import { Empty, ErrorNote, Eyebrow, Halo, SendButton, Spinner } from '../components/ui';
import { api } from '../lib/api';
import { country, meetDay, meetMonth, meetTimes, meetWeekday } from '../lib/format';
import { useMe } from '../lib/hooks';

const REASONS_FOR_TOP = 10;
const MAX_POLLS = 8;
const MAX_CRITERIA = 6;
const BEST = 'Her best match';
const SUGGESTIONS = [
  BEST, 'Someone to walk with', 'Speaks her language', 'Loves a Costco run',
  'Free on Saturday mornings', 'Lives close by', 'Likes to cook', 'Into gardening',
];

type Stage = 'home' | 'compose' | 'thinking' | 'card';
interface Deck { ids: string[]; lines: Record<string, string>; known: Record<string, boolean> }

/** Where the holographic band sits for each stage, like the video's shifting light. */
const BAND: Record<Stage, [number, number, number]> = {
  home: [0, -10, 1], compose: [0, 60, 0.95], thinking: [0, 170, 0.9], card: [0, 230, 0.95],
};

// Survives leaving the tab, so coming back shows the last result instead of starting over.
const memory: { stage: Stage; deck: Deck | null; focus: number; more: number; criteria: string[]; result: AskResult | null } = {
  stage: 'home', deck: null, focus: 0, more: 0, criteria: [], result: null,
};
const STEP = 1; // matches added to the chain per tap

/**
 * Explore as an agent: say what she's looking for, watch it think, get a card. Keep adding to the ask (or take
 * things away) and it looks again. When nobody's profile says, the agent asks other kids about their moms.
 */
export function Explore() {
  const me = useMe();
  const qc = useQueryClient();
  const ready = me.data?.mom?.status === 'complete';
  const feed = useQuery({
    queryKey: ['explore'],
    queryFn: () => api.explore(0),
    enabled: ready,
    // Scores and the AI's reasons are written in the background; poll briefly until they land.
    refetchInterval: (q) => {
      const d = q.state.data;
      const waiting = !d?.length || d.slice(0, REASONS_FOR_TOP).some((i) => !i.reason);
      return waiting && q.state.dataUpdateCount < MAX_POLLS ? 4000 : false;
    },
  });
  const updates = useQuery({ queryKey: ['updates'], queryFn: api.updates, enabled: ready });
  const upcoming = useQuery({ queryKey: ['upcoming'], queryFn: api.upcoming, enabled: ready });
  const convs = useQuery({ queryKey: ['conversations'], queryFn: api.conversations, enabled: ready });
  const incoming = useQuery({ queryKey: ['requests', 'in'], queryFn: () => api.requests('in'), enabled: ready });
  const questions = useQuery({ queryKey: ['questions'], queryFn: api.questions, enabled: ready });

  const restored: Stage = memory.deck && memory.stage === 'card' ? 'card' : 'home';
  const [stage, setStageRaw] = useState<Stage>(restored);
  // Each step is a page in the browser's history (home → ask → matches), so Back walks back through them.
  const navigate = useNavigate();
  const location = useLocation();
  const step = (location.state as { step?: Stage } | null)?.step ?? 'home';
  const setStage = (s: Stage) => {
    setStageRaw(s);
    if (s === 'thinking') return; // a moment, not a page
    if (s === step) return;
    // Refining, or starting over from the matches, swaps the page instead of piling up history.
    const replace = step === 'card' && (s === 'card' || s === 'compose');
    navigate('/explore', { state: { step: s }, replace });
  };
  useEffect(() => {
    // Back (or forward) landed on another step: show it.
    if (stage === 'thinking') return;
    const target: Stage = step === 'card' && !memory.deck ? 'home' : step;
    // Nothing to show for that step any more (e.g. after a reload): make history say home too.
    if (target !== step) navigate('/explore', { state: { step: target }, replace: true });
    if (target !== stage) transition(() => { setOpenId(null); setStageRaw(target); });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);
  const [deck, setDeck] = useState<Deck | null>(restored === 'home' ? null : memory.deck);
  const [focus, setFocus] = useState(memory.focus);
  const [more, setMore] = useState(restored === 'home' ? 0 : memory.more); // how far down the chain you've gone
  const chainEnd = useRef<HTMLDivElement>(null);
  const [criteria, setCriteria] = useState<string[]>(restored === 'home' ? [] : memory.criteria);
  const [result, setResult] = useState<AskResult | null>(restored === 'home' ? null : memory.result);
  const [openId, setOpenId] = useState<string | null>(null);
  const open = openId !== null;
  const ask = useMutation({ mutationFn: (c: string[]) => api.ask(c), onSuccess: setResult });

  useEffect(() => { Object.assign(memory, { stage, deck, focus, more, criteria, result }); }, [stage, deck, focus, more, criteria, result]);
  // Each new match in the chain slides into view.
  useEffect(() => { if (more) chainEnd.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }); }, [more]);
  useEffect(() => moveBackdrop(open ? null : BAND[stage]), [stage, open]);

  // Answers to your asks are marked seen a moment after you've had a chance to see them on home.
  const unseen = updates.data?.some((u) => !u.seen) ?? false;
  useEffect(() => {
    if (stage !== 'home' || !unseen) return;
    const t = setTimeout(() => {
      void api.markUpdatesSeen().then(() => qc.setQueryData<AskUpdateView[]>(['updates'], (l) => l?.map((u) => ({ ...u, seen: true }))));
    }, 2500);
    return () => clearTimeout(t);
  }, [stage, unseen, qc]);

  const byId = useMemo(() => new Map((feed.data ?? []).map((i) => [i.momId, i])), [feed.data]);
  const cards = (deck?.ids ?? []).map((id) => byId.get(id)).filter((i): i is ExploreItem => !!i);
  const current = cards[focus] ?? cards[0];
  const rest = cards.filter((c) => c.momId !== current?.momId);
  const chain = rest.slice(0, more);
  const opened = openId ? byId.get(openId) : undefined;

  if (me.isPending) return <Spinner />;
  if (!ready) return <Navigate to="/" replace />;

  const kid = me.data!.name.split(' ')[0];
  const confirmed = (upcoming.data ?? []).filter((m) => m.status === 'confirmed');
  // Chats with no confirmed tag-along yet: still being planned, so they belong in the inbox.
  const planning = (convs.data ?? []).filter((c) => !confirmed.some((m) => m.conversationId === c.id));
  const mom = me.data!.mom!.firstName;
  const items = feed.data ?? [];
  const lineFor = (i: ExploreItem) => deck?.lines[i.momId] ?? i.reason ?? i.summary;
  const go = (s: Stage) => transition(() => setStage(s));

  /** Looks again with this ask. An empty ask means "her best match": the feed's own order. */
  function run(next: string[]) {
    ask.reset();
    setResult(null);
    if (next.length) ask.mutate(next);
    transition(() => {
      setOpenId(null);
      setCriteria(next);
      setStage('thinking');
    });
  }
  const submit = (text: string) => {
    const t = text.trim();
    if (t.length < 2) return;
    run(t === BEST ? [] : [t]);
  };
  const add = (text: string) => {
    const t = text.trim();
    if (t.length < 2 || criteria.some((c) => c.toLowerCase() === t.toLowerCase())) return;
    run([...criteria, t].slice(-MAX_CRITERIA));
  };
  const remove = (i: number) => run(criteria.filter((_, n) => n !== i));
  const restart = () => transition(() => {
    setOpenId(null);
    setCriteria([]);
    setResult(null);
    setStage('compose');
  });

  const answered = feed.isSuccess && (!criteria.length || !ask.isPending);
  function finish() {
    const picks = criteria.length ? result?.picks ?? [] : [];
    const pickIds = picks.map((p) => p.momId);
    const next: Deck = {
      ids: [...pickIds, ...items.map((i) => i.momId).filter((id) => !pickIds.includes(id))],
      lines: Object.fromEntries(picks.map((p) => [p.momId, p.line])),
      known: Object.fromEntries(picks.map((p) => [p.momId, p.known])),
    };
    transition(() => {
      setDeck(next);
      setFocus(0);
      setMore(0);
      setStage('card');
    });
  }


  /** Straight to one mom's card, e.g. from "Minji says Young-hee loves salsa". */
  function meet(u: AskUpdateView) {
    if (!byId.has(u.momId)) return;
    const line = `${u.kidName.split(' ')[0]} says yes, she's into ${u.topic}.${u.detail ? ` “${u.detail}”` : ''}`;
    transition(() => {
      setCriteria([u.topic]);
      setResult(null);
      setDeck({ ids: [u.momId, ...items.map((i) => i.momId).filter((id) => id !== u.momId)], lines: { [u.momId]: line }, known: { [u.momId]: true } });
      setFocus(0);
      setStage('card');
    });
  }

  const statuses = [
    criteria.length ? `Reading “${criteria[criteria.length - 1]}”` : `Reading ${mom}'s week`,
    `Looking through ${items.length || 'your mutuals’'} moms`,
    criteria.length > 1 ? `Checking all ${criteria.length} things you asked for` : 'Checking languages and hometowns',
    'Lining up free mornings',
    'Finding her people',
  ];
  const refine = criteria.length ? result?.refine ?? [] : SUGGESTIONS.filter((s) => s !== BEST);

  return (
    <div style={{ animation: 'none' }} className="pb-6">
      {stage === 'home' && (
        <div className="flex min-h-[calc(var(--app-h,100dvh)-10rem)] flex-col pb-24">
          <div className="mt-[8vh]">
            <p className="text-[13px] text-muted" style={{ animation: 'dd-rise 0.9s var(--ease-out-soft) 0.35s both' }}>{today()}</p>
            <h1 className="mt-1 font-display text-[36px] font-light leading-[1.08] tracking-[-0.03em]" style={{ animation: 'dd-rise 1s var(--ease-out-soft) 0.45s both' }}>
              {greeting()},<br />{kid}
            </h1>
          </div>
          <div className="mt-7 space-y-2" style={{ animation: 'dd-rise 1s var(--ease-out-soft) 0.6s both' }}>
            <Eyebrow className="px-1">Inbox</Eyebrow>
            <Link to="/mom" className="glass flex items-center gap-3 rounded-[22px] px-4 py-3 transition active:scale-[0.99]">
              <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[14px] font-semibold ${questions.data?.length ? 'bg-iris text-white' : 'bg-white/70 text-muted'}`}>{questions.data?.length ?? 0}</span>
              <span className="flex-1 text-[14px] leading-snug">
                {questions.data?.length ? `${questions.data.length === 1 ? 'A kid has a question' : 'Kids have questions'} about ${mom}` : `No questions about ${mom} right now`}
                <span className="block text-[12px] text-muted">Answer to help her get found</span>
              </span>
              <span className="text-muted">›</span>
            </Link>
            {(incoming.data ?? []).filter((r) => r.status === 'pending').map((r) => <RequestRow key={r.id} r={r} />)}
            {planning.map((c) => (
              <Link key={c.id} to={`/chats/${c.id}`} className="glass flex items-center gap-3 rounded-[22px] px-3.5 py-3 transition active:scale-[0.99]">
                <VoxelAvatar id={c.otherKid.id} kind="kid" name={c.otherKid.name} size={36} />
                <span className="min-w-0 flex-1 text-[14px] leading-snug">
                  {c.otherKid.name.split(' ')[0]} accepted: {mom} + {c.otherMom.firstName}
                  <span className="block truncate text-[12px] text-muted">{upcoming.data?.some((m) => m.conversationId === c.id) ? 'Tag-along proposed, waiting for a yes' : 'Plan a tag-along together'}</span>
                </span>
                {c.unread > 0 ? <span className="min-w-5 rounded-full bg-iris px-1.5 text-center text-[11px] leading-5 text-white">{c.unread}</span> : <span className="text-muted">›</span>}
              </Link>
            ))}
            {updates.data?.filter((u) => u.answer === 'yes').slice(0, 3).map((u) => <Update key={u.id} u={u} canMeet={byId.has(u.momId)} onMeet={() => meet(u)} />)}
            {!!updates.data?.some((u) => u.answer !== 'yes') && (
              <p className="px-1 text-[12px] text-muted">
                {updates.data.filter((u) => u.answer !== 'yes').length} other {updates.data.filter((u) => u.answer !== 'yes').length === 1 ? 'kid' : 'kids'} said no or weren't sure.
              </p>
            )}

            <Eyebrow className="px-1 pt-4">Meetups</Eyebrow>
            {/* Only tag-alongs both kids have confirmed. */}
            {confirmed.map((m) => <MeetupRow key={m.id} m={m} conv={convs.data?.find((c) => c.id === m.conversationId)} />)}
            {!confirmed.length && (
              <p className="rounded-[22px] border border-white/70 bg-white/35 px-4 py-3 text-[13px] text-muted">
                No meetups yet. Once you and another kid confirm a tag-along, it shows up here.
              </p>
            )}
          </div>
        </div>
      )}

      {stage !== 'home' && stage !== 'compose' && (
        <AskBar mom={mom} criteria={criteria} busy={ask.isPending} onAdd={add} onRemove={remove} onRestart={restart} />
      )}

      {stage === 'compose' && (
        <div className="flex min-h-[calc(var(--app-h,100dvh)-20rem)] flex-col items-center">
          <div className="relative mt-[12vh] flex flex-col items-center">
            <Halo size={200} className="absolute top-2 opacity-70" />
            <p className="relative max-w-[17em] px-4 text-center text-[21px] font-light leading-snug tracking-[-0.01em]" style={{ animation: 'dd-rise 1s var(--ease-out-soft) 0.15s both' }}>
              {kid}, <span className="text-muted">{mom}'s card is ready. Who should she meet?</span>
            </p>
            <p className="relative mt-3 px-6 text-center text-[13px] text-muted" style={{ animation: 'dd-rise 1s var(--ease-out-soft) 0.3s both' }}>
              Start with one thing. You can keep adding after.
            </p>
          </div>
        </div>
      )}

      {stage === 'thinking' && (
        <>
          <Wire />
          <Thinking ready={answered} onDone={finish} statuses={statuses} />
        </>
      )}

      {stage === 'card' && !current && (
        <div className="mt-6 animate-rise">
          <Empty title="No matches yet">
            Matches come from your mutuals' moms. <Link className="font-medium text-iris" to="/me">Invite a mutual</Link> and
            they'll show up here once their mom's profile is done.
          </Empty>
        </div>
      )}

      {stage === 'card' && result?.asked && <AskedNote asked={result.asked} />}

      {stage === 'card' && current && (
        <>
          <Wire />
          <MatchCard
            key={current.momId} item={current} line={lineFor(current)} named={openId !== current.momId}
            guess={deck?.known[current.momId] === false} onOpen={() => transition(() => setOpenId(current.momId))}
          />
          {refine.length > 0 && (
            <div className="mt-3 animate-rise [animation-delay:650ms]">
              <p className="mb-1 text-center text-[12px] text-muted">Add to what she's looking for</p>
              <Drift items={refine.map((r) => ({ key: r, label: `+ ${r}` }))} onPick={add} />
            </div>
          )}
          {/* One chain down: each tap adds the next match below, and you can scroll back up through them. */}
          {chain.map((c) => (
            <div key={c.momId} className="animate-rise">
              <Wire />
              <NextCard item={c} line={lineFor(c)} named={openId !== c.momId} onOpen={() => transition(() => setOpenId(c.momId))} />
            </div>
          ))}
          <div ref={chainEnd}>
            <Wire delay={400} />
            {more < rest.length ? (
              <button
                type="button" onClick={() => setMore((m) => Math.min(rest.length, m + STEP))}
                className="glass mx-auto -mt-1 flex animate-rise items-center gap-2 rounded-full py-2 pl-4 pr-3 text-[13.5px] font-medium text-ink/80 transition hover:bg-white/85 active:scale-95 [animation-delay:500ms]"
              >
                Next match
                <span className="rounded-full bg-ink/8 px-2 py-0.5 text-[11px] font-normal text-muted">{rest.length - more} more</span>
              </button>
            ) : (
              <p className="mx-auto -mt-1 w-fit animate-rise rounded-full bg-white/50 px-4 py-2 text-[12.5px] text-muted">
                That's everyone in your network for now
              </p>
            )}
          </div>
          {result?.source === 'keywords' && (
            <p className="mt-2 animate-rise-sm text-center text-[11px] text-muted">The AI is offline, so this was matched on keywords.</p>
          )}
        </>
      )}

      {(stage === 'home' || stage === 'compose') && (
        <Composer
          stage={stage} mom={mom} busy={ask.isPending}
          onFocus={() => stage === 'home' && go('compose')}
          onSubmit={submit}
        />
      )}

      <ErrorNote error={feed.error ?? (ask.error && stage !== 'thinking' ? ask.error : null)} />

      {opened && (
        <Detail item={opened} line={lineFor(opened)} mom={mom} onClose={() => transition(() => setOpenId(null))} />
      )}
    </div>
  );
}

const today = () => new Date().toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
}

/**
 * What she's looking for, pinned at the top: one pill per thing asked, newest last. Take one away with ×, add
 * another with +, or start over. Every change looks again. The input bar flies up and becomes this.
 */
function AskBar({ mom, criteria, busy, onAdd, onRemove, onRestart }: {
  mom: string; criteria: string[]; busy: boolean; onAdd: (t: string) => void; onRemove: (i: number) => void; onRestart: () => void;
}) {
  const [adding, setAdding] = useState(false);
  const [text, setText] = useState('');
  return (
    <div className="glass glass-strong mx-auto mt-4 w-full rounded-[24px] p-2.5" style={vt('composer')}>
      <div className="flex items-center justify-between px-1.5 pb-2">
        <span className="text-[11px] text-muted">{mom} is looking for</span>
        <button type="button" onClick={onRestart} className="rounded-full bg-white/70 px-2.5 py-0.5 text-[11px] text-ink/60 transition hover:text-ink">Start over</button>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {criteria.length === 0 && <span className="rounded-full bg-ink px-3 py-1.5 text-[13px] text-white">{BEST}</span>}
        {criteria.map((c, i) => (
          <span key={c} className="pop inline-flex items-center gap-1 rounded-full bg-ink py-1.5 pl-3 pr-1.5 text-[13px] text-white">
            {c}
            <button type="button" disabled={busy} onClick={() => onRemove(i)} aria-label={`Remove ${c}`} className="flex h-5 w-5 items-center justify-center rounded-full bg-white/20 text-[12px] leading-none transition hover:bg-white/35">×</button>
          </span>
        ))}
        {adding ? (
          <form
            className="flex min-w-[10rem] flex-1"
            onSubmit={(e) => {
              e.preventDefault();
              onAdd(text);
              setText('');
              setAdding(false);
            }}
          >
            <input
              autoFocus value={text} maxLength={120} onChange={(e) => setText(e.target.value)} onBlur={() => !text && setAdding(false)}
              placeholder="and also…" className="w-full rounded-full border border-ink/15 bg-white px-3 py-1.5 text-[13px] outline-none"
            />
          </form>
        ) : (
          criteria.length < MAX_CRITERIA && (
            <button type="button" disabled={busy} onClick={() => setAdding(true)} className="rounded-full border border-dashed border-ink/25 px-3 py-1.5 text-[13px] text-ink/60 transition hover:bg-white">
              + Add
            </button>
          )
        )}
      </div>
    </div>
  );
}

/** "Nobody's said yet, so I asked these kids." Hangs off the ask bar. */
function AskedNote({ asked }: { asked: AskSent }) {
  const names = asked.kids.map((k) => k.name.split(' ')[0]);
  const who = names.length > 2 ? `${names.slice(0, 2).join(', ')} and ${names.length - 2} more` : names.join(' and ');
  return (
    <div className="mx-auto mt-3 flex w-[88%] animate-rise items-center gap-3 rounded-[20px] border border-white/70 bg-white/45 px-3 py-2.5 backdrop-blur-xl">
      <Avatars people={asked.kids.map((k) => ({ id: k.id, name: k.name, kind: 'kid' as const }))} className="shrink-0" />
      <p className="text-[12.5px] leading-snug text-ink/80">
        Nobody's profile says <span className="font-medium">{asked.topic}</span> yet, so I asked {who}. Their answers show up on your home screen.
      </p>
    </div>
  );
}

/** Someone wants to meet your mom: opens your chats, where you say yes or not now. */
function RequestRow({ r }: { r: RequestView }) {
  const kid = r.fromKid.name.split(' ')[0];
  return (
    <Link to="/chats" className="glass flex items-center gap-3 rounded-[22px] px-3.5 py-3 transition active:scale-[0.99]">
      <span className="relative flex shrink-0">
        <VoxelAvatar id={r.fromKid.id} kind="kid" name={kid} size={36} />
        <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-iris" aria-label="New" />
      </span>
      <span className="min-w-0 flex-1 text-[14px] leading-snug">
        {kid} wants {r.fromMom.firstName} to meet {r.toMom.firstName}
        {r.note && <span className="block truncate text-[12px] italic text-muted">“{r.note}”</span>}
      </span>
      <span className="text-muted">›</span>
    </Link>
  );
}

/** A planned tag-along: the day on a little calendar leaf, what and where, and who's coming. */
function MeetupRow({ m, conv }: { m: MeetupView; conv?: ConversationView }) {
  return (
    <Link to={`/chats/${m.conversationId}`} className="glass relative flex items-center gap-3 overflow-hidden rounded-[22px] px-3.5 py-3 transition active:scale-[0.99]">
      <span className="pointer-events-none absolute -right-8 -top-10 -z-10 h-28 w-28 rounded-full bg-gradient-to-br from-peach via-rose to-lilac opacity-50 blur-2xl" />
      <span className="flex w-11 shrink-0 flex-col items-center overflow-hidden rounded-[12px] bg-white/80 text-center leading-none shadow-sm">
        <span className="w-full bg-iris py-0.5 text-[9px] font-semibold uppercase tracking-wider text-white">{meetMonth(m.startsAt)}</span>
        <span className="pt-1 text-[17px] font-semibold">{meetDay(m.startsAt)}</span>
        <span className="pb-1 text-[9px] text-muted">{meetWeekday(m.startsAt)}</span>
      </span>
      <span className="min-w-0 flex-1 text-[14px] leading-snug">
        <span className="font-medium">{m.activityName}</span>{conv ? ` with ${conv.otherMom.firstName}` : ''}
        <span className="block truncate text-[12px] text-muted">{meetTimes(m.startsAt, m.endsAt)} · {m.place}</span>
        <span className="block text-[11.5px] text-iris">{m.status === 'confirmed' ? 'Confirmed · remind your mom!' : 'Waiting for the other kid to confirm'}</span>
      </span>
      {conv && <VoxelAvatar id={conv.otherKid.id} kind="kid" name={conv.otherKid.name} size={30} />}
    </Link>
  );
}

/** One answer to your ask: "Minji says Young-hee is into salsa dancing." */
function Update({ u, canMeet, onMeet }: { u: AskUpdateView; canMeet: boolean; onMeet: () => void }) {
  const kid = u.kidName.split(' ')[0];
  const text = u.answer === 'yes' ? `${kid} says ${u.momFirstName} is into ${u.topic}`
    : u.answer === 'no' ? `${kid} says ${u.momFirstName} isn't into ${u.topic}`
      : `${kid} isn't sure if ${u.momFirstName} is into ${u.topic}`;
  return (
    <div className={`glass flex items-center gap-3 rounded-[22px] px-3.5 py-3 ${u.answer === 'yes' ? '' : 'opacity-75'}`}>
      <span className="relative flex shrink-0">
        <VoxelAvatar id={u.kidId} kind="kid" name={kid} size={36} />
        {!u.seen && <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-iris" aria-label="New" />}
      </span>
      <p className="min-w-0 flex-1 text-[14px] leading-snug">
        {text}
        {u.detail && <span className="block truncate text-[12px] italic text-muted">“{u.detail}”</span>}
      </p>
      {u.answer === 'yes' && canMeet && (
        <button type="button" onClick={onMeet} className="shrink-0 rounded-full bg-ink px-3 py-1.5 text-[12px] font-medium text-white transition active:scale-95">Meet her</button>
      )}
    </div>
  );
}

/** The bottom bar: tap to start, then type what you're looking for. */
function Composer({ stage, mom, busy, onFocus, onSubmit }: {
  stage: Stage; mom: string; busy: boolean; onFocus: () => void; onSubmit: (prompt: string) => void;
}) {
  const [text, setText] = useState('');
  const submit = (e: FormEvent) => {
    e.preventDefault();
    onSubmit(text);
  };
  return (
    <div className="fixed inset-x-0 bottom-4 z-10 mx-auto max-w-md px-4">
      {stage === 'compose' && (
        <div className="mb-2" style={{ animation: 'dd-rise 0.9s var(--ease-out-soft) 0.3s both' }}>
          <Drift items={SUGGESTIONS.map((s) => ({ key: s, label: s }))} onPick={onSubmit} />
        </div>
      )}
      <form
        onSubmit={submit}
        className={stage === 'home' ? 'slide-up flex gap-2 [animation-delay:900ms]' : 'flex gap-2'}
        style={vt('composer')}
      >
        <div className="glass glass-strong flex flex-1 items-center gap-1 rounded-full p-1.5 pl-2">
          {stage === 'compose' && (
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xl font-light text-ink/60">+</span>
          )}
          <input
            autoFocus={stage === 'compose'}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onFocus={onFocus}
            maxLength={200}
            placeholder={stage === 'home' ? 'Type a message' : `Who should ${mom} meet?`}
            className={`h-10 min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-muted/80 ${stage === 'home' ? 'pl-3 text-center' : ''}`}
          />
          {stage === 'compose' && <SendButton disabled={text.trim().length < 2 || busy} className="h-10 w-10" />}
        </div>
        {stage === 'home' && (
          <span className="glass glass-strong flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-full text-ink/60" aria-hidden>
            <svg width="14" height="18" viewBox="0 0 14 18" fill="none"><rect x="4" y="1" width="6" height="10" rx="3" stroke="currentColor" strokeWidth="1.4" /><path d="M1.5 8.5a5.5 5.5 0 0011 0M7 14v3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" /></svg>
          </span>
        )}
      </form>
    </div>
  );
}

/** The result card: a photo-like scene, the copy front and centre, an Open button. */
/** `named` gives it the morph name; off while the full-screen card holds that name, since names must be unique. */
/** `guess` marks her as the closest so far, when nothing we know says she fits the ask yet. */
function MatchCard({ item, line, small, named = true, guess, onOpen }: {
  item: ExploreItem; line: string; small?: boolean; named?: boolean; guess?: boolean; onOpen: () => void;
}) {
  return (
    <div className="materialize relative mx-auto transition-[width] duration-700" style={{ width: small ? '54%' : '80%', ...(named ? vt(`card-${item.momId}`) : {}) }}>
      <button
        type="button" onClick={onOpen}
        className={`${sceneFor(item.momId)} relative flex w-full flex-col justify-end overflow-hidden rounded-[26px] border border-white/60 text-left text-white shadow-[0_26px_50px_-22px_rgb(20_30_60/0.65)] ${small ? 'aspect-[4/5] p-4' : 'min-h-[400px] p-5'}`}
      >
        <span className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/10 to-transparent" />
        {guess && !small && <span className="absolute left-4 top-4 rounded-full border border-white/25 bg-white/15 px-2.5 py-1 text-[11px] backdrop-blur-xl">Closest so far</span>}
        <span className="relative flex items-center gap-2 text-[10px] uppercase tracking-[0.16em] text-white/70">
          <VoxelAvatar id={item.kidId} kind="kid" name={item.kidName} size={small ? 22 : 28} />
          {item.kidName}'s mom
        </span>
        <span className={`relative mt-1 font-semibold leading-[1.02] tracking-[-0.02em] ${small ? 'text-[20px]' : 'text-[30px]'}`}>{item.firstName}</span>
        <span className={`relative mt-2 text-white/90 ${small ? 'line-clamp-3 text-[11.5px] leading-snug' : 'text-[15.5px] leading-snug'}`}>{line}</span>
        {!small && (
          <span className={`relative mt-4 block rounded-full py-2.5 text-center text-[14px] font-medium ${item.requested ? 'bg-white/20 text-white' : 'bg-white text-ink'}`}>
            {item.requested ? `Request sent to ${item.kidName}` : `Open · ask about ${item.firstName}`}
          </span>
        )}
      </button>
      {/* The friends who connect you to her kid, faces only. */}
      {item.via.length > 0 && (
        <Avatars people={item.via.map((v) => ({ id: v.id, name: v.name, kind: 'kid' as const }))} size={32} className="pop absolute -right-4 -top-4 [animation-delay:600ms]" />
      )}
    </div>
  );
}

/**
 * A match further down the chain: enough to decide whether to open her. Her kid's face and name, the one-line
 * why, what she shares with your mom, and the friends who connect you.
 */
function NextCard({ item, line, named, onOpen }: { item: ExploreItem; line: string; named: boolean; onOpen: () => void }) {
  const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
  const shared = [item.languages[0] && `Speaks ${cap(item.languages[0])}`, ...item.sharedTags.map((t) => cap(tagLabel(t)))].filter(Boolean).slice(0, 3) as string[];
  return (
    <div className="relative mx-auto w-[80%]" style={named ? vt(`card-${item.momId}`) : undefined}>
      <button
        type="button" onClick={onOpen}
        className={`${sceneFor(item.momId)} relative flex w-full flex-col overflow-hidden rounded-[22px] border border-white/60 p-4 text-left text-white shadow-[0_20px_40px_-20px_rgb(20_30_60/0.6)]`}
      >
        <span className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/35 to-black/10" />
        <span className="relative flex items-center gap-2 text-[10px] uppercase tracking-[0.16em] text-white/70">
          <VoxelAvatar id={item.kidId} kind="kid" name={item.kidName} size={24} />
          {item.kidName.split(' ')[0]}'s mom
        </span>
        <span className="relative mt-2 block min-w-0">
          <span className="block text-[22px] font-semibold leading-tight tracking-[-0.02em]">{item.firstName}</span>
          <span className="block text-[12px] text-white/70">{country(item.country)}</span>
        </span>
        <span className="relative mt-2 line-clamp-2 text-[13.5px] leading-snug text-white/90">{line}</span>
        {shared.length > 0 && (
          <span className="relative mt-3 flex flex-wrap gap-1.5">
            {shared.map((t) => <span key={t} className="rounded-full border border-white/20 bg-white/12 px-2.5 py-1 text-[11px] backdrop-blur-xl">{t}</span>)}
          </span>
        )}
      </button>
      {item.via.length > 0 && (
        <Avatars people={item.via.map((v) => ({ id: v.id, name: v.name, kind: 'kid' as const }))} size={28} className="absolute -right-3 -top-3" />
      )}
    </div>
  );
}

type Turn = { role: 'user' | 'assistant'; content: string; askKid?: AboutHerView['askKid']; asked?: boolean };
// Each mom's chat survives closing and reopening her card.
const chats = new Map<string, Turn[]>();

/**
 * Full-screen card, like "Tokyo at night": her story, then a chat with the agent about her. Ask anything; when it
 * doesn't know, it offers to ask her kid. Then set them up.
 */
function Detail({ item, line, mom, onClose }: { item: ExploreItem; line: string; mom: string; onClose: () => void }) {
  const qc = useQueryClient();
  const [noting, setNoting] = useState(false);
  const [note, setNote] = useState('');
  const [text, setText] = useState('');
  const [thread, setThread] = useState<Turn[]>(chats.get(item.momId) ?? []);
  const end = useRef<HTMLDivElement>(null);
  const kid = item.kidName.split(' ')[0];

  useEffect(() => {
    chats.set(item.momId, thread);
    if (thread.length) end.current?.scrollIntoView({ behavior: 'smooth' });
  }, [thread, item.momId]);

  const send = useMutation({
    mutationFn: () => api.sendRequest(item.momId, note.trim()),
    onSuccess: () => {
      qc.setQueryData<ExploreItem[]>(['explore'], (list) => list?.map((i) => (i.momId === item.momId ? { ...i, requested: true } : i)));
      qc.invalidateQueries({ queryKey: ['requests', 'out'] });
      setNoting(false);
    },
  });
  // Once she's set up, watch for the other kid's yes, then the button opens the chat.
  const navigate = useNavigate();
  const out = useQuery({
    queryKey: ['requests', 'out'], queryFn: () => api.requests('out'), enabled: !!item.requested,
    refetchInterval: (q) => (q.state.data?.some((r) => r.toMom.id === item.momId && r.conversationId) ? false : 1000),
  });
  const accepted = out.data?.find((r) => r.toMom.id === item.momId && r.status === 'accepted' && r.conversationId);
  const about = useMutation({
    mutationFn: (q: string) => api.aboutHer(item.momId, q, thread.map(({ role, content }) => ({ role, content }))),
    onSuccess: (a) => setThread((t) => [...t, { role: 'assistant', content: a.answer, askKid: a.askKid }]),
    onError: (e) => setThread((t) => [...t, { role: 'assistant', content: `Sorry, I couldn't answer that: ${(e as Error).message}` }]),
  });
  const askKid = useMutation({
    mutationFn: (k: NonNullable<Turn['askKid']>) => api.askKid(item.momId, k.topic, k.question),
    onSuccess: (sent, k) => setThread((t) => [
      ...t.map((x) => (x.askKid === k ? { ...x, asked: true } : x)),
      { role: 'assistant', content: sent ? `Done! I asked ${kid}. Their answer will show up on your home screen.` : `Someone already asked ${kid} about that. Their answer will show up once they reply.` },
    ]),
  });

  function ask(q: string) {
    const t = q.trim();
    if (t.length < 2 || about.isPending) return;
    setThread((th) => [...th, { role: 'user', content: t }]);
    setText('');
    about.mutate(t);
  }

  const circle = 'flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-white/20 bg-white/12 text-xl text-white backdrop-blur-xl transition active:scale-90';
  const starters = [`What's ${item.firstName} like?`, 'When is she free?', `Would she get along with ${mom}?`, 'What does she do for fun?'];

  return (
    <div className={`${sceneFor(item.momId)} fixed inset-0 z-40 mx-auto flex max-w-md flex-col overflow-hidden`} style={vt(`card-${item.momId}`)}>
      <span className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-black/5" />
      <div className="relative flex-1 overflow-y-auto px-6 text-white">
        <div className="stagger flex min-h-full flex-col justify-end pb-4 pt-[22vh]" style={{ '--stagger-base': '250ms' } as CSSProperties}>
          <span className="flex w-fit items-center gap-2 rounded-full border border-white/20 bg-white/12 py-1 pl-1 pr-3 text-[11px] backdrop-blur-xl">
            <VoxelAvatar id={item.kidId} kind="kid" name={item.kidName} size={26} />
            {item.kidName}'s mom · {country(item.country)}
          </span>
          <h2 className="mt-3 text-[44px] font-semibold leading-none tracking-[-0.03em]">{item.firstName}</h2>
          <p className="mt-3 text-[17px] leading-snug text-white/92">{line}</p>
          {item.summary && item.summary !== line && <p className="mt-3 text-[14px] leading-snug text-white/65">{item.summary}</p>}

          <div className="mt-6 space-y-2">
            <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-white/55">Ask about {item.firstName}</p>
            {thread.map((t, i) => (
              <div key={i} className={`flex animate-rise-sm ${t.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[85%] rounded-[20px] px-3.5 py-2.5 text-[14.5px] leading-snug ${t.role === 'user' ? 'rounded-br-md bg-white text-ink' : 'rounded-bl-md border border-white/15 bg-white/12 backdrop-blur-xl'}`}>
                  {t.content}
                  {t.askKid && !t.asked && (
                    <button
                      type="button" disabled={askKid.isPending} onClick={() => askKid.mutate(t.askKid!)}
                      className="mt-2 block rounded-full bg-white px-3 py-1.5 text-[12.5px] font-medium text-ink transition active:scale-95"
                    >
                      Ask {t.askKid.kidName.split(' ')[0]}: “{t.askKid.question}”
                    </button>
                  )}
                </div>
              </div>
            ))}
            {about.isPending && (
              <div className="flex"><span className="rounded-[20px] rounded-bl-md border border-white/15 bg-white/12 px-4 py-3 backdrop-blur-xl"><span className="breathe block h-2 w-6 rounded-full bg-white/70" /></span></div>
            )}
            {!thread.length && (
              <div className="flex flex-wrap gap-2">
                {starters.map((q) => (
                  <button key={q} type="button" onClick={() => ask(q)} className="rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[13px] backdrop-blur-xl transition active:scale-95">{q}</button>
                ))}
              </div>
            )}
            <div ref={end} />
          </div>
        </div>
      </div>

      <div className="relative px-6 pb-8 pt-2 text-white">
        <form
          className="flex items-center gap-1 rounded-full border border-white/20 bg-white/12 p-1.5 pl-4 backdrop-blur-xl"
          onSubmit={(e) => {
            e.preventDefault();
            ask(text);
          }}
        >
          <input
            value={text} onChange={(e) => setText(e.target.value)} maxLength={300}
            placeholder={`Ask anything about ${item.firstName}`}
            className="h-9 min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-white/50"
          />
          <SendButton disabled={text.trim().length < 2 || about.isPending} className="h-9 w-9 bg-white text-ink hover:bg-white disabled:bg-white/30" />
        </form>
        {noting && !item.requested && (
          <textarea
            autoFocus rows={2} maxLength={280} value={note} onChange={(e) => setNote(e.target.value)}
            placeholder={`A note to ${kid} (optional)`}
            className="mt-3 w-full resize-none rounded-2xl border border-white/20 bg-white/10 px-4 py-3 text-[15px] text-white outline-none backdrop-blur-xl placeholder:text-white/50"
          />
        )}
        {send.error && <p className="mt-3 rounded-2xl bg-red-500/25 px-4 py-2 text-sm">{(send.error as Error).message}</p>}
        <div className="mt-3 flex items-center gap-3">
          <button type="button" onClick={onClose} aria-label="Back" className={circle}>‹</button>
          {accepted ? (
            <button
              type="button" onClick={() => navigate(`/chats/${accepted.conversationId}`)}
              className="pop flex h-14 flex-1 items-center gap-3 rounded-full bg-white py-1.5 pl-1.5 pr-4 text-left text-ink transition active:scale-[0.98]"
            >
              {/* Her kid's photo with a check: accepted. */}
              <span className="relative shrink-0">
                <VoxelAvatar id={item.kidId} kind="kid" name={item.kidName} size={44} spin={false} />
                <span className="absolute -bottom-0.5 -right-0.5 flex h-[18px] w-[18px] items-center justify-center rounded-full border-2 border-white bg-iris text-white">
                  <svg width="9" height="9" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M2.5 6.5l2.5 2.5 4.5-5.5" /></svg>
                </span>
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[15px] font-medium leading-tight">{kid} accepted</span>
                <span className="block truncate text-[12px] text-muted">Your chat is ready</span>
              </span>
              <span className="text-[13px] font-medium text-iris">Open ›</span>
            </button>
          ) : (
          <button
            type="button" disabled={item.requested || send.isPending} onClick={() => send.mutate()}
            className="flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-white text-[15px] font-medium text-ink transition active:scale-[0.98] disabled:bg-white/25 disabled:text-white"
          >
            <svg width="15" height="15" viewBox="0 0 16 16" fill="none"><path d="M14.5 1.5L7 9M14.5 1.5L10 14.5 7 9 1.5 6l13-4.5z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" /></svg>
            {item.requested ? `Sent to ${kid}, waiting for a yes…` : send.isPending ? 'Sending…' : 'Set them up'}
          </button>
          )}
          {/* The note is only for before you send; after that the pill gets the whole row. */}
          {!item.requested && (
            <button type="button" onClick={() => setNoting((v) => !v)} aria-label="Add a note" className={circle}>
              {noting ? '×' : '+'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
