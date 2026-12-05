import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router';
import { Card, Empty, ErrorNote, PageHeader, Spinner } from '../components/ui';
import { api } from '../lib/api';
import { clock, timeRange } from '../lib/format';

export function Chats() {
  const list = useQuery({ queryKey: ['conversations'], queryFn: api.conversations });
  const upcoming = useQuery({ queryKey: ['upcoming'], queryFn: api.upcoming });

  return (
    <>
      <PageHeader title="Chats" sub="Plan the tag-along with the other kid" />
      {upcoming.data?.map((m) => (
        <Link key={m.id} to={`/chats/${m.conversationId}`}>
          <div className="mb-3 rounded-2xl bg-saffron/20 px-4 py-3 text-sm">
            <span className="font-semibold">Coming up:</span> {m.activityName}, {timeRange(m.startsAt, m.endsAt)} at {m.place}. Remind your mom!
          </div>
        </Link>
      ))}
      {list.isPending && <Spinner />}
      <ErrorNote error={list.error} />
      {list.data?.length === 0 && <Empty title="No chats yet">Accept a request, or get one accepted, and a chat opens here.</Empty>}
      <div className="space-y-2">
        {list.data?.map((c) => (
          <Link key={c.id} to={`/chats/${c.id}`} className="block">
            <Card className="flex items-center gap-3 py-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-clay/10 font-display text-lg text-clay-dark">
                {c.otherKid.name.slice(0, 1)}
              </div>
              <div className="min-w-0 flex-1">
                <p className="flex justify-between gap-2">
                  <span className="truncate font-semibold">{c.otherKid.name}</span>
                  {c.lastMessage && <span className="shrink-0 text-xs text-muted">{clock(c.lastMessage.createdAt)}</span>}
                </p>
                <p className="text-xs text-muted">{c.myMom.firstName} + {c.otherMom.firstName}</p>
                <p className="truncate text-sm">{c.lastMessage?.body ?? 'Say hi and pick a tag-along'}</p>
              </div>
              {c.unread > 0 && <span className="rounded-full bg-clay px-2 text-xs leading-5 text-white">{c.unread}</span>}
            </Card>
          </Link>
        ))}
      </div>
    </>
  );
}
