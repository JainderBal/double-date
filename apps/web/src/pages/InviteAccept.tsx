import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { Link, useParams } from 'react-router';
import { Button, Card, ErrorNote, Halo, Spinner } from '../components/ui';
import { api } from '../lib/api';

export function InviteAccept() {
  const { code = '' } = useParams();
  const qc = useQueryClient();
  const accept = useMutation({
    mutationFn: () => api.acceptInvite(code),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['mutuals'] });
      qc.invalidateQueries({ queryKey: ['explore'] });
    },
  });
  const { mutate } = accept;

  useEffect(() => {
    if (code) mutate();
  }, [code, mutate]);

  return (
    <div className="mx-auto max-w-md px-6 py-16">
      <Card className="animate-rise text-center">
        {accept.isPending && <Spinner label="Adding your mutual" />}
        {accept.isSuccess && (
          <>
            <Halo size={96} className="mx-auto"><span className="text-3xl">🤝</span></Halo>
            <p className="mt-3 font-display text-[26px] font-light leading-tight tracking-[-0.02em]">You and {accept.data.name} are mutuals</p>
            <p className="mt-1 text-sm text-muted">
              {accept.data.momFirstName ? `${accept.data.momFirstName} can now show up in your Explore feed.` : 'Their mom shows up once they finish her profile.'}
            </p>
          </>
        )}
        <ErrorNote error={accept.error} />
        <Link to="/"><Button className="mt-4">Continue</Button></Link>
      </Card>
    </div>
  );
}
