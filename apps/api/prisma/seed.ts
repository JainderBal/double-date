// Seeds the activity catalog, ZIP centroids and twelve sample kids with finished moms.
// Safe to run more than once. Sample kids have fake ids, so nobody can sign in as them.
import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { TAGALONG_NAMES, TAGALONGS, type FreeWindowT, type Tagalong } from '@dd/shared';

const db = new PrismaClient();

const MINUTES: Record<Tagalong, number> = {
  costco: 90, asian_grocery: 60, indian_grocery: 60, latin_grocery: 60, farmers_market: 90,
  mall_walk: 60, park_loop: 45, garden_center: 60, temple_church_gurdwara: 120, fabric_store: 60,
};

// Approximate centres. Add the ZIPs your mutuals live in; an unknown ZIP just skips distance.
const ZIPS: [string, number, number][] = [
  ['95376', 37.739, -121.434], ['95377', 37.705, -121.47], ['95391', 37.78, -121.54],
  ['94536', 37.562, -121.999], ['94538', 37.507, -121.963], ['94539', 37.518, -121.917],
  ['94555', 37.573, -122.046], ['94587', 37.596, -122.048], ['94544', 37.637, -122.067],
  ['94541', 37.674, -122.084], ['95035', 37.435, -121.895], ['95112', 37.344, -121.883],
  ['95122', 37.329, -121.833], ['95148', 37.33, -121.79], ['95050', 37.351, -121.952],
  ['95051', 37.348, -121.984], ['94086', 37.371, -122.023], ['94087', 37.351, -122.036],
  ['95014', 37.318, -122.047], ['95129', 37.307, -122.0], ['94566', 37.662, -121.874],
  ['94568', 37.716, -121.912], ['94550', 37.682, -121.768],
];

const w = (day: FreeWindowT['day'], start: string, end: string): FreeWindowT => ({ day, start, end });

interface Sample {
  kid: string;
  mom: string;
  lang: string;
  other: string[];
  english: 'none' | 'some' | 'fluent';
  country: string;
  community: string;
  zip: string;
  personality: string[];
  hobbies: string[];
  tagalongs: Tagalong[];
  windows: FreeWindowT[];
  summary: string;
}

