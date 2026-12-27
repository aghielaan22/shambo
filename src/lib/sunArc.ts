export interface SolarCity {
  id: string;
  label: string;
  lat: number;
  lon: number;
  tzOffsetHours: number;
}

export const SOLAR_CITIES: SolarCity[] = [
  { id: 'kl', label: 'Kuala Lumpur', lat: 3.139, lon: 101.6869, tzOffsetHours: 8 },
  { id: 'tyo', label: 'Tokyo', lat: 35.6762, lon: 139.6503, tzOffsetHours: 9 },
  { id: 'ldn', label: 'London', lat: 51.5072, lon: -0.1276, tzOffsetHours: 0 },
  { id: 'nyc', label: 'New York', lat: 40.7128, lon: -74.006, tzOffsetHours: -5 },
];

export interface SunArcResult {
  sunriseMin: number;
  sunsetMin: number;
  sunriseLabel: string;
  sunsetLabel: string;
  progress: number; // 0..1 across daylight window
  isDaylight: boolean;
  daylightHoursLabel: string;
  arcLines: string[];
}

function fmtMinutes(minRaw: number): string {
  const m = ((Math.round(minRaw) % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}

/**
 * NOAA approximate sunrise/sunset calculation (offline, zero API keys).
 */
export function computeSunArc(city: SolarCity, date = new Date()): SunArcResult {
  const startOfYear = new Date(date.getFullYear(), 0, 0);
  const dayOfYear = Math.floor((date.getTime() - startOfYear.getTime()) / 86_400_000);
  const rad = Math.PI / 180;

  const gamma = (2 * Math.PI / 365) * (dayOfYear - 1);
  const eqTime =
    229.18 *
    (0.000075 +
      0.001868 * Math.cos(gamma) -
      0.032077 * Math.sin(gamma) -
      0.014615 * Math.cos(2 * gamma) -
      0.040849 * Math.sin(2 * gamma));

  const decl =
    0.006918 -
    0.399912 * Math.cos(gamma) +
    0.070257 * Math.sin(gamma) -
    0.006758 * Math.cos(2 * gamma) +
    0.000907 * Math.sin(2 * gamma) -
    0.002697 * Math.cos(3 * gamma) +
    0.00148 * Math.sin(3 * gamma);

  const latRad = city.lat * rad;
  const cosHa =
    Math.cos(90.833 * rad) / (Math.cos(latRad) * Math.cos(decl)) - Math.tan(latRad) * Math.tan(decl);
  const clampedHa = Math.max(-1, Math.min(1, cosHa));
  const haDeg = Math.acos(clampedHa) / rad;

  const solarNoonUtc = 720 - 4 * city.lon - eqTime;
  const sunriseMin = solarNoonUtc - haDeg * 4 + city.tzOffsetHours * 60;
  const sunsetMin = solarNoonUtc + haDeg * 4 + city.tzOffsetHours * 60;

  // Current local minutes in the selected city's timezone offset
  const utcMinutes = date.getUTCHours() * 60 + date.getUTCMinutes();
  const cityNowMin = ((utcMinutes + city.tzOffsetHours * 60) % 1440 + 1440) % 1440;

  const daylightLen = Math.max(1, sunsetMin - sunriseMin);
  const rawProgress = (cityNowMin - sunriseMin) / daylightLen;
  const isDaylight = rawProgress >= 0 && rawProgress <= 1;
  const progress = Math.max(0, Math.min(1, rawProgress));

  const hrs = Math.floor(daylightLen / 60);
  const mins = Math.round(daylightLen % 60);

  // Build crisp 4-row ASCII/Braille solar arc
  const width = 29;
  const height = 4;
  const grid = Array.from({ length: height }, () => Array.from({ length: width }, () => ' '));
  for (let x = 0; x < width; x += 1) {
    const t = x / (width - 1);
    const yFloat = Math.sin(t * Math.PI) * (height - 1);
    const row = height - 1 - Math.round(yFloat);
    grid[row][x] = t < progress && isDaylight ? '⣿' : '·';
  }
  const sunX = Math.round(progress * (width - 1));
  const sunRow = height - 1 - Math.round(Math.sin(progress * Math.PI) * (height - 1));
  grid[sunRow][sunX] = isDaylight ? '◉' : '○';

  const horizon = '─'.repeat(width);
  const arcLines = [...grid.map((r) => r.join('')), horizon];

  return {
    sunriseMin,
    sunsetMin,
    sunriseLabel: fmtMinutes(sunriseMin),
    sunsetLabel: fmtMinutes(sunsetMin),
    progress,
    isDaylight,
    daylightHoursLabel: `${hrs}h ${mins}m daylight`,
    arcLines,
  };
}

export function wmoWeatherLabel(code: number): string {
  if (code === 0) return 'Clear';
  if (code <= 3) return 'Partly cloudy';
  if (code <= 48) return 'Mist / fog';
  if (code <= 57) return 'Drizzle';
  if (code <= 67) return 'Rain';
  if (code <= 77) return 'Snow';
  if (code <= 82) return 'Showers';
  if (code >= 95) return 'Thunderstorm';
  return 'Fair';
}
