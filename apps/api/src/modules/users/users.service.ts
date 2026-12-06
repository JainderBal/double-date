import { Injectable } from '@nestjs/common';
import type { InterviewTopic, MeView } from '@dd/shared';
import { TIME_ZONE } from '../../common/config';
import type { AuthUser } from '../../common/current-user.decorator';
import { UserRepository } from './user.repository';

type UserRow = Awaited<ReturnType<UserRepository['ensure']>>;

@Injectable()
export class UsersService {
  private readonly known = new Set<string>();

  constructor(private readonly users: UserRepository) {}

  /** Creates the kid's row the first time any request arrives, so every foreign key has a parent. */
  async ensureExists(user: AuthUser): Promise<void> {
    if (this.known.has(user.id)) return;
    await this.users.ensure(user.id, defaultName(user.email));
    this.known.add(user.id);
  }

  async me(user: AuthUser): Promise<MeView> {
    const row = await this.users.ensure(user.id, defaultName(user.email));
    return toView(row, user.email);
  }

  async rename(user: AuthUser, name: string): Promise<MeView> {
    await this.users.ensure(user.id, name);
    return toView(await this.users.rename(user.id, name), user.email);
  }
}

function defaultName(email: string | null): string {
  const local = email?.split('@')[0] ?? 'friend';
  return local.charAt(0).toUpperCase() + local.slice(1);
}

function toView(row: UserRow, email: string | null): MeView {
  return {
    id: row.id,
    name: row.name,
    email,
    timeZone: TIME_ZONE,
    mom: row.mom
      ? {
          id: row.mom.id,
          firstName: row.mom.firstName,
          status: row.mom.status as 'interviewing' | 'complete',
          topic: row.mom.interviewTopic as InterviewTopic,
        }
      : null,
  };
}