const SAMPLES: Sample[] = [
  {
    kid: 'Simran', mom: 'Harpreet', lang: 'Punjabi', other: ['Hindi'], english: 'some', country: 'IN', community: 'Sikh',
    zip: '94536', personality: ['warm', 'talkative', 'caring'], hobbies: ['cooking', 'gardening', 'prayer_group'],
    tagalongs: ['costco', 'indian_grocery', 'temple_church_gurdwara', 'park_loop'],
    windows: [w('tue', '10:00', '13:00'), w('sat', '09:00', '12:00'), w('sun', '08:00', '11:00')],
    summary: 'Harpreet runs the langar kitchen schedule in her head and grows the best methi on her street. She loves a long Costco run with chai after.',
  },
  {
    kid: 'Gurpreet', mom: 'Manjit', lang: 'Punjabi', other: ['Hindi', 'Urdu'], english: 'some', country: 'IN', community: 'Sikh',
    zip: '94538', personality: ['funny', 'warm', 'direct'], hobbies: ['cooking', 'walking', 'card_games'],
    tagalongs: ['costco', 'indian_grocery', 'park_loop', 'temple_church_gurdwara'],
    windows: [w('tue', '09:30', '12:30'), w('thu', '10:00', '12:00'), w('sat', '10:00', '13:00')],
    summary: 'Manjit walks Central Park every morning and knows everyone on the loop. She will out-bargain anyone at the sabzi counter.',
  },
  {
    kid: 'Priya', mom: 'Hansa', lang: 'Gujarati', other: ['Hindi'], english: 'some', country: 'IN', community: 'Gujarati',
    zip: '95035', personality: ['organized', 'caring', 'quiet'], hobbies: ['cooking', 'sewing', 'bollywood'],
    tagalongs: ['indian_grocery', 'fabric_store', 'mall_walk'],
    windows: [w('mon', '11:00', '14:00'), w('wed', '11:00', '14:00'), w('sat', '14:00', '17:00')],
    summary: 'Hansa makes thepla for the whole family every Sunday and has opinions about every fabric store in Milpitas.',
  },
  {
    kid: 'Rohan', mom: 'Sunita', lang: 'Hindi', other: ['Punjabi'], english: 'fluent', country: 'IN', community: '',
    zip: '94587', personality: ['curious', 'talkative', 'spontaneous'], hobbies: ['bollywood', 'walking', 'dancing'],
    tagalongs: ['mall_walk', 'indian_grocery', 'costco', 'farmers_market'],
    windows: [w('wed', '10:00', '12:00'), w('sat', '09:00', '12:00'), w('sun', '15:00', '18:00')],
    summary: 'Sunita retired from teaching and now teaches everyone around her anyway. She is always up for a mall walk and a new Bollywood release.',
  },
  {
    kid: 'Jenny', mom: 'Mi-young', lang: 'Korean', other: [], english: 'some', country: 'KR', community: '',
    zip: '95050', personality: ['organized', 'warm', 'homebody'], hobbies: ['k_dramas', 'cooking', 'gardening'],
    tagalongs: ['asian_grocery', 'costco', 'garden_center'],
    windows: [w('tue', '10:00', '13:00'), w('fri', '10:00', '13:00'), w('sat', '10:00', '12:00')],
    summary: 'Mi-young has kimchi fermenting in three fridges and a K-drama recommendation for every mood.',
  },
  {
    kid: 'Daniel', mom: 'Eun-hee', lang: 'Korean', other: ['English'], english: 'fluent', country: 'KR', community: 'Church',
    zip: '94087', personality: ['talkative', 'funny', 'caring'], hobbies: ['k_dramas', 'prayer_group', 'walking'],
    tagalongs: ['asian_grocery', 'temple_church_gurdwara', 'park_loop'],
    windows: [w('tue', '09:00', '12:00'), w('thu', '09:00', '12:00'), w('sun', '13:00', '16:00')],
    summary: 'Eun-hee leads the Thursday prayer group and power-walks Las Palmas park with anyone who can keep up.',
  },
  {
    kid: 'Kevin', mom: 'Lan', lang: 'Vietnamese', other: [], english: 'none', country: 'VN', community: '',
    zip: '95122', personality: ['quiet', 'caring', 'organized'], hobbies: ['cooking', 'gardening', 'deal_hunting'],
    tagalongs: ['asian_grocery', 'costco', 'garden_center', 'farmers_market'],
    windows: [w('mon', '09:00', '12:00'), w('wed', '09:00', '12:00'), w('sat', '08:00', '11:00')],
    summary: 'Lan grows lemongrass and bitter melon out back and knows which grocery has the best price on every herb.',
  },
  {
    kid: 'Andrea', mom: 'Guadalupe', lang: 'Spanish', other: [], english: 'some', country: 'MX', community: 'Jalisco',
    zip: '95112', personality: ['warm', 'funny', 'talkative'], hobbies: ['telenovelas', 'cooking', 'dancing'],
    tagalongs: ['latin_grocery', 'costco', 'temple_church_gurdwara', 'mall_walk'],
    windows: [w('tue', '10:00', '13:00'), w('sat', '09:00', '12:00'), w('sun', '13:00', '17:00')],
    summary: 'Guadalupe never misses the evening telenovela and makes pozole for anyone who mentions being tired.',
  },
  {
    kid: 'Marco', mom: 'Rosa', lang: 'Spanish', other: ['English'], english: 'fluent', country: 'MX', community: 'Michoacán',
    zip: '94544', personality: ['direct', 'curious', 'spontaneous'], hobbies: ['telenovelas', 'deal_hunting', 'walking'],
    tagalongs: ['latin_grocery', 'farmers_market', 'mall_walk', 'costco'],
    windows: [w('wed', '10:00', '13:00'), w('sat', '10:00', '13:00')],
    summary: 'Rosa can find the one good deal in any store and loves a Saturday farmers market with plenty of samples.',
  },
  {
    kid: 'Bea', mom: 'Marites', lang: 'Tagalog', other: ['English'], english: 'fluent', country: 'PH', community: 'Catholic',
    zip: '94541', personality: ['talkative', 'warm', 'funny'], hobbies: ['card_games', 'prayer_group', 'cooking'],
    tagalongs: ['asian_grocery', 'temple_church_gurdwara', 'mall_walk', 'costco'],
    windows: [w('thu', '10:00', '13:00'), w('sat', '09:00', '12:00'), w('sun', '12:00', '15:00')],
    summary: 'Marites hosts mahjong on Fridays and always brings too much pancit to church potlucks.',
  },
  {
    kid: 'Ethan', mom: 'Wai Ling', lang: 'Cantonese', other: ['Mandarin'], english: 'some', country: 'HK', community: '',
    zip: '94539', personality: ['quiet', 'curious', 'organized'], hobbies: ['walking', 'card_games', 'gardening'],
    tagalongs: ['asian_grocery', 'park_loop', 'garden_center'],
    windows: [w('mon', '08:00', '11:00'), w('thu', '08:00', '11:00'), w('sat', '08:00', '11:00')],
    summary: 'Wai Ling does tai chi at Lake Elizabeth at dawn and has a quiet gift for finding the freshest fish.',
  },
  {
    kid: 'Divya', mom: 'Lakshmi', lang: 'Tamil', other: ['English'], english: 'fluent', country: 'IN', community: 'Tamil',
    zip: '95014', personality: ['organized', 'caring', 'curious'], hobbies: ['cooking', 'prayer_group', 'gardening'],
    tagalongs: ['indian_grocery', 'temple_church_gurdwara', 'farmers_market'],
    windows: [w('tue', '10:00', '12:00'), w('fri', '17:00', '19:00'), w('sat', '09:00', '12:00')],
    summary: 'Lakshmi volunteers at the temple kitchen and keeps a curry leaf plant alive through every winter.',
  },
];

