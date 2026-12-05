import { Controller, Get, Param, ParseUUIDPipe, Query, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../../common/auth.guard';
import { CurrentUser, type AuthUser } from '../../common/current-user.decorator';
import { ChatService } from './chat.service';

@Controller('conversations')
@UseGuards(AuthGuard)
export class ChatController {
  constructor(private readonly chat: ChatService) {}

  @Get()
  list(@CurrentUser() me: AuthUser) {
    return this.chat.listFor(me.id);
  }

  @Get(':id/messages')
  history(@CurrentUser() me: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Query('before') before?: string) {
    const date = before ? new Date(before) : undefined;
    return this.chat.history(me.id, id, date && !Number.isNaN(date.getTime()) ? date : undefined);
  }
}
