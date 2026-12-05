import { Global, Module } from '@nestjs/common';
import { ClaudeClient } from '../clients/claude.client';
import { SupabaseAuthClient } from '../clients/supabase-auth.client';
import { PrismaService } from './prisma.service';
import { TxRunner } from './tx.runner';

const shared = [PrismaService, TxRunner, ClaudeClient, SupabaseAuthClient];

@Global()
@Module({ providers: shared, exports: shared })
export class CommonModule {}
