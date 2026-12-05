import type { RequestView } from '@dd/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { Button, Card, Chip, Empty, ErrorNote, PageHeader, Spinner } from '../components/ui';
import { api } from '../lib/api';
import { when } from '../lib/format';

const STATUS_TONE = { pending: 'plain', accepted: 'sage', declined: 'clay', expired: 'plain' } as const;

export function Requests() {
  const [box, setBox] = useState<'in' | 'out'>('in');
  const list = useQuery({ queryKey: ['requests', box], queryFn: () => api.requests(box) });

  return (
    <>
      <PageHeader title="Requests" sub="The other kid says yes, then a chat opens for the two of you" />
      <div className="mb-4 grid grid-cols-2 rounded-full border border-line bg-paper p-1 text-sm font-semibold">
        {(['in', 'out'] as const).map((b) => (
          <button key={b} onClick={() => setBox(b)} className={`rounded-full py-2 ${box === b ? 'bg-clay text-white' : 'text-muted'}`}>
            {b === 'in' ? 'For your mom' : 'You sent'}
          </button>
        ))}
      </div>
      {list.isPending && <Spinner />}
      <ErrorNote error={list.error} />
      {list.data?.length === 0 && (
        <Empty title={box === 'in' ? 'No requests yet' : 'Nothing sent yet'}>
          {box === 'out' && <Link className="font-semibold text-clay" to="/explore">Find a match in Explore</Link>}
        </Empty>
      )}
      <div className="space-y-3">
        {list.data?.map((r) => <RequestCard key={r.id} r={r} box={box} />)}
      </div>
    </>
  );
}

function RequestCard({ r, box }: { r: RequestView; box: 'in' | 'out' }) {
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

  const title = box === 'in'
    ? `${r.fromKid.name} wants ${r.fromMom.firstName} to meet ${r.toMom.firstName}`
    : `You asked ${r.toKid.name}: ${r.fromMom.firstName} + ${r.toMom.firstName}`;

  return (
    <Card>
      <div className="flex items-start justify-between gap-2">
        <p className="font-semibold">{title}</p>
        <Chip tone={STATUS_TONE[r.status]}>{r.status}</Chip>
      </div>
      {r.note && <p className="mt-2 rounded-xl bg-cream px-3 py-2 text-sm">“{r.note}”</p>}
      <p className="mt-2 text-xs text-muted">{when(r.createdAt)}</p>
      <ErrorNote error={accept.error ?? decline.error} />
      {box === 'in' && r.status === 'pending' && (
        <div className="mt-3 flex gap-2">
          <Button variant="secondary" className="flex-1" disabled={decline.isPending} onClick={() => decline.mutate()}>Not now</Button>
          <Button className="flex-1" disabled={accept.isPending} onClick={() => accept.mutate()}>Accept and chat</Button>
        </div>
      )}
      {r.conversationId && (
        <Link to={`/chats/${r.conversationId}`}><Button variant="ghost" className="mt-2 w-full">Open chat</Button></Link>
      )}
    </Card>
  );
}
