const UNITS = ['zero', 'uno', 'due', 'tre', 'quattro', 'cinque', 'sei', 'sette', 'otto', 'nove',
  'dieci', 'undici', 'dodici', 'tredici', 'quattordici', 'quindici', 'sedici', 'diciassette', 'diciotto', 'diciannove'];
const TENS = ['', '', 'venti', 'trenta', 'quaranta', 'cinquanta'];
const WEEKDAYS = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'];
const MONTHS = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto',
  'settembre', 'ottobre', 'novembre', 'dicembre'];

/** Italian words for 0–59 (ventuno, ventotto, trentatré…). */
export function numberWord(n: number): string {
  if (n < 20) return UNITS[n];
  const t = TENS[Math.floor(n / 10)];
  const u = n % 10;
  if (u === 0) return t;
  const head = u === 1 || u === 8 ? t.slice(0, -1) : t; // ventuno, ventotto
  return head + (u === 3 ? 'tré' : UNITS[u]);
}

function hourPhrase(h: number): string {
  if (h === 0) return 'a mezzanotte';
  if (h === 12) return 'a mezzogiorno';
  if (h === 1) return "all'una";
  return `alle ${numberWord(h)}`;
}

function minutePhrase(m: number): string {
  if (m === 0) return '';
  if (m === 30) return ' e mezza';
  if (m === 15) return ' e un quarto';
  return ` e ${numberWord(m)}`;
}

/** Time only: "10:30" → «alle dieci e mezza». */
export function italianTime(hhmm: string): string {
  const [h, m] = hhmm.split(':').map(Number);
  return hourPhrase(h) + minutePhrase(m || 0);
}

/** `2026-12-10T10:00` → «giovedì 10 dicembre alle dieci». No timezone: the slot is local wall-clock time. */
export function italianDateTime(iso: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{1,2}):(\d{2}))?/.exec(iso.trim());
  if (!match) throw new Error(`bad slot datetime: ${iso}`);
  const [, y, mo, d, hh, mm] = match;
  const day = Number(d);
  const weekday = WEEKDAYS[new Date(Date.UTC(Number(y), Number(mo) - 1, day)).getUTCDay()];
  const date = `${weekday} ${day === 1 ? 'primo' : day} ${MONTHS[Number(mo) - 1]}`;
  return hh === undefined ? date : `${date} ${italianTime(`${hh}:${mm}`)}`;
}
