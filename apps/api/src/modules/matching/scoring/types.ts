import type { FreeWindowT } from '@dd/shared';

/** Everything scoring needs about one mom. Pure data, no database types. */
export interface ScoreInput {
  firstLanguage: string;
  otherLanguages: string[];
  englishLevel: string;
  country: string;
  community: string;
  lat: number | null;
  lng: number | null;
  hobbies: string[];
  tagalongs: string[];
  freeWindows: FreeWindowT[];
}

export const norm = (s: string) => s.trim().toLowerCase();
