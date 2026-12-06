import { Controller, Get, Module } from '@nestjs/common';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { CommonModule } from './common/common.module';
import { ChatModule } from './modules/chat/chat.module';
import { DemoLoginModule } from './modules/demo-login/demo-login.module';
import { DemoPartnerModule } from './modules/demo-partner/demo-partner.module';
import { MatchingModule } from './modules/matching/matching.module';
import { MeetupsModule } from './modules/meetups/meetups.module';
import { MutualsModule } from './modules/mutuals/mutuals.module';
import { NetworkModule } from './modules/network/network.module';
import { OnboardingModule } from './modules/onboarding/onboarding.module';
import { RequestsModule } from './modules/requests/requests.module';
import { UsersModule } from './modules/users/users.module';

@Controller('health')
class HealthController {
  @Get()
  ok() {
    return { ok: true };
  }
}

@Module({
  imports: [
    EventEmitterModule.forRoot(),
    CommonModule,
    UsersModule,
    MutualsModule,
    OnboardingModule,
    NetworkModule,
    MatchingModule,
    RequestsModule,
    ChatModule,
    MeetupsModule,
    DemoLoginModule,
    DemoPartnerModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
