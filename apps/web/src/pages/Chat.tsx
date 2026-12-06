import { TAGALONG_NAMES, TAGALONGS, WS, type MeetupView, type MessageView, type Suggestion, type Tagalong } from '@dd/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Fragment, useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router';
import { Button, ErrorNote, Field, Input, SendButton, Select, Spinner, Textarea, cx } from '../components/ui';
import { api } from '../lib/api';
import { clock, isoToLocal, localToIso, meetDay, meetMonth, meetTimes, meetWeekday } from '../lib/format';
import { useMe } from '../lib/hooks';
import { getSocket, sendMessage, type IncomingMessage } from '../lib/socket';
import { KidFace } from './Chats';

type Row = MessageView & { pending?: boolean; failed?: string };

/** The kids' chat about their moms: messages, tag-along cards, and a planner that slides up from the bottom. */
export function Chat() {
  const { id = '' } = useParams();
  const me = useMe();
  const qc = useQueryClient();
  const key = ['messages', id];
  const [text, setText] = useState('');
  const [planning, setPlanning] = useState(false);
  const bottom = useRef<HTMLDivElement>(null);

  const convs = useQuery({ queryKey: ['conversations'], queryFn: api.conversations });
  const conv = convs.data?.find((c) => c.id === id);
  const messages = useQuery({ queryKey: key, queryFn: () => api.messages(id) });

  // Opening the chat marks it read on the server; refresh the unread badges.
  useEffect(() => {
    if (messages.isSuccess) qc.invalidateQueries({ queryKey: ['conversations'] });
  }, [messages.isSuccess, qc]);

  useEffect(() => {
    const s = getSocket();
    const onMessage = (m: IncomingMessage) => {
      if (m.conversationId !== id) return;
      qc.setQueryData<Row[]>(key, (rows = []) => {
        const rest = rows.filter((r) => r.id !== m.id && r.id !== `pending:${m.clientId}`);
        return [...rest, m];
      });
    };
    const onMeetup = (mt: MeetupView) => {
      if (mt.conversationId !== id) return;
      qc.setQueryData<Row[]>(key, (rows = []) => rows.map((r) => (r.meetup?.id === mt.id ? { ...r, meetup: mt } : r)));
      qc.invalidateQueries({ queryKey: ['upcoming'] });
    };
    s.on(WS.messageNew, onMessage);
    s.on(WS.meetupUpdated, onMeetup);
    return () => {
      s.off(WS.messageNew, onMessage);
      s.off(WS.meetupUpdated, onMeetup);
    };
  }, [id, qc]);

  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.data?.length]);

  async function send(e?: FormEvent, preset?: string) {
    e?.preventDefault();
    const body = (preset ?? text).trim();
    if (!body || !me.data) return;
    const clientId = crypto.randomUUID();
    const optimistic: Row = {
      id: `pending:${clientId}`, conversationId: id, senderId: me.data.id, kind: 'text', body, meetup: null,
      createdAt: new Date().toISOString(), pending: true,
    };
    qc.setQueryData<Row[]>(key, (rows = []) => [...rows, optimistic]);
    if (!preset) setText('');
    const ack = await sendMessage(id, body, clientId);
    if (ack.error) {
      qc.setQueryData<Row[]>(key, (rows = []) => rows.map((r) => (r.id === optimistic.id ? { ...r, pending: false, failed: ack.error } : r)));
    }
  }

  const myId = me.data?.id;
  const rows = (messages.data as Row[] | undefined) ?? [];
  const other = conv?.otherKid.name.split(' ')[0] ?? 'them';
  const hasText = rows.some((r) => r.kind === 'text');

  return (
    <div className="fixed inset-x-0 top-0 bottom-0 z-30 mx-auto bg-mist/40 pt-[var(--safe-top,0px)] backdrop-blur-[1px] flex max-w-md flex-col">
      <header className="glass glass-strong mx-3 mt-3 flex items-center gap-2.5 rounded-[26px] py-2 pl-1.5 pr-2">
        <Link to="/explore" state={{ step: 'home' }} aria-label="Back to home" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-2xl text-muted transition hover:bg-white">‹</Link>
        {conv && <KidFace kid={conv.otherKid} size={34} />}
        <div className="min-w-0 flex-1">
          <p className="truncate text-[15px] font-medium">{conv ? `${conv.myMom.firstName} + ${conv.otherMom.firstName}` : 'Chat'}</p>
          {conv && <p className="truncate text-[12px] text-muted">with {conv.otherKid.name}</p>}
        </div>
        <button
          type="button" onClick={() => setPlanning(true)} aria-label="Plan a tag-along"
          className="flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-ink px-3.5 text-[13px] font-medium text-white transition active:scale-95"
        >
          <CalendarIcon /> Plan
        </button>
      </header>

      <div className="flex-1 overflow-y-auto px-4 pb-3 pt-4">
        {messages.isPending && <Spinner />}
        <ErrorNote error={messages.error} />
        {rows.map((m, i) => {
          const prev = rows[i - 1];
          const next = rows[i + 1];
          const newDay = !prev || dayOf(prev.createdAt) !== dayOf(m.createdAt);
          // Bubbles from the same person run together; only the last one in a run gets the tail and the time.
          const sameAsNext = next && next.kind === 'text' && m.kind === 'text' && next.senderId === m.senderId && dayOf(next.createdAt) === dayOf(m.createdAt);
          const sameAsPrev = prev && prev.kind === 'text' && m.kind === 'text' && prev.senderId === m.senderId && !newDay;
          return (
            <Fragment key={m.id}>
              {newDay && <p className="my-3 text-center text-[11px] font-medium uppercase tracking-[0.14em] text-muted">{dayLabel(m.createdAt)}</p>}
              {m.kind === 'system' ? (
                <p className="glass mx-auto my-3 w-fit max-w-[90%] animate-rise-sm rounded-full px-4 py-1.5 text-center text-[12px] text-ink/70">✦ {m.body}</p>
              ) : m.kind === 'meetup' && m.meetup ? (
                <MeetupCard meetup={m.meetup} myId={myId} otherName={other} />
              ) : (
                <Bubble m={m} mine={m.senderId === myId} last={!sameAsNext} first={!sameAsPrev} />
              )}
            </Fragment>
          );
        })}
        {messages.isSuccess && !hasText && (
          <div className="mt-6 flex animate-rise flex-col items-center gap-2 text-center">
            <p className="text-[13px] text-muted">Break the ice with {other}</p>
            <div className="flex flex-wrap justify-center gap-2">
              {[`Hi ${other}! 👋`, 'Our moms would get along so well', 'Free this weekend?'].map((s) => (
                <button key={s} type="button" onClick={() => void send(undefined, s)} className="glass rounded-full px-3.5 py-2 text-[13px] text-ink/80 transition active:scale-95">{s}</button>
              ))}
            </div>
          </div>
        )}
        <div ref={bottom} />
      </div>

      <form onSubmit={send} className="mx-3 mb-4 flex items-end gap-2">
        <button
          type="button" onClick={() => setPlanning(true)} aria-label="Plan a tag-along"
          className="glass glass-strong flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-full text-2xl font-light text-ink/60 transition active:scale-90"
        >
          +
        </button>
        <div className="glass glass-strong flex flex-1 items-end gap-1 rounded-[26px] p-1.5 pl-2">
          <Textarea
            rows={1} value={text} onChange={(e) => setText(e.target.value)} placeholder={`Message ${other}`}
            bare
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) void send(e);
            }}
          />
          <SendButton disabled={!text.trim()} className="h-10 w-10" />
        </div>
      </form>

      {planning && <Planner conversationId={id} onClose={() => setPlanning(false)} />}
    </div>
  );
}

