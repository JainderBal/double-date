import type { ReactNode } from 'react';
import { Navigate, Route, Routes } from 'react-router';
import { Layout } from './components/Layout';
import { Spinner } from './components/ui';
import { useAuth } from './lib/auth';
import { Chat } from './pages/Chat';
import { Chats } from './pages/Chats';
import { Explore } from './pages/Explore';
import { Home } from './pages/Home';
import { Interview } from './pages/Interview';
import { InviteAccept } from './pages/InviteAccept';
import { Me } from './pages/Me';
import { MomSetup } from './pages/MomSetup';
import { Requests } from './pages/Requests';
import { SignIn } from './pages/SignIn';

function RequireAuth({ children }: { children: ReactNode }) {
  const { session, loading } = useAuth();
  if (loading) return <Spinner />;
  return session ? children : <Navigate to="/signin" replace />;
}

export function App() {
  return (
    <Routes>
      <Route path="/signin" element={<SignIn />} />
      <Route path="/invite/:code" element={<InviteAccept />} />
      <Route path="/" element={<RequireAuth><Home /></RequireAuth>} />
      <Route path="/mom/new" element={<RequireAuth><MomSetup /></RequireAuth>} />
      <Route path="/interview" element={<RequireAuth><Interview /></RequireAuth>} />
      <Route element={<RequireAuth><Layout /></RequireAuth>}>
        <Route path="/explore" element={<Explore />} />
        <Route path="/requests" element={<Requests />} />
        <Route path="/chats" element={<Chats />} />
        <Route path="/chats/:id" element={<Chat />} />
        <Route path="/me" element={<Me />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
