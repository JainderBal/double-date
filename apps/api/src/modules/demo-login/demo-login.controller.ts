import { Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../../common/auth.guard';
import { CurrentUser, type AuthUser } from '../../common/current-user.decorator';
import { DemoLoginService } from './demo-login.service';

/** No AuthGuard: this is how a tester gets a token in the first place. */
@Controller('demo-login')
export class DemoLoginController {
  constructor(private readonly demo: DemoLoginService) {}

  @Get()
  status() {
    return { enabled: this.demo.enabled() };
  }

  /** `?as=<sample kid id>` signs in as one of the seeded sample kids instead, e.g. to film from their side. */
  @Post()
  signIn(@Query('as') as?: string) {
    return this.demo.signIn(as);
  }

  /** Demo only: puts the demo kid's home back to how a demo starts, so leftovers from testing don't pile up. */
  @Post('reset')
  @UseGuards(AuthGuard)
  reset(@CurrentUser() me: AuthUser) {
    return this.demo.reset(me.id);
  }
}
