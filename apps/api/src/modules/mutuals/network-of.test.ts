import { describe, expect, it } from 'vitest';
import { MutualsService } from './mutuals.service';

// me — dan — minji — sue: dan is my mutual, minji is dan's (a friend of a friend), sue is three steps out.
const PAIRS = [['me', 'dan'], ['dan', 'minji'], ['me', 'ann'], ['ann', 'minji'], ['minji', 'sue']];

function service() {
  const idsFor = async (u: string) => PAIRS.flatMap(([a, b]) => (a === u ? [b] : b === u ? [a] : []));
  const pairsTouching = async (ids: string[]) =>
    PAIRS.filter(([a, b]) => ids.includes(a) || ids.includes(b)).map(([userAId, userBId]) => ({ userAId, userBId }));
  const names = async (ids: string[]) => ids.map((id) => ({ id, name: id.toUpperCase() }));
  return new MutualsService({} as never, { idsFor, pairsTouching, names } as never, {} as never, {} as never);
}

describe('networkOf', () => {
  it('reaches mutuals and their mutuals, with the friends who connect you', async () => {
    const net = await service().networkOf('me');
    expect(net.get('dan')).toEqual([]);
    expect(net.get('minji')?.sort()).toEqual(['ann', 'dan']);
    expect(net.has('sue')).toBe(false); // three steps away
    expect(net.has('me')).toBe(false);
  });

  it('names the connecting friends', async () => {
    const net = await service().connectorsOf('me');
    expect(net.get('minji')?.map((c) => c.name).sort()).toEqual(['ANN', 'DAN']);
  });

  it('lets you reach a friend of a friend but not further', async () => {
    const s = service();
    expect(await s.inNetwork('me', 'minji')).toBe(true);
    expect(await s.inNetwork('me', 'sue')).toBe(false);
  });
});
