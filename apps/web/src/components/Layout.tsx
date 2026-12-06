import { VoxelAvatar } from './VoxelAvatar';
import { WS } from '@dd/shared';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState, type ReactNode } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router';
import { api } from '../lib/api';
import { useMe } from '../lib/hooks';
import { getSocket } from '../lib/socket';
import { ChatsBody } from '../pages/Chats';
import { cx } from './ui';

/**
 * Phone-width shell. No tab bar: Explore is home, the menu at the top left opens your chats (with requests and
 * a way to the other screens), and your avatar at the top right opens your circle. Also wires socket pushes
 * into the query cache.
 */
export function Layout() {
  const qc = useQueryClient();
  const me = useMe();
  const navigate = useNavigate();
  const { pathname, state } = useLocation();
  const [menu, setMenu] = useState(false);
  const incoming = useQuery({ queryKey: ['requests', 'in'], queryFn: () => api.requests('in') });
  const chats = useQuery({ queryKey: ['conversations'], queryFn: api.conversations });
  const questions = useQuery({ queryKey: ['questions'], queryFn: api.questions });
  const pending = incoming.data?.filter((r) => r.status === 'pending').length ?? 0;
  const unread = chats.data?.reduce((n, c) => n + c.unread, 0) ?? 0;
  const asked = questions.data?.length ?? 0;

  useEffect(() => {
    const s = getSocket();
    const onRequest = () => qc.invalidateQueries({ queryKey: ['requests'] });
    const onConversation = () => {
      qc.invalidateQueries({ queryKey: ['conversations'] });
      qc.invalidateQueries({ queryKey: ['requests'] });
    };
    const onMessage = () => qc.invalidateQueries({ queryKey: ['conversations'] });
    // A kid asked about your mom, or someone answered one of your asks.
    const onQuestion = () => qc.invalidateQueries({ queryKey: ['questions'] });
    const onAnswered = () => {
      qc.invalidateQueries({ queryKey: ['updates'] });
      qc.invalidateQueries({ queryKey: ['explore'] });
    };
    s.on(WS.requestNew, onRequest);
    s.on(WS.conversationNew, onConversation);
    s.on(WS.messageNew, onMessage);
    s.on(WS.questionNew, onQuestion);
    s.on(WS.questionAnswered, onAnswered);
    return () => {
      s.off(WS.requestNew, onRequest);
      s.off(WS.conversationNew, onConversation);
      s.off(WS.messageNew, onMessage);
      s.off(WS.questionNew, onQuestion);
      s.off(WS.questionAnswered, onAnswered);
    };
  }, [qc]);

  useEffect(() => setMenu(false), [pathname]);

  const step = (state as { step?: string } | null)?.step;
  const deeper = pathname.startsWith('/explore') && !!step && step !== 'home'; // asking or looking at matches
  const home = pathname.startsWith('/explore') && !deeper;
  // Back steps one page back while there's somewhere in the app to go, else straight home.
  const back = () => ((window.history.state as { idx?: number } | null)?.idx ? navigate(-1) : navigate('/explore'));
  const inChat = /^\/chats\/./.test(pathname);
  const kid = me.data?.name ?? '';
  const mom = me.data?.mom?.firstName ?? 'your mom';
  const round = 'glass glass-strong relative flex h-12 w-12 items-center justify-center rounded-full text-ink/70 transition active:scale-90';

  return (
    <div className="mx-auto flex min-h-full max-w-md flex-col">
      {!inChat && (
        <header className="relative z-20 flex items-center justify-between px-5 pt-4" style={{ animation: 'dd-rise 0.9s var(--ease-out-soft) 0.15s both' }}>
          <div className="flex gap-2">
            {!home && (
              <button type="button" aria-label="Back" onClick={back} className={cx(round, 'text-2xl')}>‹</button>
            )}
            <button type="button" aria-label="Chats and menu" onClick={() => setMenu(true)} className={round}>
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"><path d="M3.5 6h13M3.5 10h13M3.5 14h8" /></svg>
              {unread + pending > 0 && <Badge n={unread + pending} />}
            </button>
          </div>
          <Link to="/me" aria-label="Your circle" className="flex h-12 w-12 items-center justify-center rounded-full shadow-[0_6px_16px_-6px_rgb(153_119_145/0.6)]">
            {me.data && <VoxelAvatar id={me.data.id} kind="kid" name={kid} size={48} />}
          </Link>
        </header>
      )}
      {/* Keyed by path, so every screen arrives with the same staggered rise. */}
      <main key={pathname} className="stagger flex-1 px-5 pb-24">
        <Outlet />
      </main>
      {menu && (
        <Drawer onClose={() => setMenu(false)}>
          <nav className="mb-6 space-y-1.5">
            <DrawerLink to="/explore" home label="Home" sub="Your inbox and meetups" onGo={() => setMenu(false)} />
            <DrawerLink to="/explore" state={{ step: 'compose' }} label="Find a friend" sub={`Ask the AI who ${mom} should meet`} onGo={() => setMenu(false)} />
            <DrawerLink to="/chats" label="All messages" sub="Every conversation and request" badge={unread + pending} />
            <DrawerLink to="/mom" label={`Get to know ${mom}`} sub="Questions from other kids" badge={asked} />
            <DrawerLink to="/me" label="Your circle" sub="Mutuals and invites" />
          </nav>
          <div className="mb-3 flex items-baseline justify-between px-1">
            <p className="font-display text-[26px] font-light tracking-[-0.02em]">Recent chats</p>
            <Link to="/chats" className="text-[13px] font-medium text-iris">All messages ›</Link>
          </div>
          <ChatsBody recent={3} />
          <Link to="/chats" className="glass mt-2 flex items-center justify-between rounded-[22px] px-4 py-3 text-[14px] font-medium transition active:scale-[0.99]">
            See every conversation
            <span className="text-muted">›</span>
          </Link>
        </Drawer>
      )}
    </div>
  );
}

