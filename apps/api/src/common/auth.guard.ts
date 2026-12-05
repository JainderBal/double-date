import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { SupabaseAuthClient } from '../clients/supabase-auth.client';
import { UsersService } from '../modules/users/users.service';
import type { AuthUser } from './current-user.decorator';

interface AuthedRequest {
  headers: Record<string, string | string[] | undefined>;
  user?: AuthUser;
}

/** Verifies the Supabase JWT in the Authorization header and makes sure the kid has a users row. */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly auth: SupabaseAuthClient,
    private readonly users: UsersService,
  ) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const req = ctx.switchToHttp().getRequest<AuthedRequest>();
    const header = req.headers['authorization'];
    const token = typeof header === 'string' && header.startsWith('Bearer ') ? header.slice(7) : '';
    const user = token ? await this.auth.verify(token) : null;
    if (!user) throw new UnauthorizedException();
    await this.users.ensureExists(user);
    req.user = user;
    return true;
  }
}
