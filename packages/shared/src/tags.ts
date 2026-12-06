// Fixed tag lists. The AI must pick from these, so matching compares exact values.

export const PERSONALITY = [
  'warm', 'talkative', 'quiet', 'funny', 'organized',
  'spontaneous', 'caring', 'direct', 'curious', 'homebody',
] as const;

export const HOBBIES = [
  'cooking', 'gardening', 'walking', 'k_dramas', 'hiking', 'noraebang',
  'reality_tv', 'sewing', 'dancing', 'prayer_group', 'card_games', 'deal_hunting',
] as const;

// Places she already goes; each doubles as a side-by-side outing in the catalog.
export const TAGALONGS = [
  'costco', 'h_mart', 'korean_bakery', 'jjimjilbang', 'farmers_market',
  'mall_walk', 'park_loop', 'garden_center', 'church_temple', 'fabric_store',
] as const;

export const TAGALONG_NAMES: Record<Tagalong, string> = {
  costco: 'Costco run',
  h_mart: 'H Mart run',
  korean_bakery: 'Korean bakery stop',
  jjimjilbang: 'Korean spa day',
  farmers_market: 'Farmers market',
  mall_walk: 'Mall walk',
  park_loop: 'Park loop',
  garden_center: 'Garden center',
  church_temple: 'Church or temple event',
  fabric_store: 'Fabric store',
};

export const DAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const;
export const TOPICS = ['personality', 'routine', 'hobbies'] as const;
export const ENGLISH_LEVELS = ['none', 'some', 'fluent'] as const;

export type Personality = (typeof PERSONALITY)[number];
export type Hobby = (typeof HOBBIES)[number];
export type Tagalong = (typeof TAGALONGS)[number];
export type Day = (typeof DAYS)[number];
export type Topic = (typeof TOPICS)[number];
export type InterviewTopic = Topic | 'done';
export type EnglishLevel = (typeof ENGLISH_LEVELS)[number];

export function nextTopic(topic: Topic): InterviewTopic {
  const i = TOPICS.indexOf(topic);
  return i === TOPICS.length - 1 ? 'done' : TOPICS[i + 1];
}

export function tagLabel(tag: string): string {
  return (TAGALONG_NAMES as Record<string, string>)[tag] ?? tag.replace(/_/g, ' ');
}
