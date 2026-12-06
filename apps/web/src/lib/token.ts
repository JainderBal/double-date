export const API_URL = (import.meta.env.VITE_API_URL as string | undefined) ?? 'http://localhost:3000';

/**
 * Demo build: there's no sign-in. The app is always the seeded test kid (Jainder, mom Kulwant). The API hands
 * out that kid's token from /demo-login (only when DEMO_LOGIN=true there), and it's kept until it expires.
 */
const KEY = 'dd.demoToken';
let pending: Promise<string> | null = null;

export async function accessToken(): Promise<string> {
  const saved = localStorage.getItem(KEY);
  if (saved && expiresAt(saved) > Date.now() + 60_000) return saved;
  pending ??= fetchToken().finally(() => (pending = null));
  return pending;
}

/** Forget the token, e.g. after the API rejects it because its secret changed. */
export function clearToken() {
  localStorage.removeItem(KEY);
}

async function fetchToken(): Promise<string> {
  const res = await fetch(`${API_URL}/demo-login`, { method: 'POST' });
  if (!res.ok) throw new Error('Demo login is off. Set DEMO_LOGIN=true in apps/api/.env and restart the API.');
  const { accessToken: token } = (await res.json()) as { accessToken: string };
  localStorage.setItem(KEY, token);
  return token;
}

function expiresAt(token: string): number {
  try {
    const { exp } = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))) as { exp?: number };
    return (exp ?? 0) * 1000;
  } catch {
    return 0;
  }
}
