// Port of HandoffParser.kt for extracting event dates, times, and locations from captured text

export interface HandoffEvidence {
  field: string;
  line: string;
  matched: string;
}

export interface HandoffSuggestion {
  title: string;
  date: string | null; // YYYY-MM-DD
  time: string | null; // HH:MM
  location: string;
  evidence: HandoffEvidence[];
}

const MONTH_GROUPS: string[][] = [
  ['jan', 'january', 'januari'],
  ['feb', 'february', 'februari'],
  ['mar', 'march', 'mac', 'maret'],
  ['apr', 'april'],
  ['may', 'mei'],
  ['jun', 'june', 'juni'],
  ['jul', 'july', 'julai', 'juli'],
  ['aug', 'august', 'ogos', 'agustus', 'ags'],
  ['sep', 'sept', 'september'],
  ['oct', 'october', 'okt', 'oktober'],
  ['nov', 'november'],
  ['dec', 'december', 'dis', 'disember', 'des', 'desember'],
];

const MONTH_MAP = new Map<string, number>();
MONTH_GROUPS.forEach((group, idx) => group.forEach((name) => MONTH_MAP.set(name, idx + 1)));

const monthPattern = Array.from(MONTH_MAP.keys())
  .sort((a, b) => b.length - a.length)
  .join('|');

