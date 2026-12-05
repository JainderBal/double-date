import { Module } from '@nestjs/common';
import { ChatController } from './chat.controller';
import { ChatGateway } from './chat.gateway';
import { ChatService } from './chat.service';
import { ConversationRepository } from './conversation.repository';
import { MessageRepository } from './message.repository';

@Module({
  controllers: [ChatController],
  providers: [ChatService, ChatGateway, ConversationRepository, MessageRepository],
  exports: [ChatService],
})
export class ChatModule {}
