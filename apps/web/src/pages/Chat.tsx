import { TAGALONG_NAMES, TAGALONGS, WS, type MeetupView, type MessageView, type Suggestion, type Tagalong } from '@dd/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router';
import { Button, Card, Chip, ErrorNote, Field, Input, Select, Spinner, Textarea } from '../components/ui';
import { api } from '../lib/api';
import { clock, isoToLocal, localToIso, timeRange } from '../lib/format';
import { useMe } from '../lib/hooks';
import { getSocket, sendMessage, type IncomingMessage } from '../lib/socket';

type Row = MessageView & { pending?: boolean; failed?: string };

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

  async function send(e: FormEvent) {
    e.preventDefault();
    const body = text.trim();
    if (!body || !me.data) return;
    const clientId = crypto.randomUUID();
    const optimistic: Row = {
      id: `pending:${clientId}`, conversationId: id, senderId: me.data.id, kind: 'text', body, meetup: null,
      createdAt: new Date().toISOString(), pending: true,
    };
    qc.setQueryData<Row[]>(key, (rows = []) => [...rows, optimistic]);
    setText('');
    const ack = await sendMessage(id, body, clientId);
    if (ack.error) {
      qc.setQueryData<Row[]>(key, (rows = []) => rows.map((r) => (r.id === optimistic.id ? { ...r, pending: false, failed: ack.error } : r)));
    }
  }

  const myId = me.data?.id;

  return (
    <div className="fixed inset-x-0 top-0 bottom-[3.75rem] z-0 mx-auto flex max-w-md flex-col bg-cream">
      <header className="flex items-center gap-3 border-b border-line bg-paper px-4 py-3">
        <Link to="/chats" className="text-xl text-muted">‹</Link>
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold">{conv?.otherKid.name ?? 'Chat'}</p>
          {conv && <p className="text-xs text-muted">{conv.myMom.firstName} + {conv.otherMom.firstName}</p>}
        </div>
        <Button variant={planning ? 'secondary' : 'primary'} className="px-3 py-1.5 text-xs" onClick={() => setPlanning((p) => !p)}>
          {planning ? 'Close' : 'Plan a tag-along'}
        </Button>
      </header>

      {planning && <Planner conversationId={id} onDone={() => setPlanning(false)} />}

      <div className="flex-1 space-y-2 overflow-y-auto px-4 py-4">
        {messages.isPending && <Spinner />}
        <ErrorNote error={messages.error} />
        {messages.data?.length === 0 && (
          <p className="py-6 text-center text-sm text-muted">
            You're both in. Say hi, then tap <b>Plan a tag-along</b> for times that fit both moms.
          </p>
        )}
        {(messages.data as Row[] | undefined)?.map((m) =>
          m.kind === 'system' ? (
            <p key={m.id} className="mx-auto max-w-[90%] rounded-full bg-sage-soft px-3 py-1.5 text-center text-xs text-sage">{m.body}</p>
          ) : m.kind === 'meetup' && m.meetup ? (
            <MeetupCard key={m.id} meetup={m.meetup} myId={myId} otherName={conv?.otherKid.name ?? 'the other kid'} />
          ) : (
            <div key={m.id} className={`flex ${m.senderId === myId ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[80%] rounded-2xl px-3.5 py-2 text-[15px] ${m.senderId === myId ? 'rounded-br-md bg-clay text-white' : 'rounded-bl-md border border-line bg-paper'} ${m.pending ? 'opacity-60' : ''}`}>
                <p className="whitespace-pre-wrap">{m.body}</p>
                <p className={`mt-0.5 text-right text-[10px] ${m.senderId === myId ? 'text-white/70' : 'text-muted'}`}>
                  {m.failed ?? (m.pending ? 'Sending…' : clock(m.createdAt))}
                </p>
              </div>
            </div>
          ),
        )}
        <div ref={bottom} />
      </div>

      <form onSubmit={send} className="flex items-end gap-2 border-t border-line bg-paper p-3">
        <Textarea
          rows={1} value={text} onChange={(e) => setText(e.target.value)} placeholder="Message"
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) void send(e);
          }}
        />
        <Button disabled={!text.trim()}>Send</Button>
      </form>
    </div>
  );
}