const dayOf = (iso: string) => new Date(iso).toDateString();
function dayLabel(iso: string) {
  const d = new Date(iso);
  const today = new Date();
  const yesterday = new Date(Date.now() - 86400_000);
  if (d.toDateString() === today.toDateString()) return 'Today';
  if (d.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
}

function Bubble({ m, mine, first, last }: { m: Row; mine: boolean; first: boolean; last: boolean }) {
  return (
    <div className={cx('flex animate-rise-sm', mine ? 'justify-end' : 'justify-start', first ? 'mt-2.5' : 'mt-0.5')}>
      <div
        className={cx(
          'max-w-[78%] px-4 py-2.5 text-[15px] leading-snug transition-opacity duration-300',
          mine ? 'bg-gradient-to-br from-[#AE87AA] to-[#997791] text-white shadow-[0_8px_18px_-10px_rgb(153_119_145/0.7)]' : 'glass glass-strong',
          'rounded-[22px]',
          mine && !first && 'rounded-tr-[8px]', mine && !last && 'rounded-br-[8px]', mine && last && 'rounded-br-[6px]',
          !mine && !first && 'rounded-tl-[8px]', !mine && !last && 'rounded-bl-[8px]', !mine && last && 'rounded-bl-[6px]',
          m.pending && 'opacity-60',
        )}
      >
        <p className="whitespace-pre-wrap">{m.body}</p>
        {(last || m.failed) && (
          <p className={cx('mt-0.5 text-right text-[10px]', m.failed ? 'text-red-200' : mine ? 'text-white/70' : 'text-muted')}>
            {m.failed ?? (m.pending ? 'Sending…' : clock(m.createdAt))}
          </p>
        )}
      </div>
    </div>
  );
}

const STATUS: Record<string, { label: string; cls: string }> = {
  proposed: { label: 'Proposed', cls: 'bg-ink/6 text-ink/70' },
  confirmed: { label: 'Confirmed', cls: 'bg-mint-soft text-mint' },
  done: { label: 'Done', cls: 'bg-iris/10 text-iris-deep' },
  cancelled: { label: 'Cancelled', cls: 'bg-ink/6 text-muted' },
};

/** A tag-along as a ticket: the date on the left, what and where on the right. */
function MeetupCard({ meetup, myId, otherName }: { meetup: MeetupView; myId?: string; otherName: string }) {
  const confirm = useMutation({ mutationFn: () => api.confirm(meetup.id) });
  const outcome = useMutation({ mutationFn: (swapped: boolean) => api.outcome(meetup.id, { swappedNumbers: swapped, wantAgain: true }) });
  const mine = meetup.proposedById === myId;
  const status = meetup.graduated ? { label: 'Graduated', cls: 'bg-mint-soft text-mint' } : STATUS[meetup.status] ?? STATUS.proposed;

  return (
    <div className="glass glass-strong relative mx-auto my-4 w-[94%] animate-rise overflow-hidden rounded-[26px]">
      <span className="pointer-events-none absolute -right-10 -top-12 h-36 w-36 rounded-full bg-gradient-to-br from-peach via-rose to-lilac opacity-45 blur-2xl" />
      <div className="relative flex">
        <div className="flex w-[78px] shrink-0 flex-col items-center justify-center border-r border-dashed border-ink/15 py-4">
          <span className="text-[11px] font-medium uppercase tracking-[0.12em] text-muted">{meetMonth(meetup.startsAt)}</span>
          <span className="font-display text-[34px] font-light leading-none tracking-[-0.03em]">{meetDay(meetup.startsAt)}</span>
          <span className="mt-0.5 text-[11px] text-muted">{meetWeekday(meetup.startsAt)}</span>
        </div>
        <div className="min-w-0 flex-1 px-4 py-3.5">
          <div className="flex items-start justify-between gap-2">
            <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted">Tag-along</p>
            <span className={cx('rounded-full px-2.5 py-0.5 text-[11px] font-medium', status.cls)}>{status.label}</span>
          </div>
          <p className="mt-0.5 font-display text-[20px] font-light leading-tight tracking-[-0.02em]">{meetup.activityName}</p>
          <p className="mt-1 text-[13px] text-ink/80">{meetTimes(meetup.startsAt, meetup.endsAt)}</p>
          <p className="truncate text-[13px] text-muted">{meetup.place}</p>
        </div>
      </div>
      <div className="relative px-4 pb-4">
        <ErrorNote error={confirm.error ?? outcome.error} />
        {meetup.status === 'proposed' && (mine
          ? <p className="text-[12px] text-muted">Waiting for {otherName} to confirm.</p>
          : <Button className="w-full" disabled={confirm.isPending} onClick={() => confirm.mutate()}>Confirm, we're in</Button>)}
        {meetup.status === 'confirmed' && !meetup.graduated && (
          <>
            <p className="mb-2 text-[12px] text-muted">After the outing: how did the moms get on?</p>
            <div className="flex gap-2">
              <Button variant="secondary" className="flex-1 px-3 text-[13px]" disabled={outcome.isPending} onClick={() => outcome.mutate(false)}>Fun, no numbers yet</Button>
              <Button className="flex-1 px-3 text-[13px]" disabled={outcome.isPending} onClick={() => outcome.mutate(true)}>They swapped numbers</Button>
            </div>
          </>
        )}
        {meetup.graduated && <p className="animate-rise-sm text-sm font-medium text-mint">They don't need you anymore. 🎓</p>}
      </div>
    </div>
  );
}

/** A sheet from the bottom: times that fit both moms, or pick your own. */
function Planner({ conversationId, onClose }: { conversationId: string; onClose: () => void }) {
  const suggestions = useQuery({ queryKey: ['suggestions', conversationId], queryFn: () => api.suggestions(conversationId) });
  const [picked, setPicked] = useState<Suggestion | null>(null);
  const [custom, setCustom] = useState(false);

  return (
    <div className="fixed inset-0 z-40 mx-auto flex max-w-md flex-col justify-end">
      <button type="button" aria-label="Close" onClick={onClose} className="absolute inset-0 bg-ink/25 backdrop-blur-[2px]" style={{ animation: 'dd-rise-sm .3s both' }} />
      <div className="glass glass-strong relative max-h-[82dvh] overflow-y-auto rounded-t-[32px] px-5 pb-8 pt-3" style={{ animation: 'dd-slide-up .6s var(--ease-out-soft) both' }}>
        <span className="mx-auto mb-4 block h-1.5 w-10 rounded-full bg-ink/15" />
        {picked || custom ? (
          <ProposeForm conversationId={conversationId} from={picked} onBack={() => { setPicked(null); setCustom(false); }} onDone={onClose} />
        ) : (
          <>
            <p className="font-display text-[24px] font-light tracking-[-0.02em]">Plan a tag-along</p>
            <p className="mb-4 text-[13px] text-muted">These fit both moms' weeks.</p>
            {suggestions.isPending && <Spinner />}
            <ErrorNote error={suggestions.error} />
            {suggestions.data?.length === 0 && <p className="text-sm text-muted">No shared free time found. Pick a time yourself.</p>}
            <div className="stagger space-y-2">
              {suggestions.data?.map((s) => {
                return (
                  <button key={s.label + s.startsAt} onClick={() => setPicked(s)} className="flex w-full items-center gap-3 rounded-[20px] border border-white/80 bg-white/60 px-3 py-2.5 text-left transition duration-300 hover:bg-white active:scale-[0.98]">
                    <span className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-2xl bg-white shadow-[0_4px_12px_-6px_rgb(40_46_96/0.35)]">
                      <span className="text-[9px] font-medium uppercase tracking-wider text-muted">{meetWeekday(s.startsAt)}</span>
                      <span className="text-[17px] leading-none">{meetDay(s.startsAt)}</span>
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[15px] font-medium">{s.activityName}</span>
                      <span className="block text-[13px] text-muted">{meetTimes(s.startsAt, s.endsAt)}</span>
                    </span>
                    <span className="text-muted">›</span>
                  </button>
                );
              })}
            </div>
            <Button variant="ghost" className="mt-3 w-full" onClick={() => setCustom(true)}>Pick another time</Button>
          </>
        )}
      </div>
    </div>
  );
}

function ProposeForm({ conversationId, from, onBack, onDone }: {
  conversationId: string; from: Suggestion | null; onBack: () => void; onDone: () => void;
}) {
  const start = from ? new Date(from.startsAt) : nextSaturday();
  const end = from ? new Date(from.endsAt) : new Date(start.getTime() + 90 * 60_000);
  const [activity, setActivity] = useState<Tagalong>((from?.activitySlug as Tagalong) ?? 'costco');
  const [place, setPlace] = useState('');
  const [startsAt, setStartsAt] = useState(isoToLocal(start.toISOString()));
  const [endsAt, setEndsAt] = useState(isoToLocal(end.toISOString()));
  const propose = useMutation({
    mutationFn: () => api.propose({ conversationId, activitySlug: activity, place: place.trim(), startsAt: localToIso(startsAt), endsAt: localToIso(endsAt) }),
    onSuccess: onDone,
  });

  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        propose.mutate();
      }}
    >
      <p className="font-display text-[24px] font-light tracking-[-0.02em]">{from ? from.activityName : 'Pick a time'}</p>
      <Field label="Tag-along">
        <Select value={activity} onChange={(e) => setActivity(e.target.value as Tagalong)}>
          {TAGALONGS.map((t) => <option key={t} value={t}>{TAGALONG_NAMES[t]}</option>)}
        </Select>
      </Field>
      <Field label="Where">
        <Input autoFocus required maxLength={120} value={place} onChange={(e) => setPlace(e.target.value)} placeholder="Costco, Fremont Blvd" />
      </Field>
      <div className="grid grid-cols-2 gap-2">
        <Field label="Starts"><Input type="datetime-local" required value={startsAt} onChange={(e) => setStartsAt(e.target.value)} /></Field>
        <Field label="Ends"><Input type="datetime-local" required value={endsAt} onChange={(e) => setEndsAt(e.target.value)} /></Field>
      </div>
      <ErrorNote error={propose.error} />
      <div className="flex gap-2 pt-1">
        <Button type="button" variant="secondary" className="flex-1" onClick={onBack}>Back</Button>
        <Button className="flex-1" disabled={propose.isPending || !place.trim()}>Propose</Button>
      </div>
    </form>
  );
}

function CalendarIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
      <rect x="2" y="3" width="12" height="11" rx="2.5" /><path d="M2 6.5h12M5.5 1.5v3M10.5 1.5v3" />
    </svg>
  );
}

function nextSaturday() {
  const d = new Date();
  d.setDate(d.getDate() + ((6 - d.getDay() + 7) % 7 || 7));
  d.setHours(10, 0, 0, 0);
  return d;
}
