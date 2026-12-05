import { toMinutes, type FreeWindowT } from '@dd/shared';
import type { ScoreInput } from './types';

export const FULL_MARKS_MINUTES = 240;

/** Minutes a week when both moms are free. */
export function sharedMinutes(a: FreeWindowT[], b: FreeWindowT[]): number {
  let total = 0;
  for (const wa of a) {
    for (const wb of b) {
      if (wa.day !== wb.day) continue;
      const start = Math.max(toMinutes(wa.start), toMinutes(wb.start));
      const end = Math.min(toMinutes(wa.end), toMinutes(wb.end));
      if (end > start) total += end - start;
    }
  }
  return total;
}

/** Shared free minutes a week divided by 240, capped at 1. */
export function routineScore(a: ScoreInput, b: ScoreInput): number {
  return Math.min(1, sharedMinutes(a.freeWindows, b.freeWindows) / FULL_MARKS_MINUTES);
}
