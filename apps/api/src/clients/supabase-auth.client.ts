import { Injectable } from '@nestjs/common';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import { requireEnv } from '../common/config';
import type { AuthUser } from '../common/current-user.decorator';

/** The only file that talks to Supabase Auth. Used by AuthGuard and ChatGateway. */
@Injectable()
export class SupabaseAuthClient {
  private readonly issuer = `${requireEnv('SUPABASE_URL').replace(/\/$/, '')}/auth/v1`;
  private readonly jwks = createRemoteJWKSet(new URL(`${this.issuer}/.well-known/jwks.json`));
  private readonly secret = process.env.SUPABASE_JWT_SECRET
    ? new TextEncoder().encode(process.env.SUPABASE_JWT_SECRET)
    : null;

  async verify(token: string): Promise<AuthUser | null> {
    const options = { issuer: this.issuer, audience: 'authenticated' };
    try {
      const { payload } = this.secret
        ? await jwtVerify(token, this.secret, options)
        : await jwtVerify(token, this.jwks, options);
      if (!payload.sub) return null;
      return { id: payload.sub, email: typeof payload.email === 'string' ? payload.email : null };
    } catch {
      return null;
    }
  }
}
