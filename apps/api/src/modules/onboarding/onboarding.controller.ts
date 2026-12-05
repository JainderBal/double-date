import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Post, UseGuards } from '@nestjs/common';
import { AnswerBody, CreateMomBody, type CreateMomData } from '@dd/shared';
import type { z } from 'zod';
import { AuthGuard } from '../../common/auth.guard';
import { CurrentUser, type AuthUser } from '../../common/current-user.decorator';
import { ZodPipe } from '../../common/zod.pipe';
import { OnboardingService } from './onboarding.service';

@Controller()
@UseGuards(AuthGuard)
export class OnboardingController {
  constructor(private readonly onboarding: OnboardingService) {}

  @Post('moms')
  createMom(@CurrentUser() me: AuthUser, @Body(new ZodPipe(CreateMomBody)) body: CreateMomData) {
    return this.onboarding.createMom(me.id, body);
  }

  @Delete('moms/:momId')
  deleteMom(@CurrentUser() me: AuthUser, @Param('momId', ParseUUIDPipe) momId: string) {
    return this.onboarding.deleteMom(me.id, momId);
  }

  @Get('onboarding/:momId')
  transcript(@CurrentUser() me: AuthUser, @Param('momId', ParseUUIDPipe) momId: string) {
    return this.onboarding.transcript(me.id, momId);
  }

  @Post('onboarding/:momId/messages')
  answer(
    @CurrentUser() me: AuthUser,
    @Param('momId', ParseUUIDPipe) momId: string,
    @Body(new ZodPipe(AnswerBody)) body: z.output<typeof AnswerBody>,
  ) {
    return this.onboarding.answer(me.id, momId, body.text);
  }

  @Post('onboarding/:momId/finish')
  finish(@CurrentUser() me: AuthUser, @Param('momId', ParseUUIDPipe) momId: string) {
    return this.onboarding.finish(me.id, momId);
  }
}
