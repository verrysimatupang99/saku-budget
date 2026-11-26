export function formatRp(value, options = {}) {
  const amount = Number.isFinite(Number(value)) ? Math.round(Number(value)) : 0;
  const sign = amount < 0 ? '−' : options.sign ? '+' : '';
  return `${sign}Rp ${Math.abs(amount).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.')}`;
}

export function formatSignedRp(value) {
  const amount = Number(value) || 0;
  if (amount < 0) return `−${formatRp(Math.abs(amount))}`;
  return `+${formatRp(amount)}`;
}

export function formatRpCompact(value) {
  const amount = Number(value) || 0;
  const abs = Math.abs(amount);
  const sign = amount < 0 ? '−' : '';
  if (abs >= 1_000_000_000) return `${sign}Rp ${trimDecimal(abs / 1_000_000_000, 2)} M`;
  if (abs >= 1_000_000) return `${sign}Rp ${trimDecimal(abs / 1_000_000, 2)} jt`;
  if (abs >= 1_000) return `${sign}Rp ${trimDecimal(abs / 1_000, 0)} rb`;
  return `${sign}Rp ${abs}`;
}

export function trimDecimal(value, digits) {
  return value.toFixed(digits).replace(/\.0+$/, '').replace(/(\.\d*?)0+$/, '$1').replace('.', ',');
}

export function formatPercent(value, digits = 0) {
  return `${(Number(value) * 100).toFixed(digits).replace('.', ',')}%`;
}

export function parseIsoDate(iso) {
  const [year, month, day] = iso.split('-').map(Number);
  return new Date(year, month - 1, day, 12, 0, 0, 0);
}

export function toIsoDate(date) {
  const y = date.getFullYear();
  const m = `${date.getMonth() + 1}`.padStart(2, '0');
  const d = `${date.getDate()}`.padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function monthKeyOf(iso) {
  return iso.slice(0, 7);
}

export function monthLabel(monthKey, style = 'long') {
  const [year, month] = monthKey.split('-').map(Number);
  const names = style === 'short'
    ? ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']
    : ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  return `${names[month - 1]} ${year}`;
}

export function formatDateID(iso, withYear = true) {
  const date = parseIsoDate(iso);
  const dayNames = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const year = withYear ? ` ${date.getFullYear()}` : '';
  return `${dayNames[date.getDay()]}, ${date.getDate()} ${monthNames[date.getMonth()]}${year}`;
}

export function daysBetween(startIso, endIso) {
  const start = parseIsoDate(startIso).getTime();
  const end = parseIsoDate(endIso).getTime();
  return Math.round((end - start) / 86_400_000);
}

export function addMonthsToMonthKey(monthKey, count) {
  const [year, month] = monthKey.split('-').map(Number);
  const date = new Date(year, month - 1 + count, 1, 12);
  return `${date.getFullYear()}-${`${date.getMonth() + 1}`.padStart(2, '0')}`;
}

export function monthKeyFromDate(date) {
  return `${date.getFullYear()}-${`${date.getMonth() + 1}`.padStart(2, '0')}`;
}

export function daysInMonth(monthKey) {
  const [year, month] = monthKey.split('-').map(Number);
  return new Date(year, month, 0).getDate();
}