const SAMPLE_KID_ID = (i: number) => `00000000-0000-4000-8000-${String(i + 1).padStart(12, '0')}`;
const SAMPLE_MOM_ID = (i: number) => `10000000-0000-4000-8000-${String(i + 1).padStart(12, '0')}`;

async function main() {
  for (const slug of TAGALONGS) {
    const data = { name: TAGALONG_NAMES[slug], typicalMinutes: MINUTES[slug] };
    await db.activity.upsert({ where: { slug }, create: { slug, ...data }, update: data });
  }
  for (const [zip, lat, lng] of ZIPS) {
    await db.zipCentroid.upsert({ where: { zip }, create: { zip, lat, lng }, update: { lat, lng } });
  }

  for (const [i, s] of SAMPLES.entries()) {
    const kidId = SAMPLE_KID_ID(i);
    const momId = SAMPLE_MOM_ID(i);
    const centroid = ZIPS.find(([z]) => z === s.zip);
    await db.user.upsert({ where: { id: kidId }, create: { id: kidId, name: s.kid }, update: { name: s.kid } });
    const mom = {
      firstName: s.mom, firstLanguage: s.lang, otherLanguages: s.other, englishLevel: s.english,
      country: s.country, community: s.community, zip: s.zip,
      lat: centroid?.[1] ?? null, lng: centroid?.[2] ?? null, interviewTopic: 'done', status: 'complete',
    };
    await db.mom.upsert({ where: { id: momId }, create: { id: momId, kidId, ...mom }, update: mom });
    const profile = {
      personality: s.personality, hobbies: s.hobbies, tagalongs: s.tagalongs,
      freeWindows: s.windows.map((x) => ({ ...x })), summary: s.summary,
    };
    await db.momProfile.upsert({ where: { momId }, create: { momId, ...profile }, update: profile });
  }
  console.log(`Seeded ${TAGALONGS.length} activities, ${ZIPS.length} ZIPs, ${SAMPLES.length} sample moms.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
