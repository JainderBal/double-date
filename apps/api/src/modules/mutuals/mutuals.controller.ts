import { Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../../common/auth.guard';
import { CurrentUser, type AuthUser } from '../../common/current-user.decorator';
import { MutualsService } from './mutuals.service';

@Controller('mutuals')
@UseGuards(AuthGuard)
export class MutualsController {
  constructor(private readonly mutuals: MutualsService) {}

  @Get()
  list(@CurrentUser() me: AuthUser) {
    return this.mutuals.list(me.id);
  }

  @Get('cultures')
  cultures(@CurrentUser() me: AuthUser) {
    return this.mutuals.cultures(me.id);
  }

  @Post('invites')
  createInvite(@CurrentUser() me: AuthUser) {
    return this.mutuals.createInvite(me.id);
  }

  @Post('invites/:code/accept')
  accept(@CurrentUser() me: AuthUser, @Param('code') code: string) {
    return this.mutuals.acceptInvite(me.id, code);
  }
}
