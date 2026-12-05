import { useQuery } from '@tanstack/react-query';
import { api } from './api';

export const useMe = () => useQuery({ queryKey: ['me'], queryFn: api.me, staleTime: 30_000 });
