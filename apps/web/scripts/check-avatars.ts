// Checks that no two people share a voxel avatar. Pass "kind|id|name|country|community" lines on stdin.
//   docker exec -i dd-verify psql ... | node scripts/check-avatars.ts
import { readFileSync } from 'node:fs';
import { avatarSpec, specKey, type Kind } from '../src/lib/avatar/spec.ts';

const people = readFileSync(0, 'utf8').split('\n').map((l) => l.trim()).filter(Boolean).map((l) => {
  const [kind, id, name, country = '', community = ''] = l.split('|');
  return { kind: kind as Kind, id, name, culture: country ? { country, community } : undefined };
});
const seen = new Map<string, string>();
let dupes = 0;
for (const p of people) {
  const key = specKey(avatarSpec(p.id, p.kind, p.culture));
  if (seen.has(key)) { dupes++; console.log(`SAME FACE: ${p.name} and ${seen.get(key)}`); }
  else seen.set(key, p.name);
}
console.log(`${people.length} people, ${seen.size} different avatars, ${dupes} duplicates`);
process.exit(dupes ? 1 : 0);
