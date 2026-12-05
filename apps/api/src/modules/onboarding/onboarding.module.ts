import { Module } from '@nestjs/common';
import { InterviewRepository } from './interview.repository';
import { MomRepository } from './mom.repository';
import { OnboardingController } from './onboarding.controller';
import { OnboardingService } from './onboarding.service';

@Module({
  controllers: [OnboardingController],
  providers: [OnboardingService, MomRepository, InterviewRepository],
})
export class OnboardingModule {}
