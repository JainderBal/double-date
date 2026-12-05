import { Controller, DefaultValuePipe, Get, ParseIntPipe, Query, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../../common/auth.guard';
import { CurrentUser, type AuthUser } from '../../common/current-user.decorator';
import { MatchingService } from './matching.service';

@Controller('explore')
@UseGuards(AuthGuard)
export class ExploreController {
  constructor(private readonly matching: MatchingService) {}

  @Get()
  feed(@CurrentUser() me: AuthUser, @Query('page', new DefaultValuePipe(0), ParseIntPipe) page: number) {
    return this.matching.feedFor(me.id, Math.max(0, page));
  }
}
