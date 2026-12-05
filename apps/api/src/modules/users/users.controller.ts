import { Body, Controller, Get, Patch, UseGuards } from '@nestjs/common';
import { UpdateMeBody } from '@dd/shared';
import type { z } from 'zod';
import { AuthGuard } from '../../common/auth.guard';
import { CurrentUser, type AuthUser } from '../../common/current-user.decorator';
import { ZodPipe } from '../../common/zod.pipe';
import { UsersService } from './users.service';

@Controller('me')
@UseGuards(AuthGuard)
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Get()
  me(@CurrentUser() me: AuthUser) {
    return this.users.me(me);
  }

  @Patch()
  rename(@CurrentUser() me: AuthUser, @Body(new ZodPipe(UpdateMeBody)) body: z.output<typeof UpdateMeBody>) {
    return this.users.rename(me, body.name);
  }
}
