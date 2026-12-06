export * from './tags.js';
export * from './countries.js';
export * from './profile.js';
export * from './dto.js';

// Socket.IO event names, shared so the app and the gateway can't drift.
export const WS = {
  messageSend: 'message:send',
  messageNew: 'message:new',
  conversationNew: 'conversation:new',
  meetupUpdated: 'meetup:updated',
  requestNew: 'request:new',
  questionNew: 'question:new',
  questionAnswered: 'question:answered',
} as const;
