import { Module } from '@nestjs/common';
import { MutualsModule } from '../mutuals/mutuals.module';
import { NetworkController } from './network.controller';
import { NetworkRepository } from './network.repository';
import { NetworkService } from './network.service';

@Module({
  imports: [MutualsModule],
  controllers: [NetworkController],
  providers: [NetworkService, NetworkRepository],
  exports: [NetworkService],
})
export class NetworkModule {}
