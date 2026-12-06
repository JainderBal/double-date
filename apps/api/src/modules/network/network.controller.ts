import { Body, Controller, Get, Param, ParseUUIDPipe, Post, UseGuards } from '@nestjs/common';
import { QuestionAnswerBody } from '@dd/shared';
import type { z } from 'zod';
import { AuthGuard } from '../../common/auth.guard';
import { CurrentUser, type AuthUser } from '../../common/current-user.decorator';
import { ZodPipe } from '../../common/zod.pipe';
import { NetworkService } from './network.service';

@Controller('questions')
@UseGuards(AuthGuard)
export class NetworkController {
  constructor(private readonly network: NetworkService) {}

  /** Questions the agent is asking you about your mom. */
  @Get()
  pending(@CurrentUser() me: AuthUser) {
    return this.network.pending(me.id);
  }

  /** Deal more questions about your mom, reused from what your mutuals have asked. */
  @Post('more')
  more(@CurrentUser() me: AuthUser) {
    return this.network.more(me.id);
  }

  @Post(':id/answer')
  answer(
    @CurrentUser() me: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodPipe(QuestionAnswerBody)) body: z.output<typeof QuestionAnswerBody>,
  ) {
    return this.network.answer(me.id, id, body.answer, body.detail);
  }

  /** Answers to the questions your asks sent out. */
  @Get('updates')
  updates(@CurrentUser() me: AuthUser) {
    return this.network.updates(me.id);
  }

  @Post('updates/seen')
  seen(@CurrentUser() me: AuthUser) {
    return this.network.markSeen(me.id);
  }
}
