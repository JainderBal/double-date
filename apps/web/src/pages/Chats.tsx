import type { RequestView } from '@dd/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { CSSProperties, ReactNode } from 'react';
import { Link, useNavigate } from 'react-router';
import { Button, Empty, ErrorNote, Eyebrow, PageHeader, Spinner, cx } from '../components/ui';
import { api } from '../lib/api';
import { clock, timeRange } from '../lib/format';

/** The chats screen: the same list as the drawer, full size. */
export function Chats() {
  return (
    <>
      <PageHeader eyebrow="Chats" title="Plan the tag-along" sub="Say yes to a request and a chat opens with the other kid" />
      <ChatsBody />
    </>
  );
}

/** Requests and chats in one place: who wants to meet, then the chats where the kids plan tag-alongs. */
export function ChatsBody() {
  const list = useQuery({ queryKey: ['conversations'], queryFn: api.conversations });
  const upcoming = useQuery({ queryKey: ['upcoming'], queryFn: api.upcoming });
  const incoming = useQuery({ queryKey: ['requests', 'in'], queryFn: () => api.requests('in') });
  const outgoing = useQuery({ queryKey: ['requests', 'out'], queryFn: () => api.requests('out') });
  const forYou = incoming.data?.filter((r) => r.status === 'pending') ?? [];
  const sent = outgoing.data?.filter((r) => r.status === 'pending') ?? [];
  const nothing = list.data?.length === 0 && !forYou.length && !sent.length;

  return (
    <>
      {forYou.length > 0 && (
        <Section title="Wants to meet your mom">
          {forYou.map((r) => <Incoming key={r.id} r={r} />)}
        </Section>
      )}

      {upcoming.data?.map((m) => (
        <Link key={m.id} to={`/chats/${m.conversationId}`} className="mb-3 block">
          <div className="glass relative overflow-hidden rounded-[24px] px-4 py-3 text-sm">
            <span className="pointer-events-none absolute -z-10 -right-8 -top-10 h-28 w-28 rounded-full bg-gradient-to-br from-peach via-rose to-lilac opacity-50 blur-2xl" />
            <span className="relative font-medium">Coming up:</span> {m.activityName}, {timeRange(m.startsAt, m.endsAt)} at {m.place}. Remind your mom!
          </div>
        </Link>
      ))}

      {(list.isPending || incoming.isPending) && <Spinner />}
      <ErrorNote error={list.error ?? incoming.error ?? outgoing.error} />
      {nothing && (
        <Empty title="No chats yet">
          Find a friend for your mom in <Link className="font-medium text-iris" to="/explore">Explore</Link> and set them up. When the other kid says yes, you can chat here.
        </Empty>
      )}

      {!!list.data?.length && (
        <Section title="Talking now">
          {list.data.map((c) => (
            <Link key={c.id} to={`/chats/${c.id}`} className="glass flex items-center gap-3 rounded-[24px] px-3.5 py-3 transition duration-300 hover:bg-white/75 active:scale-[0.99]">
              <MomPair a={c.myMom.firstName} b={c.otherMom.firstName} />
              <div className="min-w-0 flex-1">
                <p className="flex items-baseline justify-between gap-2">
                  <span className="truncate font-medium">{c.myMom.firstName} + {c.otherMom.firstName}</span>
                  {c.lastMessage && <span className="shrink-0 text-[11px] text-muted">{clock(c.lastMessage.createdAt)}</span>}
                </p>
                <p className={cx('truncate text-[13px]', c.unread ? 'font-medium text-ink' : 'text-muted')}>
                  {c.lastMessage?.body ?? `Say hi to ${c.otherKid.name.split(' ')[0]} and pick a tag-along`}
                </p>
              </div>
              {c.unread > 0 && <span className="min-w-5 rounded-full bg-iris px-1.5 text-center text-[11px] leading-5 text-white">{c.unread}</span>}
            </Link>
          ))}
        </Section>
      )}

      {sent.length > 0 && (
        <Section title="Waiting on them">
          {sent.map((r) => (
            <div key={r.id} className="flex items-center gap-3 rounded-[24px] border border-white/70 bg-white/35 px-3.5 py-3">
              <MomPair a={r.fromMom.firstName} b={r.toMom.firstName} faded />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[14px]">{r.fromMom.firstName} + {r.toMom.firstName}</p>
                <p className="truncate text-[12px] text-muted">Sent to {r.toKid.name.split(' ')[0]}{r.note ? ` · “${r.note}”` : ''}</p>
              </div>
              <span className="breathe h-2 w-2 shrink-0 rounded-full bg-iris" aria-label="Pending" />
            </div>
          ))}
        </Section>
      )}
    </>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mb-6">
      <Eyebrow className="mb-2 px-1">{title}</Eyebrow>
      <div className="stagger space-y-2" style={{ '--stagger-base': '120ms' } as CSSProperties}>{children}</div>
    </section>
  );
}

const TONES = ['from-[#f3c7a8] to-[#e39b8f]', 'from-[#a9c4f2] to-[#6d8fe0]'];

/** Two moms' initials, overlapping: the pair the chat is about. */
export function MomPair({ a, b, faded, size = 40 }: { a: string; b: string; faded?: boolean; size?: number }) {
  return (
    <span className={cx('relative flex shrink-0', faded && 'opacity-60')} style={{ width: size * 1.55, height: size }}>
      {[a, b].map((n, i) => (
        <span
          key={i}
          className={cx('absolute top-0 flex items-center justify-center rounded-full border-2 border-white bg-gradient-to-br font-semibold text-white', TONES[i])}
          style={{ width: size, height: size, left: i * size * 0.55, fontSize: size * 0.38 }}
        >
          {n.slice(0, 1).toUpperCase()}
        </span>
      ))}
    </span>
  );
}

/** A request for your mom: who's asking, their note, and yes or not now. */
function Incoming({ r }: { r: RequestView }) {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const accept = useMutation({
    mutationFn: () => api.accept(r.id),
    onSuccess: ({ conversationId }) => {
      qc.invalidateQueries({ queryKey: ['requests'] });
      qc.invalidateQueries({ queryKey: ['conversations'] });
      navigate(`/chats/${conversationId}`);
    },
  });
  const decline = useMutation({
    mutationFn: () => api.decline(r.id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['requests'] }),
  });
  return (
    <div className="glass glass-strong rounded-[26px] p-4">
      <div className="flex items-center gap-3">
        <MomPair a={r.toMom.firstName} b={r.fromMom.firstName} />
        <p className="text-[15px] leading-snug">
          <span className="font-medium">{r.fromKid.name.split(' ')[0]}</span> wants {r.fromMom.firstName} to meet {r.toMom.firstName}
        </p>
      </div>
      {r.note && <p className="mt-3 rounded-2xl bg-white/70 px-4 py-2.5 text-sm italic text-ink/80">“{r.note}”</p>}
      <ErrorNote error={accept.error ?? decline.error} />
      <div className="mt-3 flex gap-2">
        <Button variant="secondary" className="flex-1 py-2.5" disabled={decline.isPending} onClick={() => decline.mutate()}>Not now</Button>
        <Button className="flex-1 py-2.5" disabled={accept.isPending} onClick={() => accept.mutate()}>Say yes</Button>
      </div>
    </div>
  );
}
