import { Module } from '@nestjs/common';
import { InviteRepository } from './invite.repository';
import { MutualRepository } from './mutual.repository';
import { MutualsController } from './mutuals.controller';
import { MutualsService } from './mutuals.service';

@Module({
  controllers: [MutualsController],
  providers: [MutualsService, InviteRepository, MutualRepository],
  exports: [MutualsService],
})
export class MutualsModule {}
