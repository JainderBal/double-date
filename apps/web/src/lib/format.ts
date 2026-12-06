import { countryName } from '@dd/shared';

const titleCase = (s: string) => s.replace(/\b\w/g, (c) => c.toUpperCase());

export const language = (l: string) => titleCase(l);
export const country = countryName;

// Tag-along times are wall-clock times where the moms live (the API's time zone), so they're shown there,
// not in the browser's zone: a kid in Toronto planning for moms in Fremont still sees "10:00 AM".
// Chat message times stay in the browser's zone: they're the kid's own clock.
const browserZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
let momsZone = browserZone;

/** Set once the API says where the moms are (from /me). */
export function setMomsTimeZone(tz: string | undefined) {
  if (tz) momsZone = tz;
}

const inMomsZone = (iso: string, opts: Intl.DateTimeFormatOptions) =>
  new Date(iso).toLocaleString(undefined, { ...opts, timeZone: momsZone });

/** " PST" when the moms' zone isn't the browser's, so nobody mistakes whose clock it is. */
function zoneTag(iso: string): string {
  if (momsZone === browserZone) return '';
  const part = new Intl.DateTimeFormat(undefined, { timeZone: momsZone, timeZoneName: 'short' })
    .formatToParts(new Date(iso)).find((p) => p.type === 'timeZoneName');
  return part ? ` ${part.value}` : '';
}

export const meetMonth = (iso: string) => inMomsZone(iso, { month: 'short' });
export const meetWeekday = (iso: string) => inMomsZone(iso, { weekday: 'short' });
export const meetDay = (iso: string) => inMomsZone(iso, { day: 'numeric' });
const meetClock = (iso: string) => inMomsZone(iso, { hour: 'numeric', minute: '2-digit' });

/** "1:00 PM–2:30 PM", plus the zone when it isn't the browser's. */
export function meetTimes(startIso: string, endIso: string) {
  return `${meetClock(startIso)}–${meetClock(endIso)}${zoneTag(startIso)}`;
}

/** "Tue, Dec 8, 1:00 PM–2:30 PM". */
export function timeRange(startIso: string, endIso: string) {
  return `${inMomsZone(startIso, { weekday: 'short', month: 'short', day: 'numeric' })}, ${meetTimes(startIso, endIso)}`;
}

/** A chat message's time, on the kid's own clock. */
export function clock(iso: string) {
  return new Date(iso).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
}

/** Wall-clock parts of an instant in the moms' zone. */
function partsIn(date: Date) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', { timeZone: momsZone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })
      .formatToParts(date).map((x) => [x.type, x.value]),
  );
  return { y: +p.year, mo: +p.month, d: +p.day, h: +p.hour, mi: +p.minute };
}

/** ISO instant -> datetime-local value, read in the moms' zone. */
export function isoToLocal(iso: string) {
  const { y, mo, d, h, mi } = partsIn(new Date(iso));
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${y}-${pad(mo)}-${pad(d)}T${pad(h)}:${pad(mi)}`;
}

/** datetime-local value, meant in the moms' zone -> ISO instant (what the API's zod schema wants). */
export function localToIso(local: string) {
  const [date, time] = local.split('T');
  const [y, mo, d] = date.split('-').map(Number);
  const [h, mi] = time.split(':').map(Number);
  const wanted = Date.UTC(y, mo - 1, d, h, mi);
  // Guess the instant, see what wall clock the moms' zone shows for it, and correct by the difference.
  let t = wanted;
  for (let i = 0; i < 2; i++) {
    const p = partsIn(new Date(t));
    t += wanted - Date.UTC(p.y, p.mo - 1, p.d, p.h, p.mi);
  }
  return new Date(t).toISOString();
}
