import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useState } from 'react';
import { Navigate, Route, Routes } from 'react-router';
import { Backdrop } from './components/Backdrop';
import { Layout } from './components/Layout';
import { PhoneFrame } from './components/PhoneFrame';
import { Splash } from './components/Splash';
import { api } from './lib/api';
import { fetchMe } from './lib/hooks';
import { Chat } from './pages/Chat';
import { Chats } from './pages/Chats';
import { Explore } from './pages/Explore';
import { GetToKnow } from './pages/GetToKnow';
import { Home } from './pages/Home';
import { Interview } from './pages/Interview';
import { InviteAccept } from './pages/InviteAccept';
import { Me } from './pages/Me';
import { MomSetup } from './pages/MomSetup';

// Once per page load, even though React runs effects twice in development.
let clean: Promise<unknown> | null = null;
const startClean = () => (clean ??= new URLSearchParams(window.location.search).has('keep')
  ? Promise.resolve()
  : api.demoReset().catch(() => undefined));

export function App() {
  // The opening loader plays once per page load. Screens mount as it leaves, so their entrance plays.
  const [splash, setSplash] = useState<'on' | 'leaving' | 'off'>('on');
  const leaving = useCallback(() => setSplash('leaving'), []);
  const done = useCallback(() => setSplash('off'), []);
  const qc = useQueryClient();
  useEffect(() => {
    // Each page load starts the demo clean (no leftover test chats), while the opening loader plays.
    // Add ?keep to the address to skip it, e.g. while filming across reloads.
    void startClean().then(() => {
      void qc.invalidateQueries();
      void qc.prefetchQuery({ queryKey: ['me'], queryFn: fetchMe, staleTime: 30_000 });
    });
  }, [qc]);

  return (
    <PhoneFrame>
      <Backdrop />
      {splash !== 'off' && <Splash onLeaving={leaving} onDone={done} />}
      {splash !== 'on' && <Routes>
        <Route path="/invite/:code" element={<InviteAccept />} />
        <Route path="/" element={<Home />} />
        <Route path="/mom/new" element={<MomSetup />} />
        <Route path="/interview" element={<Interview />} />
        <Route element={<Layout />}>
          <Route path="/explore" element={<Explore />} />
          <Route path="/mom" element={<GetToKnow />} />
          <Route path="/requests" element={<Navigate to="/chats" replace />} />
          <Route path="/chats" element={<Chats />} />
          <Route path="/chats/:id" element={<Chat />} />
          <Route path="/me" element={<Me />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>}
    </PhoneFrame>
  );
}
