import { describe, expect, it } from 'vitest';
import { overlappingSlots, slotLabel } from './slots';

describe('overlappingSlots', () => {
  // Wednesday 2026-12-02, 08:00 local
  const from = new Date(2026, 11, 2, 8, 0);

  it('finds the Saturday 10–12 overlap from the worked example', () => {
    const slots = overlappingSlots(
      [{ day: 'sat', start: '09:00', end: '12:00' }, { day: 'wed', start: '10:00', end: '12:00' }],
      [{ day: 'sat', start: '10:00', end: '13:00' }, { day: 'thu', start: '09:00', end: '11:00' }],
      from,
    );
    expect(slots).toHaveLength(1);
    expect(slots[0].start).toEqual(new Date(2026, 11, 5, 10, 0));
    expect(slots[0].end).toEqual(new Date(2026, 11, 5, 12, 0));
  });

  it('drops overlaps shorter than 90 minutes and ones already started', () => {
    const slots = overlappingSlots(
      [{ day: 'wed', start: '07:00', end: '12:00' }, { day: 'thu', start: '10:00', end: '11:00' }],
      [{ day: 'wed', start: '07:00', end: '12:00' }, { day: 'thu', start: '10:00', end: '11:00' }],
      from,
    );
    expect(slots).toHaveLength(0);
  });

  it('labels a slot', () => {
    expect(slotLabel('Costco run', new Date(2026, 11, 5, 10, 0), new Date(2026, 11, 5, 11, 30)))
      .toBe('Costco run, Sat 10:00–11:30');
  });
});
