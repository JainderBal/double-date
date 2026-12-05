import { tagLabel, type ExploreItem } from '@dd/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, Navigate } from 'react-router';
import { Bar, Button, Card, Chip, Empty, ErrorNote, PageHeader, ScoreRing, Spinner, Textarea } from '../components/ui';
import { api } from '../lib/api';
import { country, language } from '../lib/format';
import { useMe } from '../lib/hooks';

const REASONS_FOR_TOP = 10;
const MAX_POLLS = 8;
const label = (tag: string) => { const l = tagLabel(tag); return l.charAt(0).toUpperCase() + l.slice(1); };

export function Explore() {
  const me = useMe();
  const qc = useQueryClient();
  const ready = me.data?.mom?.status === 'complete';
  const feed = useQuery({
    queryKey: ['explore'],
    queryFn: () => api.explore(0),
    enabled: ready,
    // Scores and Claude's reasons are written in the background; poll briefly until they land.
    refetchInterval: (q) => {
      const d = q.state.data;
      const waiting = !d?.length || d.slice(0, REASONS_FOR_TOP).some((i) => !i.reason);
      return waiting && q.state.dataUpdateCount < MAX_POLLS ? 4000 : false;
    },
  });

  if (me.isPending) return <Spinner />;
  if (!ready) return <Navigate to="/" replace />;

  return (
    <>
      <PageHeader title="Explore" sub={`Moms of your mutuals, best match for ${me.data!.mom!.firstName} first`} />
      {feed.isPending && <Spinner label="Finding friends" />}
      <ErrorNote error={feed.error} />
      {feed.data?.length === 0 && (
        <Empty title="No matches yet">
          Matches come from your mutuals' moms. <Link className="font-semibold text-clay" to="/me">Invite a mutual</Link> and
          they'll show up here once their mom's profile is done.
        </Empty>
      )}
      <div className="space-y-3">
        {feed.data?.map((item) => <MatchCard key={item.momId} item={item} writing={(qc.getQueryState(['explore'])?.dataUpdateCount ?? 0) < MAX_POLLS} />)}
      </div>
    </>
  );
}

function MatchCard({ item, writing }: { item: ExploreItem; writing: boolean }) {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState('');
  const send = useMutation({
    mutationFn: () => api.sendRequest(item.momId, note.trim()),
    onSuccess: () => {
      setOpen(false);
      qc.setQueryData<ExploreItem[]>(['explore'], (list) => list?.map((i) => (i.momId === item.momId ? { ...i, requested: true } : i)));
      qc.invalidateQueries({ queryKey: ['requests', 'out'] });
    },
  });

  return (
    <Card>
      <div className="flex gap-3">
        <ScoreRing score={item.score} />
        <div className="min-w-0 flex-1">
          <p className="font-display text-xl font-semibold leading-tight">{item.firstName}</p>
          <p className="text-sm text-muted">
            {item.kidName}'s mom · {country(item.country)}{item.community ? ` · ${item.community}` : ''}
          </p>
          <div className="mt-1.5 flex flex-wrap gap-1">
            {item.languages.map((l) => <Chip key={l} tone="sage">{language(l)}</Chip>)}
          </div>
        </div>
      </div>

      {(item.reason || writing) && (
        <p className={`mt-3 text-[15px] ${item.reason ? '' : 'italic text-muted'}`}>
          {item.reason ?? 'Writing why they would click…'}
        </p>
      )}
      {item.summary && <p className="mt-2 text-sm text-muted">{item.summary}</p>}

      {item.sharedTags.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1">
          {item.sharedTags.map((t) => <Chip key={t} tone="clay">{label(t)}</Chip>)}
        </div>
      )}

      <details className="mt-3">
        <summary className="cursor-pointer text-xs font-medium text-muted">Score breakdown</summary>
        <div className="mt-2 space-y-1">
          <Bar label="Language" value={item.breakdown.language} />
          <Bar label="Culture" value={item.breakdown.culture} />
          <Bar label="Interests" value={item.breakdown.interests} />
          <Bar label="Routine" value={item.breakdown.routine} />
          <Bar label="Distance" value={item.breakdown.distance} />
        </div>
      </details>

      {item.requested ? (
        <p className="mt-4 text-center text-sm font-medium text-sage">Request sent to {item.kidName}</p>
      ) : open ? (
        <div className="mt-4 space-y-2">
          <Textarea rows={2} maxLength={280} value={note} onChange={(e) => setNote(e.target.value)} placeholder={`Optional note to ${item.kidName}`} />
          <ErrorNote error={send.error} />
          <div className="flex gap-2">
            <Button variant="secondary" className="flex-1" onClick={() => setOpen(false)}>Cancel</Button>
            <Button className="flex-1" disabled={send.isPending} onClick={() => send.mutate()}>Send request</Button>
          </div>
        </div>
      ) : (
        <Button className="mt-4 w-full" onClick={() => setOpen(true)}>Set them up</Button>
      )}
    </Card>
  );
}
