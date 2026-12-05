import { Navigate } from 'react-router';
import { ErrorNote, Spinner } from '../components/ui';
import { takeInvite } from '../lib/auth';
import { useMe } from '../lib/hooks';

/** Sends each kid to wherever they left off. */
export function Home() {
  const me = useMe();
  const invite = takeInvite();
  if (invite) return <Navigate to={`/invite/${invite}`} replace />;
  if (me.isPending) return <Spinner label="Loading" />;
  if (me.error) return <div className="p-6"><ErrorNote error={me.error} /></div>;
  const mom = me.data.mom;
  if (!mom) return <Navigate to="/mom/new" replace />;
  if (mom.status !== 'complete') return <Navigate to="/interview" replace />;
  return <Navigate to="/explore" replace />;
}
