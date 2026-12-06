import { Injectable } from '@nestjs/common';
import { SupabaseAuthClient } from '../../clients/supabase-auth.client';
import { NotFoundError } from '../../common/domain-errors';

/** The seeded test kid (Harman, mom Kulwant), who is mutuals with the sample moms. */
const DEMO_USER = { id: 'aaaaaaaa-0000-4000-8000-000000000001', email: 'harman@demo.test' };
const TTL_SECONDS = 12 * 60 * 60;
// Seeded sample kids (prisma/seed.ts). Nobody real has these ids, so signing in as one exposes no real account.
const SAMPLE_KID = /^00000000-0000-4000-8000-\d{12}$/;

export interface DemoSession {
  accessToken: string;
  expiresIn: number;
  user: { id: string; email: string };
}

/**
 * Lets testers skip the email code. Off unless DEMO_LOGIN=true and the API signs its own tokens (local
 * HS256 secret), so it can never run against a real Supabase project. When off, the route answers 404.
 */
@Injectable()
export class DemoLoginService {
  constructor(private readonly auth: SupabaseAuthClient) {}

  enabled(): boolean {
    return process.env.DEMO_LOGIN === 'true' && process.env.NODE_ENV !== 'production' && this.auth.canMint();
  }

  async signIn(as?: string): Promise<DemoSession> {
    if (!this.enabled()) throw new NotFoundError('Demo login');
    if (as && !SAMPLE_KID.test(as)) throw new NotFoundError('Sample kid');
    const user = as ? { id: as, email: `sample-${as.slice(-3)}@demo.test` } : DEMO_USER;
    const accessToken = await this.auth.mint(user.id, user.email, TTL_SECONDS);
    return { accessToken, expiresIn: TTL_SECONDS, user };
  }
}
