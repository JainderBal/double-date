import { Body, Controller, DefaultValuePipe, Get, Param, ParseIntPipe, ParseUUIDPipe, Post, Query, UseGuards } from '@nestjs/common';
import { AboutHerBody, AskBody, AskKidBody } from '@dd/shared';
import type { z } from 'zod';
import { AuthGuard } from '../../common/auth.guard';
import { CurrentUser, type AuthUser } from '../../common/current-user.decorator';
import { ZodPipe } from '../../common/zod.pipe';
import { AboutHerService } from './about-her.service';
import { MatchingService } from './matching.service';

@Controller('explore')
@UseGuards(AuthGuard)
export class ExploreController {
  constructor(
    private readonly matching: MatchingService,
    private readonly aboutHer: AboutHerService,
  ) {}

  @Get()
  feed(@CurrentUser() me: AuthUser, @Query('page', new DefaultValuePipe(0), ParseIntPipe) page: number) {
    return this.matching.feedFor(me.id, Math.max(0, page));
  }

  @Post('ask')
  ask(@CurrentUser() me: AuthUser, @Body(new ZodPipe(AskBody)) body: z.output<typeof AskBody>) {
    return this.matching.ask(me.id, body.criteria);
  }

  /** Chat with the agent about one mom before setting them up. */
  @Post('moms/:momId/about')
  about(
    @CurrentUser() me: AuthUser,
    @Param('momId', ParseUUIDPipe) momId: string,
    @Body(new ZodPipe(AboutHerBody)) body: z.output<typeof AboutHerBody>,
  ) {
    return this.aboutHer.answer(me.id, momId, body.question, body.history);
  }

  /** Ask her kid what the agent didn't know. */
  @Post('moms/:momId/ask-kid')
  askKid(
    @CurrentUser() me: AuthUser,
    @Param('momId', ParseUUIDPipe) momId: string,
    @Body(new ZodPipe(AskKidBody)) body: z.output<typeof AskKidBody>,
  ) {
    return this.aboutHer.askKid(me.id, momId, body.topic, body.question);
  }
}
