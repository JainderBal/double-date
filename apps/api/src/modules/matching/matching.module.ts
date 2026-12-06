import { Module } from '@nestjs/common';
import { MutualsModule } from '../mutuals/mutuals.module';
import { NetworkModule } from '../network/network.module';
import { AboutHerService } from './about-her.service';
import { CandidateRepository } from './candidate.repository';
import { ExploreController } from './explore.controller';
import { MatchScoreRepository } from './match-score.repository';
import { MatchingService } from './matching.service';

@Module({
  imports: [MutualsModule, NetworkModule],
  controllers: [ExploreController],
  providers: [MatchingService, AboutHerService, CandidateRepository, MatchScoreRepository],
})
export class MatchingModule {}
