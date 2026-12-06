import { Module } from '@nestjs/common';
import { DemoLoginController } from './demo-login.controller';
import { DemoLoginService } from './demo-login.service';

@Module({ controllers: [DemoLoginController], providers: [DemoLoginService] })
export class DemoLoginModule {}
