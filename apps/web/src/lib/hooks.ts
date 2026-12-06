import { useQuery } from '@tanstack/react-query';
import { api } from './api';
import { setMomsTimeZone } from './format';

/** Loads the signed-in kid, and with it the moms' time zone that tag-along times are shown in. */
export async function fetchMe() {
  const me = await api.me();
  setMomsTimeZone(me.timeZone);
  return me;
}

export const useMe = () => useQuery({ queryKey: ['me'], queryFn: fetchMe, staleTime: 30_000 });
