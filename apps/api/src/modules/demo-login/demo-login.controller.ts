import { Controller, Get, Post } from '@nestjs/common';
import { DemoLoginService } from './demo-login.service';

/** No AuthGuard: this is how a tester gets a token in the first place. */
@Controller('demo-login')
export class DemoLoginController {
  constructor(private readonly demo: DemoLoginService) {}

  @Get()
  status() {
    return { enabled: this.demo.enabled() };
  }

  @Post()
  signIn() {
    return this.demo.signIn();
  }
}
