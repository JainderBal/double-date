import { Module } from '@nestjs/common';
import { ChatModule } from '../chat/chat.module';
import { ActivityRepository } from './activity.repository';
import { MeetupRepository } from './meetup.repository';
import { MeetupsController } from './meetups.controller';
import { MeetupsService } from './meetups.service';

@Module({
  imports: [ChatModule],
  controllers: [MeetupsController],
  providers: [MeetupsService, MeetupRepository, ActivityRepository],
  exports: [MeetupsService],
})
export class MeetupsModule {}
