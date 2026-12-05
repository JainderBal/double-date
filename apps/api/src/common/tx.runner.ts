import { Injectable } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { PrismaService } from './prisma.service';

/** A transaction handle. Services pass it along; only repositories use it. */
export type Tx = Prisma.TransactionClient;

@Injectable()
export class TxRunner {
  constructor(private readonly db: PrismaService) {}

  run<T>(fn: (tx: Tx) => Promise<T>): Promise<T> {
    return this.db.$transaction(fn);
  }
}