const dayFirstRegex = new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+(${monthPattern})[.,]?[ \\t]+(\\d{4})\\b`, 'gi');
const monthFirstRegex = new RegExp(`\\b(${monthPattern})\\s+(\\d{1,2})(?:st|nd|rd|th)?[,]?[ \\t]+(\\d{4})\\b`, 'gi');
const isoRegex = /(?<![\d/.-])(\d{4})([-/.])(\d{1,2})\2(\d{1,2})(?![\d/.-])/g;
const numericRegex = /(?<![\d/.-])(\d{1,2})([-/.])(\d{1,2})\2(\d{4})(?![\d/.-])/g;
const dateRangeRegex = new RegExp(`\\b\\d{1,2}\\s*(?:[-–—]|to|hingga)\\s*\\d{1,2}\\s+(${monthPattern})\\b`, 'i');
const timeRangeRegex =
  /(?<![\d:])\d{1,2}(?:[:.]\d{2})?\s*(?:[-–—]|to|hingga)\s*\d{1,2}(?:[:.]\d{2})?\s*(?:a\.?m\.?|p\.?m\.?|pagi|tengah hari|petang|malam)\b/i;
const markedClockRegex =
  /(?<![\d:.])(1[0-2]|0?[1-9])(?:[:.]([0-5]\d))?\s*(a\.?m\.?|p\.?m\.?|pagi|tengah hari|petang|malam)(?!\w)/gi;
const clock24Regex = /(?<![\d:\w])([01]?\d|2[0-3]):([0-5]\d)(?![\d:\w])/g;
const explicitTimeZoneRegex =
  /\b(?:UTC|GMT|MYT|SGT|PST|PDT|EST|EDT|CET|CEST|JST|KST)\b|(?:\d{1,2}:\d{2})\s*[+-]\d{2}:?\d{2}\b/i;
const locationLabelRegex = /^(?:venue|location|address|lokasi|tempat|alamat)\b\s*[:：–-]\s*/i;
const streetPrefixRegex =
  /^(?:\d+[a-zA-Z]?(?:\s*[-/]\s*\d+)?[\s,]+)?(?:jalan|lorong|persiaran|lebuh|lebuhraya|lrg\.?|jln\.?)\s+\S/i;
const numberedStreetRegex =
  /^\d+[A-Z]?\s+.+\b(?:street|road|avenue|lane|drive|boulevard|st\.|rd\.|ave\.)(?:\s|,|$)/i;
const scheduleLabelRegex = /^(?:date|time|start|tarikh|masa|waktu)\b\s*[:：–-]/i;
const nextScheduleFieldRegex = /[\s|;,]+(?=(?:date|time|start|tarikh|masa|waktu)\b\s*[:：])/i;

function validDateString(year: number, month: number, day: number): string | null {
  if (year < 1900 || year > 2200 || month < 1 || month > 12 || day < 1 || day > 31) return null;
  const dt = new Date(year, month - 1, day);
  if (dt.getFullYear() !== year || dt.getMonth() !== month - 1 || dt.getDate() !== day) return null;
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

interface Candidate {
  value: string;
  line: string;
  matched: string;
}

function datesIn(line: string): Candidate[] {
  const out: Candidate[] = [];
  for (const m of line.matchAll(isoRegex)) {
    const val = validDateString(Number(m[1]), Number(m[3]), Number(m[4]));
    if (val) out.push({ value: val, line, matched: m[0] });
  }
  for (const m of line.matchAll(numericRegex)) {
    const first = Number(m[1]);
    const second = Number(m[3]);
    const year = Number(m[4]);
    let val: string | null = null;
    if (first > 12 || first === second) val = validDateString(year, second, first);
    else if (second > 12) val = validDateString(year, first, second);
    if (val) out.push({ value: val, line, matched: m[0] });
  }
  for (const m of line.matchAll(dayFirstRegex)) {
    const month = MONTH_MAP.get(m[2].toLowerCase()) ?? 0;
    const val = validDateString(Number(m[3]), month, Number(m[1]));
    if (val) out.push({ value: val, line, matched: m[0] });
  }
  for (const m of line.matchAll(monthFirstRegex)) {
    const month = MONTH_MAP.get(m[1].toLowerCase()) ?? 0;
    const val = validDateString(Number(m[3]), month, Number(m[2]));
    if (val) out.push({ value: val, line, matched: m[0] });
  }
  return out;
}

function hasAmbiguousDate(line: string): boolean {
  if (dateRangeRegex.test(line)) return true;
  for (const m of line.matchAll(numericRegex)) {
    const first = Number(m[1]);
    const second = Number(m[3]);
    if (first >= 1 && first <= 12 && second >= 1 && second <= 12 && first !== second) return true;
  }
  return false;
}

function timesIn(line: string): Candidate[] {
  const markedRanges: [number, number][] = [];
  const out: Candidate[] = [];
  for (const m of line.matchAll(markedClockRegex)) {
    const idx = m.index ?? 0;
    markedRanges.push([idx, idx + m[0].length]);
    const period = m[3].toLowerCase().replace(/\./g, '');
    const hour = (Number(m[1]) % 12) + (period === 'am' || period === 'pagi' ? 0 : 12);
    const minute = Number(m[2] ?? '0');
    out.push({
      value: `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`,
      line,
      matched: m[0],
    });
  }
  for (const m of line.matchAll(clock24Regex)) {
    const idx = m.index ?? 0;
    if (markedRanges.some(([s, e]) => idx >= s && idx < e)) continue;
    out.push({
      value: `${String(Number(m[1])).padStart(2, '0')}:${String(Number(m[2])).padStart(2, '0')}`,
      line,
      matched: m[0],
    });
  }
  return out;
}

function isScheduleLine(line: string): boolean {
  return scheduleLabelRegex.test(line) || hasAmbiguousDate(line) || datesIn(line).length > 0 || timesIn(line).length > 0;
}

function singleUnique(candidates: Candidate[]): Candidate | null {
  const seen = new Map<string, Candidate>();
  for (const c of candidates) {
    if (!seen.has(c.value)) seen.set(c.value, c);
  }
  return seen.size === 1 ? Array.from(seen.values())[0] : null;
}

export function suggestHandoff(text: string, preferredTitle = ''): HandoffSuggestion {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const contentLines = lines.filter((l) => !/^https?:\/\//i.test(l));

  const date = contentLines.some(hasAmbiguousDate)
    ? null
    : singleUnique(contentLines.flatMap(datesIn));
  const time = contentLines.some((l) => explicitTimeZoneRegex.test(l) || timeRangeRegex.test(l))
    ? null
    : singleUnique(contentLines.flatMap(timesIn));

  const locations: Candidate[] = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const m = locationLabelRegex.exec(line);
    if (m) {
      const value = line.slice(m[0].length).split(nextScheduleFieldRegex)[0].trim();
      const following = lines[i + 1];
      if (value) {
        locations.push({ value, line, matched: value });
      } else if (following && !isScheduleLine(following) && !locationLabelRegex.test(following)) {
        locations.push({ value: following, line: following, matched: following });
      }
    }
  }
  const addresses =
    locations.length > 0
      ? locations
      : lines
          .filter(
            (l) =>
              !/^https?:\/\//i.test(l) && (streetPrefixRegex.test(l) || numberedStreetRegex.test(l))
          )
          .map((l) => ({ value: l, line: l, matched: l }));

  const locSeen = new Map<string, Candidate>();
  for (const c of addresses) {
    const k = c.value.toLowerCase();
    if (!locSeen.has(k)) locSeen.set(k, c);
  }
  const location = locSeen.size === 1 ? Array.from(locSeen.values())[0] : null;

  const trimmedPreferred = preferredTitle.trim();
  const obviousTitle =
    trimmedPreferred && !['photo', 'recovered photo'].includes(trimmedPreferred.toLowerCase())
      ? trimmedPreferred
      : '';
  const title =
    obviousTitle ||
    lines.find(
      (l) =>
        /[a-zA-Z]/.test(l) &&
        l !== location?.line &&
        l !== date?.line &&
        l !== time?.line &&
        !isScheduleLine(l) &&
        !locationLabelRegex.test(l) &&
        !l.includes('://')
    ) ||
    '';

  const evidence: HandoffEvidence[] = [];
  if (date) evidence.push({ field: 'Date', line: date.line, matched: date.matched });
  if (time) evidence.push({ field: 'Start time', line: time.line, matched: time.matched });
  if (location) evidence.push({ field: 'Location', line: location.line, matched: location.matched });

  return {
    title: title.slice(0, 80),
    date: date?.value ?? null,
    time: time?.value ?? null,
    location: (location?.value ?? '').slice(0, 160),
    evidence,
  };
}

export function webAddress(text: string): string | null {
  const m = text.trim().match(/https?:\/\/[^\s]+/i);
  return m ? m[0] : null;
}

export function buildCalendarIcsUrl(title: string, date: string, time: string | null, location: string): string {
  const d = date.replace(/-/g, '');
  const dtStart = time ? `${d}T${time.replace(':', '')}00` : d;
  const endHour = time ? String((Number(time.slice(0, 2)) + 1) % 24).padStart(2, '0') + time.slice(3, 5) + '00' : '';
  const dtEnd = time ? `${d}T${endHour}` : d;
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: title || 'SHAMBO Event',
    dates: `${dtStart}/${dtEnd}`,
    location,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}