function MeetupCard({ meetup, myId, otherName }: { meetup: MeetupView; myId?: string; otherName: string }) {
  const confirm = useMutation({ mutationFn: () => api.confirm(meetup.id) });
  const outcome = useMutation({ mutationFn: (swapped: boolean) => api.outcome(meetup.id, { swappedNumbers: swapped, wantAgain: true }) });
  const mine = meetup.proposedById === myId;
  const tone = meetup.status === 'confirmed' ? 'sage' : meetup.status === 'done' ? 'clay' : 'plain';

  return (
    <Card className="mx-auto w-[92%] border-clay/30">
      <div className="flex items-center justify-between gap-2">
        <p className="font-display text-lg font-semibold">🛒 {meetup.activityName}</p>
        <Chip tone={tone}>{meetup.graduated ? 'graduated' : meetup.status}</Chip>
      </div>
      <p className="text-sm">{timeRange(meetup.startsAt, meetup.endsAt)}</p>
      <p className="text-sm text-muted">{meetup.place}</p>
      <ErrorNote error={confirm.error ?? outcome.error} />
      {meetup.status === 'proposed' && (mine
        ? <p className="mt-2 text-xs text-muted">Waiting for {otherName} to confirm.</p>
        : <Button className="mt-3 w-full" disabled={confirm.isPending} onClick={() => confirm.mutate()}>Confirm, we're in</Button>)}
      {meetup.status === 'confirmed' && (
        <div className="mt-3">
          <p className="mb-2 text-xs text-muted">After the outing: how did the moms get on?</p>
          <div className="flex gap-2">
            <Button variant="secondary" className="flex-1" disabled={outcome.isPending} onClick={() => outcome.mutate(false)}>Fun, no numbers yet</Button>
            <Button className="flex-1" disabled={outcome.isPending} onClick={() => outcome.mutate(true)}>They swapped numbers</Button>
          </div>
        </div>
      )}
      {meetup.graduated && <p className="mt-2 text-sm font-semibold text-sage">They don't need you anymore. 🎓</p>}
    </Card>
  );
}

function Planner({ conversationId, onDone }: { conversationId: string; onDone: () => void }) {
  const suggestions = useQuery({ queryKey: ['suggestions', conversationId], queryFn: () => api.suggestions(conversationId) });
  const [picked, setPicked] = useState<Suggestion | null>(null);
  const [custom, setCustom] = useState(false);

  if (picked || custom) {
    return <ProposeForm conversationId={conversationId} from={picked} onBack={() => { setPicked(null); setCustom(false); }} onDone={onDone} />;
  }

  return (
    <div className="border-b border-line bg-cream px-4 py-3">
      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">Fits both moms this week</p>
      {suggestions.isPending && <Spinner />}
      <ErrorNote error={suggestions.error} />
      {suggestions.data?.length === 0 && <p className="text-sm text-muted">No shared free time found. Pick a time yourself.</p>}
      <div className="space-y-2">
        {suggestions.data?.map((s) => (
          <button key={s.label + s.startsAt} onClick={() => setPicked(s)} className="block w-full rounded-xl border border-line bg-paper px-3 py-2 text-left text-sm hover:border-clay">
            <span className="font-semibold">{s.activityName}</span>
            <span className="block text-muted">{timeRange(s.startsAt, s.endsAt)}</span>
          </button>
        ))}
      </div>
      <Button variant="ghost" className="mt-2 w-full" onClick={() => setCustom(true)}>Pick another time</Button>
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
      className="space-y-3 border-b border-line bg-cream px-4 py-3"
      onSubmit={(e) => {
        e.preventDefault();
        propose.mutate();
      }}
    >
      <Field label="Tag-along">
        <Select value={activity} onChange={(e) => setActivity(e.target.value as Tagalong)}>
          {TAGALONGS.map((t) => <option key={t} value={t}>{TAGALONG_NAMES[t]}</option>)}
        </Select>
      </Field>
      <Field label="Where">
        <Input required maxLength={120} value={place} onChange={(e) => setPlace(e.target.value)} placeholder="Costco, Fremont Blvd" />
      </Field>
      <div className="grid grid-cols-2 gap-2">
        <Field label="Starts"><Input type="datetime-local" required value={startsAt} onChange={(e) => setStartsAt(e.target.value)} /></Field>
        <Field label="Ends"><Input type="datetime-local" required value={endsAt} onChange={(e) => setEndsAt(e.target.value)} /></Field>
      </div>
      <ErrorNote error={propose.error} />
      <div className="flex gap-2">
        <Button type="button" variant="secondary" className="flex-1" onClick={onBack}>Back</Button>
        <Button className="flex-1" disabled={propose.isPending || !place.trim()}>Propose</Button>
      </div>
    </form>
  );
}

function nextSaturday() {
  const d = new Date();
  d.setDate(d.getDate() + ((6 - d.getDay() + 7) % 7 || 7));
  d.setHours(10, 0, 0, 0);
  return d;
}
