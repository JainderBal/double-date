import { Module } from '@nestjs/common';
import { MutualsModule } from '../mutuals/mutuals.module';
import { CandidateRepository } from './candidate.repository';
import { ExploreController } from './explore.controller';
import { MatchScoreRepository } from './match-score.repository';
import { MatchingService } from './matching.service';

@Module({
  imports: [MutualsModule],
  controllers: [ExploreController],
  providers: [MatchingService, CandidateRepository, MatchScoreRepository],
})
export class MatchingModule {}
