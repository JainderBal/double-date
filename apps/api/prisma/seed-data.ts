// Sample data for the seed. Edit freely: `npm run db:seed -w @dd/api` validates it and
// stops with a clear message if a tag, ZIP, country or time is wrong.
// Everyone here is fictional. First names only, nothing sensitive in summaries.
import type { FreeWindowT, Tagalong, Topic } from '@dd/shared';

// Approximate centres. Add the ZIPs your mutuals live in; an unknown ZIP just skips distance.
export const ZIPS: [string, number, number][] = [
  ['95376', 37.739, -121.434], ['95377', 37.705, -121.47], ['95391', 37.78, -121.54],
  ['94536', 37.562, -121.999], ['94538', 37.507, -121.963], ['94539', 37.518, -121.917],
  ['94555', 37.573, -122.046], ['94587', 37.596, -122.048], ['94544', 37.637, -122.067],
  ['94541', 37.674, -122.084], ['95035', 37.435, -121.895], ['95112', 37.344, -121.883],
  ['95122', 37.329, -121.833], ['95148', 37.33, -121.79], ['95050', 37.351, -121.952],
  ['95051', 37.348, -121.984], ['94086', 37.371, -122.023], ['94087', 37.351, -122.036],
  ['95014', 37.318, -122.047], ['95129', 37.307, -122.0], ['94566', 37.662, -121.874],
  ['94568', 37.716, -121.912], ['94550', 37.682, -121.768],
];

export const w = (day: FreeWindowT['day'], start: string, end: string): FreeWindowT => ({ day, start, end });

export interface Sample {
  /** Stable number, 1-999. Becomes the kid and mom ids, so never renumber or reuse one. */
  n: number;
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
  /** Optional interview, as the AI's question and the kid's answer per topic, in order. */
  interview?: { topic: Topic; q: string; a: string }[];
}

