import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { Link, Navigate, useParams } from 'react-router';
import { Button, Card, ErrorNote, Spinner } from '../components/ui';
import { api } from '../lib/api';
import { rememberInvite, useAuth } from '../lib/auth';

export function InviteAccept() {
  const { code = '' } = useParams();
  const { session, loading } = useAuth();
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
    if (session && code) mutate();
  }, [session, code, mutate]);

  if (loading) return <Spinner />;
  if (!session) {
    rememberInvite(code);
    return <Navigate to="/signin" replace />;
  }

  return (
    <div className="mx-auto max-w-md px-6 py-16">
      <Card className="text-center">
        {accept.isPending && <Spinner label="Adding your mutual" />}
        {accept.isSuccess && (
          <>
            <p className="text-3xl">🤝</p>
            <p className="mt-2 font-display text-xl">You and {accept.data.name} are mutuals</p>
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
