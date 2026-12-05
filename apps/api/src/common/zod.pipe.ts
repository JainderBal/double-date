import { PipeTransform } from '@nestjs/common';
import type { z } from 'zod';
import { BadInputError } from './domain-errors';

/** Validates a body with a zod schema from @dd/shared: @Body(new ZodPipe(CreateMomBody)). */
export class ZodPipe<S extends z.ZodType> implements PipeTransform<unknown, z.output<S>> {
  constructor(private readonly schema: S) {}

  transform(value: unknown): z.output<S> {
    const result = this.schema.safeParse(value);
    if (!result.success) throw new BadInputError('invalid input', result.error.issues);
    return result.data;
  }
}