export const SAMPLES: Sample[] = [
  {
    n: 1, kid: 'Simran', mom: 'Harpreet', lang: 'Punjabi', other: ['Hindi'], english: 'some', country: 'IN', community: 'Sikh',
    zip: '94536', personality: ['warm', 'talkative', 'caring'], hobbies: ['cooking', 'gardening', 'prayer_group'],
    tagalongs: ['costco', 'indian_grocery', 'temple_church_gurdwara', 'park_loop'],
    windows: [w('tue', '10:00', '13:00'), w('sat', '09:00', '12:00'), w('sun', '08:00', '11:00')],
    summary: 'Harpreet runs the langar kitchen schedule in her head and grows the best methi on her street. She loves a long Costco run with chai after.',
    interview: [
      { topic: 'personality', q: 'What is your mom like? How would her oldest friend back home describe her?', a: "Loud in the best way. She feeds everyone who walks in and remembers every auntie's birthday." },
      { topic: 'routine', q: 'What does her week look like? When is she usually free, and where does she already go?', a: 'Tuesday mornings and weekends before noon. Costco on Saturdays, the gurdwara Sunday morning, Indian store whenever she runs out of atta.' },
      { topic: 'hobbies', q: 'What does she love doing when nobody needs anything from her?', a: 'Her garden, honestly. Methi, karela, tomatoes. And she cooks for the langar crew most weekends.' },
    ],
  },
  {
    n: 2, kid: 'Gurpreet', mom: 'Manjit', lang: 'Punjabi', other: ['Hindi', 'Urdu'], english: 'some', country: 'IN', community: 'Sikh',
    zip: '94538', personality: ['funny', 'warm', 'direct'], hobbies: ['cooking', 'walking', 'card_games'],
    tagalongs: ['costco', 'indian_grocery', 'park_loop', 'temple_church_gurdwara'],
    windows: [w('tue', '09:30', '12:30'), w('thu', '10:00', '12:00'), w('sat', '10:00', '13:00')],
    summary: 'Manjit walks Central Park every morning and knows everyone on the loop. She will out-bargain anyone at the sabzi counter.',
  },
  {
    n: 3, kid: 'Priya', mom: 'Hansa', lang: 'Gujarati', other: ['Hindi'], english: 'some', country: 'IN', community: 'Gujarati',
    zip: '95035', personality: ['organized', 'caring', 'quiet'], hobbies: ['cooking', 'sewing', 'bollywood'],
    tagalongs: ['indian_grocery', 'fabric_store', 'mall_walk'],
    windows: [w('mon', '11:00', '14:00'), w('wed', '11:00', '14:00'), w('sat', '14:00', '17:00')],
    summary: 'Hansa makes thepla for the whole family every Sunday and has opinions about every fabric store in Milpitas.',
  },
  {
    n: 4, kid: 'Rohan', mom: 'Sunita', lang: 'Hindi', other: ['Punjabi'], english: 'fluent', country: 'IN', community: '',
    zip: '94587', personality: ['curious', 'talkative', 'spontaneous'], hobbies: ['bollywood', 'walking', 'dancing'],
    tagalongs: ['mall_walk', 'indian_grocery', 'costco', 'farmers_market'],
    windows: [w('wed', '10:00', '12:00'), w('sat', '09:00', '12:00'), w('sun', '15:00', '18:00')],
    summary: 'Sunita retired from teaching and now teaches everyone around her anyway. She is always up for a mall walk and a new Bollywood release.',
  },
  {
    n: 5, kid: 'Jenny', mom: 'Mi-young', lang: 'Korean', other: [], english: 'some', country: 'KR', community: '',
    zip: '95050', personality: ['organized', 'warm', 'homebody'], hobbies: ['k_dramas', 'cooking', 'gardening'],
    tagalongs: ['asian_grocery', 'costco', 'garden_center'],
    windows: [w('tue', '10:00', '13:00'), w('fri', '10:00', '13:00'), w('sat', '10:00', '12:00')],
    summary: 'Mi-young has kimchi fermenting in three fridges and a K-drama recommendation for every mood.',
  },
  {
    n: 6, kid: 'Daniel', mom: 'Eun-hee', lang: 'Korean', other: ['English'], english: 'fluent', country: 'KR', community: 'Church',
    zip: '94087', personality: ['talkative', 'funny', 'caring'], hobbies: ['k_dramas', 'prayer_group', 'walking'],
    tagalongs: ['asian_grocery', 'temple_church_gurdwara', 'park_loop'],
    windows: [w('tue', '09:00', '12:00'), w('thu', '09:00', '12:00'), w('sun', '13:00', '16:00')],
    summary: 'Eun-hee leads the Thursday prayer group and power-walks Las Palmas park with anyone who can keep up.',
  },
  {
    n: 7, kid: 'Kevin', mom: 'Lan', lang: 'Vietnamese', other: [], english: 'none', country: 'VN', community: '',
    zip: '95122', personality: ['quiet', 'caring', 'organized'], hobbies: ['cooking', 'gardening', 'deal_hunting'],
    tagalongs: ['asian_grocery', 'costco', 'garden_center', 'farmers_market'],
    windows: [w('mon', '09:00', '12:00'), w('wed', '09:00', '12:00'), w('sat', '08:00', '11:00')],
    summary: 'Lan grows lemongrass and bitter melon out back and knows which grocery has the best price on every herb.',
  },
  {
    n: 8, kid: 'Andrea', mom: 'Guadalupe', lang: 'Spanish', other: [], english: 'some', country: 'MX', community: 'Jalisco',
    zip: '95112', personality: ['warm', 'funny', 'talkative'], hobbies: ['telenovelas', 'cooking', 'dancing'],
    tagalongs: ['latin_grocery', 'costco', 'temple_church_gurdwara', 'mall_walk'],
    windows: [w('tue', '10:00', '13:00'), w('sat', '09:00', '12:00'), w('sun', '13:00', '17:00')],
    summary: 'Guadalupe never misses the evening telenovela and makes pozole for anyone who mentions being tired.',
  },
  {
    n: 9, kid: 'Marco', mom: 'Rosa', lang: 'Spanish', other: ['English'], english: 'fluent', country: 'MX', community: 'Michoacán',
    zip: '94544', personality: ['direct', 'curious', 'spontaneous'], hobbies: ['telenovelas', 'deal_hunting', 'walking'],
    tagalongs: ['latin_grocery', 'farmers_market', 'mall_walk', 'costco'],
    windows: [w('wed', '10:00', '13:00'), w('sat', '10:00', '13:00')],
    summary: 'Rosa can find the one good deal in any store and loves a Saturday farmers market with plenty of samples.',
  },
  {
    n: 10, kid: 'Bea', mom: 'Marites', lang: 'Tagalog', other: ['English'], english: 'fluent', country: 'PH', community: 'Catholic',
    zip: '94541', personality: ['talkative', 'warm', 'funny'], hobbies: ['card_games', 'prayer_group', 'cooking'],
    tagalongs: ['asian_grocery', 'temple_church_gurdwara', 'mall_walk', 'costco'],
    windows: [w('thu', '10:00', '13:00'), w('sat', '09:00', '12:00'), w('sun', '12:00', '15:00')],
    summary: 'Marites hosts mahjong on Fridays and always brings too much pancit to church potlucks.',
  },
  {
    n: 11, kid: 'Ethan', mom: 'Wai Ling', lang: 'Cantonese', other: ['Mandarin'], english: 'some', country: 'HK', community: '',
    zip: '94539', personality: ['quiet', 'curious', 'organized'], hobbies: ['walking', 'card_games', 'gardening'],
    tagalongs: ['asian_grocery', 'park_loop', 'garden_center'],
    windows: [w('mon', '08:00', '11:00'), w('thu', '08:00', '11:00'), w('sat', '08:00', '11:00')],
    summary: 'Wai Ling does tai chi at Lake Elizabeth at dawn and has a quiet gift for finding the freshest fish.',
  },
  {
    n: 12, kid: 'Divya', mom: 'Lakshmi', lang: 'Tamil', other: ['English'], english: 'fluent', country: 'IN', community: 'Tamil',
    zip: '95014', personality: ['organized', 'caring', 'curious'], hobbies: ['cooking', 'prayer_group', 'gardening'],
    tagalongs: ['indian_grocery', 'temple_church_gurdwara', 'farmers_market'],
    windows: [w('tue', '10:00', '12:00'), w('fri', '17:00', '19:00'), w('sat', '09:00', '12:00')],
    summary: 'Lakshmi volunteers at the temple kitchen and keeps a curry leaf plant alive through every winter.',
  },
  {
    n: 13, kid: 'Minji', mom: 'Young-hee', lang: 'Korean', other: [], english: 'some', country: 'KR', community: 'Church',
    zip: '95051', personality: ['warm', 'caring', 'talkative'], hobbies: ['cooking', 'walking', 'k_dramas'],
    tagalongs: ['costco', 'park_loop', 'asian_grocery'],
    windows: [w('tue', '10:00', '13:00'), w('sat', '09:00', '12:00'), w('sun', '13:00', '16:00')],
    summary: 'Young-hee makes the banchan for the church lunch every Sunday and sends everyone home with leftovers. She walks the park loop every morning and never says no to a Costco run.',
  },
  {
    n: 14, kid: 'Ji-woo', mom: 'Sun-ja', lang: 'Korean', other: [], english: 'none', country: 'KR', community: '',
    zip: '95014', personality: ['quiet', 'organized', 'homebody'], hobbies: ['gardening', 'cooking', 'walking'],
    tagalongs: ['garden_center', 'asian_grocery', 'park_loop'],
    windows: [w('mon', '09:00', '12:00'), w('wed', '09:00', '12:00'), w('fri', '09:00', '11:00')],
    summary: 'Sun-ja grows perilla leaves and Korean peppers along every inch of her back fence. She walks Memorial Park slowly and notices every new flower.',
  },
  {
    n: 15, kid: 'Grace', mom: 'Kyung-ja', lang: 'Korean', other: ['English'], english: 'fluent', country: 'KR', community: 'Church',
    zip: '94086', personality: ['funny', 'direct', 'spontaneous'], hobbies: ['card_games', 'deal_hunting', 'walking'],
    tagalongs: ['mall_walk', 'costco', 'asian_grocery'],
    windows: [w('wed', '10:00', '13:00'), w('sat', '10:00', '13:00')],
    summary: 'Kyung-ja is unbeatable at hwatu and loves to say so. She knows every sale at Valley Fair before it is announced.',
  },
  {
    n: 16, kid: 'Seo-yeon', mom: 'Hye-jin', lang: 'Korean', other: ['English'], english: 'some', country: 'KR', community: '',
    zip: '94539', personality: ['curious', 'warm', 'organized'], hobbies: ['sewing', 'k_dramas', 'gardening'],
    tagalongs: ['fabric_store', 'garden_center', 'farmers_market'],
    windows: [w('tue', '13:00', '16:00'), w('thu', '13:00', '16:00'), w('sat', '09:00', '12:00')],
    summary: 'Hye-jin sews bojagi wrapping cloths from scraps and gives them away as gifts. She will happily spend a whole morning at the farmers market comparing pears.',
  },
  {
    n: 17, kid: 'Brian', mom: 'Mi-sook', lang: 'Korean', other: [], english: 'some', country: 'KR', community: 'Buddhist',
    zip: '95129', personality: ['quiet', 'caring', 'curious'], hobbies: ['walking', 'cooking', 'prayer_group'],
    tagalongs: ['park_loop', 'temple_church_gurdwara', 'asian_grocery'],
    windows: [w('mon', '08:00', '11:00'), w('thu', '08:00', '11:00'), w('sun', '09:00', '12:00')],
    summary: 'Mi-sook walks before sunrise and goes to the temple on Sunday mornings. Her doenjang jjigae has converted more than one neighbor.',
  },
  {
    n: 18, kid: 'Hana', mom: 'Jung-ah', lang: 'Korean', other: ['English'], english: 'fluent', country: 'KR', community: '',
    zip: '94566', personality: ['talkative', 'spontaneous', 'funny'], hobbies: ['dancing', 'reality_tv', 'walking'],
    tagalongs: ['mall_walk', 'park_loop', 'costco'],
    windows: [w('tue', '09:00', '11:00'), w('fri', '10:00', '13:00'), w('sat', '14:00', '17:00')],
    summary: 'Jung-ah never misses her line dancing class and has a strong opinion on every reality show. She is always up for a mall walk with bubble tea after.',
  },
  {
    n: 19, kid: 'Joon', mom: 'Soon-ok', lang: 'Korean', other: [], english: 'none', country: 'KR', community: 'Church',
    zip: '94555', personality: ['warm', 'homebody', 'caring'], hobbies: ['cooking', 'prayer_group', 'gardening'],
    tagalongs: ['asian_grocery', 'temple_church_gurdwara', 'garden_center'],
    windows: [w('wed', '10:00', '12:00'), w('sat', '09:00', '11:00'), w('sun', '12:00', '15:00')],
    summary: 'Soon-ok makes kimchi in batches big enough for three families and still says it is not enough. She would love a friend to come along to H Mart on Wednesdays.',
  },
  {
    n: 20, kid: 'Esther', mom: 'Myung-hee', lang: 'Korean', other: ['English'], english: 'some', country: 'KR', community: '',
    zip: '94568', personality: ['organized', 'direct', 'curious'], hobbies: ['deal_hunting', 'k_dramas', 'card_games'],
    tagalongs: ['costco', 'farmers_market', 'mall_walk'],
    windows: [w('mon', '10:00', '13:00'), w('wed', '10:00', '13:00'), w('sat', '10:00', '12:00')],
    summary: 'Myung-hee keeps a spreadsheet of grocery prices across four stores. She binges a whole K-drama in a weekend and then wants to talk about it.',
  },
];
