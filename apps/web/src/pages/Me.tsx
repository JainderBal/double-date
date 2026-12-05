import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { Button, Card, Empty, ErrorNote, Field, Input, PageHeader, Spinner } from '../components/ui';
import { api } from '../lib/api';
import { useMe } from '../lib/hooks';
import { supabase } from '../lib/supabase';

/** Mutuals, invites, your name, your mom, sign out. */
export function Me() {
  const me = useMe();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const mutuals = useQuery({ queryKey: ['mutuals'], queryFn: api.mutuals });
  const [name, setName] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const invite = useMutation({ mutationFn: api.createInvite });
  const rename = useMutation({
    mutationFn: (n: string) => api.rename(n),
    onSuccess: (v) => {
      qc.setQueryData(['me'], v);
      setName(null);
    },
  });
  const removeMom = useMutation({
    mutationFn: (momId: string) => api.deleteMom(momId),
    onSuccess: async () => {
      await qc.invalidateQueries();
      navigate('/mom/new');
    },
  });

  if (me.isPending) return <Spinner />;
  if (!me.data) return <ErrorNote error={me.error} />;
  const link = invite.data ? `${window.location.origin}/invite/${invite.data.code}` : '';

  async function copy() {
    await navigator.clipboard.writeText(link);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <>
      <PageHeader title="Mutuals" sub="Only your mutuals' moms show up in Explore" />

      <Card>
        <p className="font-semibold">Invite a friend</p>
        <p className="text-sm text-muted">Send them a link. Once they accept, you're mutuals and your moms can match.</p>
        {link ? (
          <div className="mt-3 flex gap-2">
            <Input readOnly value={link} onFocus={(e) => e.target.select()} />
            <Button onClick={copy}>{copied ? 'Copied' : 'Copy'}</Button>
          </div>
        ) : (
          <Button className="mt-3 w-full" disabled={invite.isPending} onClick={() => invite.mutate()}>Create invite link</Button>
        )}
        {invite.data && <p className="mt-1 text-xs text-muted">Works once, for 48 hours.</p>}
        <ErrorNote error={invite.error} />
      </Card>

      <h2 className="mb-2 mt-6 text-sm font-semibold uppercase tracking-wide text-muted">Your mutuals</h2>
      {mutuals.isPending && <Spinner />}
      {mutuals.data?.length === 0 && <Empty title="No mutuals yet">Invite the friends whose moms you'd trust with yours.</Empty>}
      <ul className="space-y-2">
        {mutuals.data?.map((m) => (
          <li key={m.id}>
            <Card className="flex items-center justify-between py-3">
              <span className="font-medium">{m.name}</span>
              <span className="text-sm text-muted">{m.momFirstName ? `${m.momFirstName}'s kid` : 'mom not set up'}</span>
            </Card>
          </li>
        ))}
      </ul>

      <h2 className="mb-2 mt-6 text-sm font-semibold uppercase tracking-wide text-muted">You</h2>
      <Card className="space-y-4">
        <Field label="Your name" hint={me.data.email ?? undefined}>
          <div className="flex gap-2">
            <Input value={name ?? me.data.name} onChange={(e) => setName(e.target.value)} maxLength={60} />
            {name !== null && name.trim() && name !== me.data.name && (
              <Button disabled={rename.isPending} onClick={() => rename.mutate(name.trim())}>Save</Button>
            )}
          </div>
        </Field>
        {me.data.mom && (
          <div className="flex items-center justify-between gap-2 border-t border-line pt-4">
            <div>
              <p className="font-medium">{me.data.mom.firstName}</p>
              <p className="text-xs text-muted">{me.data.mom.status === 'complete' ? 'Profile complete' : 'Interview in progress'}</p>
            </div>
            <Button
              variant="danger" disabled={removeMom.isPending}
              onClick={() => {
                if (confirm(`Delete ${me.data.mom!.firstName}'s profile, matches, requests and chats? This can't be undone.`)) {
                  removeMom.mutate(me.data.mom!.id);
                }
              }}
            >
              Delete her profile
            </Button>
          </div>
        )}
        <ErrorNote error={rename.error ?? removeMom.error} />
        <Button variant="secondary" className="w-full" onClick={() => supabase.auth.signOut().then(() => qc.clear())}>Sign out</Button>
      </Card>
    </>
  );
}
