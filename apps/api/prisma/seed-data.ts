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
    n: 1, kid: 'Sarah', mom: 'Mi-kyung', lang: 'Korean', other: [], english: 'some', country: 'KR', community: 'Church',
    zip: '94536', personality: ['warm', 'talkative', 'caring'], hobbies: ['cooking', 'gardening', 'prayer_group'],
    tagalongs: ['costco', 'h_mart', 'church_temple', 'park_loop'],
    windows: [w('tue', '10:00', '13:00'), w('sat', '09:00', '12:00'), w('sun', '08:00', '11:00')],
    summary: 'Mi-kyung runs the church kitchen schedule in her head and grows the best perilla leaves on her street. She loves a long Costco run with barley tea after.',
    interview: [
      { topic: 'personality', q: 'What is your mom like? How would her oldest friend back home describe her?', a: "Loud in the best way. She feeds everyone who walks in and remembers every imo's birthday." },
      { topic: 'routine', q: 'What does her week look like? When is she usually free, and where does she already go?', a: 'Tuesday mornings and weekends before noon. Costco on Saturdays, church Sunday morning, H Mart whenever she runs out of gochugaru.' },
      { topic: 'hobbies', q: 'What does she love doing when nobody needs anything from her?', a: 'Her garden, honestly. Perilla, Korean peppers, squash. And she cooks for the church lunch most weekends.' },
    ],
  },
  {
    n: 2, kid: 'Eric', mom: 'Jung-sook', lang: 'Korean', other: ['English'], english: 'some', country: 'KR', community: 'Busan',
    zip: '94538', personality: ['funny', 'warm', 'direct'], hobbies: ['cooking', 'walking', 'card_games'],
    tagalongs: ['costco', 'h_mart', 'park_loop', 'church_temple'],
    windows: [w('tue', '09:30', '12:30'), w('thu', '10:00', '12:00'), w('sat', '10:00', '13:00')],
    summary: 'Jung-sook walks Central Park every morning and knows everyone on the loop. She will out-bargain anyone at the H Mart produce counter and never loses at go-stop.',
  },
  {
    n: 3, kid: 'Yuna', mom: 'Hyun-joo', lang: 'Korean', other: [], english: 'some', country: 'KR', community: 'Buddhist temple',
    zip: '95035', personality: ['organized', 'caring', 'quiet'], hobbies: ['cooking', 'sewing', 'k_dramas'],
    tagalongs: ['h_mart', 'fabric_store', 'mall_walk'],
    windows: [w('mon', '11:00', '14:00'), w('wed', '11:00', '14:00'), w('sat', '14:00', '17:00')],
    summary: 'Hyun-joo makes a week of banchan every Sunday and has opinions about every fabric store in Milpitas.',
  },
  {
    n: 4, kid: 'Andrew', mom: 'Kyung-hee', lang: 'Korean', other: ['English'], english: 'fluent', country: 'KR', community: '',
    zip: '94587', personality: ['curious', 'talkative', 'spontaneous'], hobbies: ['hiking', 'walking', 'dancing'],
    tagalongs: ['mall_walk', 'korean_bakery', 'costco', 'farmers_market'],
    windows: [w('wed', '10:00', '12:00'), w('sat', '09:00', '12:00'), w('sun', '15:00', '18:00')],
    summary: 'Kyung-hee retired from teaching and now teaches everyone around her anyway. She is always up for a mall walk, and her hiking club does Mission Peak every Saturday.',
  },
  {
    n: 5, kid: 'Jenny', mom: 'Mi-young', lang: 'Korean', other: [], english: 'some', country: 'KR', community: '',
    zip: '95050', personality: ['organized', 'warm', 'homebody'], hobbies: ['k_dramas', 'cooking', 'gardening'],
    tagalongs: ['h_mart', 'costco', 'garden_center'],
    windows: [w('tue', '10:00', '13:00'), w('fri', '10:00', '13:00'), w('sat', '10:00', '12:00')],
    summary: 'Mi-young has kimchi fermenting in three fridges and a K-drama recommendation for every mood.',
  },
  {
    n: 6, kid: 'Daniel', mom: 'Eun-hee', lang: 'Korean', other: ['English'], english: 'fluent', country: 'KR', community: 'Church',
    zip: '94087', personality: ['talkative', 'funny', 'caring'], hobbies: ['k_dramas', 'prayer_group', 'walking'],
    tagalongs: ['h_mart', 'church_temple', 'park_loop'],
    windows: [w('tue', '09:00', '12:00'), w('thu', '09:00', '12:00'), w('sun', '13:00', '16:00')],
    summary: 'Eun-hee leads the Thursday prayer group and power-walks Las Palmas park with anyone who can keep up.',
  },
  {
    n: 7, kid: 'Kevin', mom: 'Ok-soon', lang: 'Korean', other: [], english: 'none', country: 'KR', community: '',
    zip: '95122', personality: ['quiet', 'caring', 'organized'], hobbies: ['cooking', 'gardening', 'deal_hunting'],
    tagalongs: ['h_mart', 'costco', 'garden_center', 'farmers_market'],
    windows: [w('mon', '09:00', '12:00'), w('wed', '09:00', '12:00'), w('sat', '08:00', '11:00')],
    summary: 'Ok-soon grows perilla and Korean peppers out back and knows which market has the best price on every vegetable.',
  },
  {
    n: 8, kid: 'Christine', mom: 'Sun-hee', lang: 'Korean', other: [], english: 'some', country: 'KR', community: 'Church',
    zip: '95112', personality: ['warm', 'funny', 'talkative'], hobbies: ['noraebang', 'cooking', 'dancing'],
    tagalongs: ['korean_bakery', 'costco', 'church_temple', 'mall_walk'],
    windows: [w('tue', '10:00', '13:00'), w('sat', '09:00', '12:00'), w('sun', '13:00', '17:00')],
    summary: 'Sun-hee never misses choir practice and makes doenjang jjigae for anyone who mentions being tired.',
  },
  {
    n: 9, kid: 'Jason', mom: 'Young-mi', lang: 'Korean', other: ['English'], english: 'fluent', country: 'KR', community: 'Seoul',
    zip: '94544', personality: ['direct', 'curious', 'spontaneous'], hobbies: ['noraebang', 'deal_hunting', 'walking'],
    tagalongs: ['jjimjilbang', 'farmers_market', 'mall_walk', 'costco'],
    windows: [w('wed', '10:00', '13:00'), w('sat', '10:00', '13:00')],
    summary: 'Young-mi can find the one good deal in any store and never turns down a Saturday at the Korean spa.',
  },
  {
    n: 10, kid: 'Hannah', mom: 'Hye-young', lang: 'Korean', other: ['English'], english: 'fluent', country: 'KR', community: 'Catholic',
    zip: '94541', personality: ['talkative', 'warm', 'funny'], hobbies: ['card_games', 'prayer_group', 'cooking'],
    tagalongs: ['h_mart', 'church_temple', 'mall_walk', 'costco'],
    windows: [w('thu', '10:00', '13:00'), w('sat', '09:00', '12:00'), w('sun', '12:00', '15:00')],
    summary: 'Hye-young hosts go-stop on Fridays and always brings too much japchae to church potlucks.',
  },
  {
    n: 11, kid: 'Ethan', mom: 'Eun-joo', lang: 'Korean', other: [], english: 'some', country: 'KR', community: '',
    zip: '94539', personality: ['quiet', 'curious', 'organized'], hobbies: ['walking', 'card_games', 'gardening'],
    tagalongs: ['h_mart', 'park_loop', 'garden_center'],
    windows: [w('mon', '08:00', '11:00'), w('thu', '08:00', '11:00'), w('sat', '08:00', '11:00')],
    summary: 'Eun-joo walks Lake Elizabeth at dawn and has a quiet gift for finding the freshest fish at H Mart.',
  },
  {
    n: 12, kid: 'Sophia', mom: 'Min-ja', lang: 'Korean', other: ['English'], english: 'fluent', country: 'KR', community: 'Buddhist temple',
    zip: '95014', personality: ['organized', 'caring', 'curious'], hobbies: ['cooking', 'prayer_group', 'gardening'],
    tagalongs: ['h_mart', 'church_temple', 'farmers_market'],
    windows: [w('tue', '10:00', '12:00'), w('fri', '17:00', '19:00'), w('sat', '09:00', '12:00')],
    summary: 'Min-ja volunteers in the temple kitchen and keeps a jujube tree alive through every winter.',
  },
  {
    n: 13, kid: 'Minji', mom: 'Young-hee', lang: 'Korean', other: [], english: 'some', country: 'KR', community: 'Church',
    zip: '95051', personality: ['warm', 'caring', 'talkative'], hobbies: ['cooking', 'walking', 'k_dramas'],
    tagalongs: ['costco', 'park_loop', 'h_mart'],
    windows: [w('tue', '10:00', '13:00'), w('sat', '09:00', '12:00'), w('sun', '13:00', '16:00')],
    summary: 'Young-hee makes the banchan for the church lunch every Sunday and sends everyone home with leftovers. She walks the park loop every morning and never says no to a Costco run.',
  },
  {
    n: 14, kid: 'Ji-woo', mom: 'Sun-ja', lang: 'Korean', other: [], english: 'none', country: 'KR', community: '',
    zip: '95014', personality: ['quiet', 'organized', 'homebody'], hobbies: ['gardening', 'cooking', 'walking'],
    tagalongs: ['garden_center', 'h_mart', 'park_loop'],
    windows: [w('mon', '09:00', '12:00'), w('wed', '09:00', '12:00'), w('fri', '09:00', '11:00')],
    summary: 'Sun-ja grows perilla leaves and Korean peppers along every inch of her back fence. She walks Memorial Park slowly and notices every new flower.',
  },
  {
    n: 15, kid: 'Grace', mom: 'Kyung-ja', lang: 'Korean', other: ['English'], english: 'fluent', country: 'KR', community: 'Church',
    zip: '94086', personality: ['funny', 'direct', 'spontaneous'], hobbies: ['card_games', 'deal_hunting', 'walking'],
    tagalongs: ['mall_walk', 'costco', 'h_mart'],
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
    tagalongs: ['park_loop', 'church_temple', 'h_mart'],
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
    tagalongs: ['h_mart', 'church_temple', 'garden_center'],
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
