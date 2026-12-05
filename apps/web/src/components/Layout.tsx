import { WS } from '@dd/shared';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { NavLink, Outlet } from 'react-router';
import { api } from '../lib/api';
import { getSocket } from '../lib/socket';

const TABS = [
  { to: '/explore', label: 'Explore', icon: '✦' },
  { to: '/requests', label: 'Requests', icon: '♡' },
  { to: '/chats', label: 'Chats', icon: '✉' },
  { to: '/me', label: 'Mutuals', icon: '☺' },
];

/** Phone-width shell with bottom tabs. Also wires socket pushes into the query cache. */
export function Layout() {
  const qc = useQueryClient();
  const incoming = useQuery({ queryKey: ['requests', 'in'], queryFn: () => api.requests('in') });
  const chats = useQuery({ queryKey: ['conversations'], queryFn: api.conversations });
  const pending = incoming.data?.filter((r) => r.status === 'pending').length ?? 0;
  const unread = chats.data?.reduce((n, c) => n + c.unread, 0) ?? 0;

  useEffect(() => {
    const s = getSocket();
    const onRequest = () => qc.invalidateQueries({ queryKey: ['requests'] });
    const onConversation = () => {
      qc.invalidateQueries({ queryKey: ['conversations'] });
      qc.invalidateQueries({ queryKey: ['requests'] });
    };
    const onMessage = () => qc.invalidateQueries({ queryKey: ['conversations'] });
    s.on(WS.requestNew, onRequest);
    s.on(WS.conversationNew, onConversation);
    s.on(WS.messageNew, onMessage);
    return () => {
      s.off(WS.requestNew, onRequest);
      s.off(WS.conversationNew, onConversation);
      s.off(WS.messageNew, onMessage);
    };
  }, [qc]);

  const badge = (to: string) => (to === '/requests' ? pending : to === '/chats' ? unread : 0);

  return (
    <div className="mx-auto flex min-h-full max-w-md flex-col bg-cream">
      <main className="flex-1 px-4 pb-24 pt-6">
        <Outlet />
      </main>
      <nav className="fixed inset-x-0 bottom-0 z-10 mx-auto max-w-md border-t border-line bg-paper/95 backdrop-blur">
        <ul className="grid grid-cols-4">
          {TABS.map((t) => (
            <li key={t.to}>
              <NavLink
                to={t.to}
                className={({ isActive }) =>
                  `relative flex flex-col items-center gap-0.5 py-2.5 text-xs font-medium ${isActive ? 'text-clay' : 'text-muted'}`
                }
              >
                <span className="text-lg leading-none">{t.icon}</span>
                {t.label}
                {badge(t.to) > 0 && (
                  <span className="absolute right-1/4 top-1.5 min-w-4 rounded-full bg-clay px-1 text-[10px] leading-4 text-white">{badge(t.to)}</span>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