function Badge({ n }: { n: number }) {
  return <span className="pop absolute -right-1 -top-1 min-w-5 rounded-full border-2 border-white bg-iris px-1 text-center text-[10px] font-semibold leading-4 text-white">{n}</span>;
}

/** Slides in from the left over a dimmed screen. */
function Drawer({ onClose, children }: { onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 mx-auto max-w-md" role="dialog" aria-modal aria-label="Chats and menu">
      <button type="button" aria-label="Close" onClick={onClose} className="absolute inset-0 bg-ink/25 backdrop-blur-[2px]" style={{ animation: 'dd-rise-sm .3s both' }} />
      <div className="drawer absolute inset-y-0 left-0 w-[88%] overflow-y-auto rounded-r-[32px] bg-[#F7E5EF]/95 px-4 pb-10 pt-[calc(var(--safe-top,0px)+1.25rem)] shadow-[20px_0_60px_-20px_rgb(40_46_96/0.4)] backdrop-blur-2xl">
        <div className="mb-4 flex items-center justify-between px-1">
          <p className="text-[13px] text-muted">Menu</p>
          <button type="button" onClick={onClose} aria-label="Close menu" className="glass flex h-9 w-9 items-center justify-center rounded-full text-lg text-ink/60">×</button>
        </div>
        {children}
      </div>
    </div>
  );
}

/** `onGo` closes the menu even when the link stays on the same page (Home and Find a friend are both Explore). */
function DrawerLink({ to, state, home, label, sub, badge = 0, onGo }: {
  to: string; state?: { step: string }; home?: boolean; label: string; sub: string; badge?: number; onGo?: () => void;
}) {
  return (
    <Link to={to} state={home ? { step: 'home' } : state} onClick={onGo} className="glass flex items-center gap-3 rounded-[20px] px-4 py-3 transition active:scale-[0.99]">
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-medium">{label}</span>
        <span className="block truncate text-[12px] text-muted">{sub}</span>
      </span>
      {badge > 0 && <span className="min-w-5 rounded-full bg-iris px-1.5 text-center text-[11px] leading-5 text-white">{badge}</span>}
      <span className="text-muted">›</span>
    </Link>
  );
}
