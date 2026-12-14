export const TIME_SLOTS = [
  'Morning (fasting)',
  'After breakfast',
  'After lunch',
  'After dinner',
];

export function todayStr() {
  return new Date().toISOString().slice(0, 10);
}

export function isValidDateString(value) {
  if (typeof value !== 'string') return false;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!m) return false;
  const [, y, mo, d] = m.map(Number);
  const date = new Date(Date.UTC(y, mo - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === mo - 1 && date.getUTCDate() === d;
}

export function monthStartStr(dateStr) {
  return `${dateStr.slice(0, 7)}-01`;
}

export function previousMonthRange(dateStr) {
  const [y, mo] = dateStr.split('-').map(Number);
  let py = y;
  let pm = mo - 1;
  if (pm === 0) { pm = 12; py -= 1; }
  const start = `${py}-${String(pm).padStart(2, '0')}-01`;
  const lastDay = new Date(Date.UTC(py, pm, 0)).getUTCDate();
  const end = `${py}-${String(pm).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
  return { start, end };
}

export function round1(value) {
  if (value === null || value === undefined) return null;
  return Math.round(Number(value) * 10) / 10;
}
