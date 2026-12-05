import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Query, UseGuards } from '@nestjs/common';
import { SendRequestBody } from '@dd/shared';
import type { z } from 'zod';
import { AuthGuard } from '../../common/auth.guard';
import { CurrentUser, type AuthUser } from '../../common/current-user.decorator';
import { ZodPipe } from '../../common/zod.pipe';
import { RequestsService } from './requests.service';

@Controller('requests')
@UseGuards(AuthGuard)
export class RequestsController {
  constructor(private readonly requests: RequestsService) {}

  @Post()
  send(@CurrentUser() me: AuthUser, @Body(new ZodPipe(SendRequestBody)) body: z.output<typeof SendRequestBody>) {
    return this.requests.send(me.id, body.toMomId, body.note);
  }

  @Get()
  list(@CurrentUser() me: AuthUser, @Query('box') box?: string) {
    return this.requests.list(me.id, box === 'out' ? 'out' : 'in');
  }

  @Post(':id/accept')
  accept(@CurrentUser() me: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.requests.accept(id, me.id);
  }

  @Post(':id/decline')
  decline(@CurrentUser() me: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.requests.decline(id, me.id);
  }
}
