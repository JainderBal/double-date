import { Injectable } from '@nestjs/common';
import { SupabaseAuthClient } from '../../clients/supabase-auth.client';
import { NotFoundError } from '../../common/domain-errors';
import { DemoHomeRepository } from './demo-home.repository';

/** The seeded test kid (Chris, mom Mi-ran), who is mutuals with the sample moms. */
const DEMO_USER = { id: 'aaaaaaaa-0000-4000-8000-000000000001', email: 'chris@demo.test' };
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
  constructor(private readonly auth: SupabaseAuthClient, private readonly home: DemoHomeRepository) {}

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

  /** A clean start for the demo kid: their home goes back to the demo's starting state. Others are left alone. */
  async reset(userId: string): Promise<{ reset: boolean }> {
    if (!this.enabled() || userId !== DEMO_USER.id) return { reset: false };
    await this.home.reset(userId);
    return { reset: true };
  }
}
