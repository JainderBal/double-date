import { Module } from '@nestjs/common';
import { ChatModule } from '../chat/chat.module';
import { MeetupsModule } from '../meetups/meetups.module';
import { RequestsModule } from '../requests/requests.module';
import { DemoPartnerRepository } from './demo-partner.repository';
import { DemoPartnerService } from './demo-partner.service';

/** Demo only: the sample kids accept, reply and confirm on their own. */
@Module({
  imports: [RequestsModule, ChatModule, MeetupsModule],
  providers: [DemoPartnerService, DemoPartnerRepository],
})
export class DemoPartnerModule {}
