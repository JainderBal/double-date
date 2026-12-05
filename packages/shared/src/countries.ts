// Countries offered in Mom setup, with the world region culture scoring uses.
// Add more as your mutuals need them; a country missing here simply has no region.

export interface Country {
  code: string;
  name: string;
  region: string;
}

export const COUNTRIES: Country[] = [
  { code: 'IN', name: 'India', region: 'south_asia' },
  { code: 'PK', name: 'Pakistan', region: 'south_asia' },
  { code: 'BD', name: 'Bangladesh', region: 'south_asia' },
  { code: 'NP', name: 'Nepal', region: 'south_asia' },
  { code: 'LK', name: 'Sri Lanka', region: 'south_asia' },
  { code: 'CN', name: 'China', region: 'east_asia' },
  { code: 'TW', name: 'Taiwan', region: 'east_asia' },
  { code: 'HK', name: 'Hong Kong', region: 'east_asia' },
  { code: 'KR', name: 'South Korea', region: 'east_asia' },
  { code: 'JP', name: 'Japan', region: 'east_asia' },
  { code: 'VN', name: 'Vietnam', region: 'southeast_asia' },
  { code: 'PH', name: 'Philippines', region: 'southeast_asia' },
  { code: 'TH', name: 'Thailand', region: 'southeast_asia' },
  { code: 'ID', name: 'Indonesia', region: 'southeast_asia' },
  { code: 'KH', name: 'Cambodia', region: 'southeast_asia' },
  { code: 'LA', name: 'Laos', region: 'southeast_asia' },
  { code: 'MX', name: 'Mexico', region: 'latin_america' },
  { code: 'GT', name: 'Guatemala', region: 'latin_america' },
  { code: 'SV', name: 'El Salvador', region: 'latin_america' },
  { code: 'HN', name: 'Honduras', region: 'latin_america' },
  { code: 'CO', name: 'Colombia', region: 'latin_america' },
  { code: 'PE', name: 'Peru', region: 'latin_america' },
  { code: 'BR', name: 'Brazil', region: 'latin_america' },
  { code: 'VE', name: 'Venezuela', region: 'latin_america' },
  { code: 'CU', name: 'Cuba', region: 'caribbean' },
  { code: 'DO', name: 'Dominican Republic', region: 'caribbean' },
  { code: 'HT', name: 'Haiti', region: 'caribbean' },
  { code: 'JM', name: 'Jamaica', region: 'caribbean' },
  { code: 'NG', name: 'Nigeria', region: 'west_africa' },
  { code: 'GH', name: 'Ghana', region: 'west_africa' },
  { code: 'ET', name: 'Ethiopia', region: 'east_africa' },
  { code: 'ER', name: 'Eritrea', region: 'east_africa' },
  { code: 'KE', name: 'Kenya', region: 'east_africa' },
  { code: 'EG', name: 'Egypt', region: 'mena' },
  { code: 'IR', name: 'Iran', region: 'mena' },
  { code: 'IQ', name: 'Iraq', region: 'mena' },
  { code: 'SY', name: 'Syria', region: 'mena' },
  { code: 'LB', name: 'Lebanon', region: 'mena' },
  { code: 'AF', name: 'Afghanistan', region: 'mena' },
  { code: 'TR', name: 'Turkey', region: 'mena' },
  { code: 'UA', name: 'Ukraine', region: 'eastern_europe' },
  { code: 'RU', name: 'Russia', region: 'eastern_europe' },
  { code: 'PL', name: 'Poland', region: 'eastern_europe' },
  { code: 'RO', name: 'Romania', region: 'eastern_europe' },
];

const BY_CODE = new Map(COUNTRIES.map((c) => [c.code, c]));

export function regionOf(code: string): string | undefined {
  return BY_CODE.get(code.toUpperCase())?.region;
}

export function countryName(code: string): string {
  return BY_CODE.get(code.toUpperCase())?.name ?? code;
}
