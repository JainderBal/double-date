import { Module } from '@nestjs/common';
import { ChatModule } from '../chat/chat.module';
import { MutualsModule } from '../mutuals/mutuals.module';
import { RequestRepository } from './request.repository';
import { RequestsController } from './requests.controller';
import { RequestsService } from './requests.service';

@Module({
  imports: [MutualsModule, ChatModule],
  controllers: [RequestsController],
  providers: [RequestsService, RequestRepository],
  exports: [RequestsService],
})
export class RequestsModule {}
