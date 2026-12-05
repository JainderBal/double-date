import { toMinutes, type Day, type FreeWindowT } from '@dd/shared';

export interface Slot {
  start: Date;
  end: Date;
}

const BY_JS_DAY: Day[] = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];

function at(date: Date, minutes: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), Math.floor(minutes / 60), minutes % 60);
}

/**
 * Blocks over the next `days` days when both moms are usually free, at least `minMinutes` long,
 * in the server's local time zone (set TZ to the moms' zone).
 */
export function overlappingSlots(
  a: FreeWindowT[], b: FreeWindowT[], from: Date, days = 7, minMinutes = 90,
): Slot[] {
  const slots: Slot[] = [];
  for (let d = 0; d < days; d++) {
    const date = new Date(from.getFullYear(), from.getMonth(), from.getDate() + d);
    const day = BY_JS_DAY[date.getDay()];
    for (const wa of a.filter((w) => w.day === day)) {
      for (const wb of b.filter((w) => w.day === day)) {
        const start = Math.max(toMinutes(wa.start), toMinutes(wb.start));
        const end = Math.min(toMinutes(wa.end), toMinutes(wb.end));
        const slot = { start: at(date, start), end: at(date, end) };
        if (end - start >= minMinutes && slot.start > from) slots.push(slot);
      }
    }
  }
  return slots.sort((x, y) => x.start.getTime() - y.start.getTime());
}

const pad = (n: number) => String(n).padStart(2, '0');
const hhmm = (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
const WEEKDAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function slotLabel(activityName: string, start: Date, end: Date): string {
  return `${activityName}, ${WEEKDAY[start.getDay()]} ${hhmm(start)}–${hhmm(end)}`;
}
