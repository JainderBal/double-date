import { WS, type MeetupView, type MessageView } from '@dd/shared';
import { io, type Socket } from 'socket.io-client';
import { API_URL } from './api';
import { accessToken } from './supabase';

let socket: Socket | null = null;

/** One shared connection; the token is read fresh on every (re)connect. */
export function getSocket(): Socket {
  if (!socket) {
    socket = io(API_URL, {
      transports: ['websocket'],
      auth: (cb) => void accessToken().then((token) => cb({ token })),
    });
  }
  return socket;
}

export function closeSocket() {
  socket?.disconnect();
  socket = null;
}

export type IncomingMessage = MessageView & { clientId?: string };

export function sendMessage(conversationId: string, body: string, clientId: string) {
  return new Promise<{ ok?: true; id?: string; error?: string }>((resolve) => {
    getSocket().timeout(8000).emit(WS.messageSend, { conversationId, body, clientId }, (err: Error | null, ack: { ok?: true; id?: string; error?: string }) =>
      resolve(err ? { error: 'Not sent. Check your connection.' } : ack),
    );
  });
}

export const events = {
  messageNew: WS.messageNew,
  meetupUpdated: WS.meetupUpdated,
  conversationNew: WS.conversationNew,
  requestNew: WS.requestNew,
} as const;

export type { MeetupView };
