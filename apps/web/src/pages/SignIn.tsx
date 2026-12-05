import { useState, type FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router';
import { Button, ErrorNote, Field, Input } from '../components/ui';
import { useAuth } from '../lib/auth';
import { supabase, supabaseConfigured } from '../lib/supabase';

/** Email one-time code: no passwords, works the same on laptop and phone. */
export function SignIn() {
  const { session } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);

  if (session) return <Navigate to="/" replace />;

  async function sendCode(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const { error } = await supabase.auth.signInWithOtp({ email, options: { shouldCreateUser: true } });
    setBusy(false);
    if (error) setError(error);
    else setSent(true);
  }

  async function verify(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const { error } = await supabase.auth.verifyOtp({ email, token: code.trim(), type: 'email' });
    setBusy(false);
    if (error) setError(error);
    else navigate('/', { replace: true });
  }

  return (
    <div className="mx-auto flex min-h-full max-w-md flex-col justify-center px-6 py-12">
      <p className="text-4xl">🛒👵🏽👵🏻</p>
      <h1 className="mt-4 font-display text-4xl font-semibold leading-tight">Double Date</h1>
      <p className="mt-2 text-muted">
        Set your mom up with a friend who speaks her language. You and your mutuals do the matching, then tag along on the Costco run.
      </p>

      {!supabaseConfigured && (
        <p className="mt-6 rounded-xl bg-saffron/15 px-3 py-2 text-sm">
          Add <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> to <code>apps/web/.env.local</code> to sign in.
        </p>
      )}

      {!sent ? (
        <form onSubmit={sendCode} className="mt-8 space-y-4">
          <Field label="Your email" hint="You're the one signing in. Your mom never needs an account.">
            <Input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
          </Field>
          <Button className="w-full" disabled={busy || !email}>{busy ? 'Sending…' : 'Email me a code'}</Button>
        </form>
      ) : (
        <form onSubmit={verify} className="mt-8 space-y-4">
          <Field label={`Code sent to ${email}`}>
            <Input inputMode="numeric" autoComplete="one-time-code" required value={code} onChange={(e) => setCode(e.target.value)} placeholder="123456" />
          </Field>
          <Button className="w-full" disabled={busy || code.trim().length < 6}>{busy ? 'Checking…' : 'Sign in'}</Button>
          <Button type="button" variant="ghost" className="w-full" onClick={() => setSent(false)}>Use a different email</Button>
        </form>
      )}
      <div className="mt-4"><ErrorNote error={error} /></div>
    </div>
  );
}
