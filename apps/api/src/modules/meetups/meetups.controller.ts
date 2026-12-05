import { Body, Controller, Get, Param, ParseUUIDPipe, Post, UseGuards } from '@nestjs/common';
import { OutcomeBody, ProposeMeetupBody } from '@dd/shared';
import type { z } from 'zod';
import { AuthGuard } from '../../common/auth.guard';
import { CurrentUser, type AuthUser } from '../../common/current-user.decorator';
import { ZodPipe } from '../../common/zod.pipe';
import { MeetupsService } from './meetups.service';

@Controller()
@UseGuards(AuthGuard)
export class MeetupsController {
  constructor(private readonly meetups: MeetupsService) {}

  @Get('conversations/:id/suggestions')
  suggest(@CurrentUser() me: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.meetups.suggest(me.id, id);
  }

  @Get('meetups/upcoming')
  upcoming(@CurrentUser() me: AuthUser) {
    return this.meetups.upcoming(me.id);
  }

  @Post('meetups')
  propose(@CurrentUser() me: AuthUser, @Body(new ZodPipe(ProposeMeetupBody)) body: z.output<typeof ProposeMeetupBody>) {
    return this.meetups.propose(me.id, body);
  }

  @Post('meetups/:id/confirm')
  confirm(@CurrentUser() me: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.meetups.confirm(me.id, id);
  }

  @Post('meetups/:id/outcome')
  outcome(
    @CurrentUser() me: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodPipe(OutcomeBody)) body: z.output<typeof OutcomeBody>,
  ) {
    return this.meetups.recordOutcome(me.id, id, body);
  }
}
