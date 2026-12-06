import { Module } from '@nestjs/common';
import { DemoLoginController } from './demo-login.controller';
import { DemoHomeRepository } from './demo-home.repository';
import { DemoLoginService } from './demo-login.service';

@Module({ controllers: [DemoLoginController], providers: [DemoLoginService, DemoHomeRepository] })
export class DemoLoginModule {}
