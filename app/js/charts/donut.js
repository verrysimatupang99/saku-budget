import { donutPalette } from './axes.js';
import { escapeHtml, sumBy } from '../dom.js';
import { formatPercent, formatRpCompact } from '../format.js';

export function renderCategoryDonut(rows, options = {}) {
  const size = options.size || 230;
  const center = size / 2;
  const radius = size * 0.34;
  const stroke = size * 0.13;
  const circumference = 2 * Math.PI * radius;
  const total = sumBy(rows, (row) => row.amount);
  let offset = 0;
  const segments = rows.map((row, index) => {
    const share = total ? row.amount / total : 0;
    const length = share * circumference;
    const segment = `
      <circle cx="${center}" cy="${center}" r="${radius}" fill="none" stroke="${donutPalette[index % donutPalette.length]}"
        stroke-width="${stroke}" stroke-dasharray="${length.toFixed(2)} ${(circumference - length).toFixed(2)}"
        stroke-dashoffset="${(-offset).toFixed(2)}" transform="rotate(-90 ${center} ${center})" tabindex="0">
        <title>${escapeHtml(row.label)}: ${escapeHtml(formatRpCompact(row.amount))}, ${escapeHtml(formatPercent(share, 1))}</title>
      </circle>`;
    offset += length;
    return segment;
  }).join('');
  const svg = `
    <svg viewBox="0 0 ${size} ${size}" role="img" aria-labelledby="donut-title donut-desc">
      <title id="donut-title">Donat pengeluaran per kategori</title>
      <desc id="donut-desc">Total pengeluaran ${escapeHtml(formatRpCompact(total))}; setiap busur dapat difokuskan untuk membaca nilainya.</desc>
      <circle cx="${center}" cy="${center}" r="${radius}" fill="none" stroke="#e5dcc9" stroke-width="${stroke}"/>
      ${segments}
      <text x="${center}" y="${center - 5}" text-anchor="middle" fill="#68756d" font-size="11">pengeluaran</text>
      <text x="${center}" y="${center + 15}" text-anchor="middle" fill="#1d2722" font-size="18" font-weight="800">${escapeHtml(formatRpCompact(total))}</text>
    </svg>`;
  const legend = rows.map((row, index) => {
    const share = total ? row.amount / total : 0;
    return `<div class="legend-row">
      <span class="legend-dot" style="--c:${donutPalette[index % donutPalette.length]}"></span>
      <span>${escapeHtml(row.label)}</span>
      <span class="amount num">${escapeHtml(formatRpCompact(row.amount))}</span>
      <span class="share num">${escapeHtml(formatPercent(share, 1))}</span>
    </div>`;
  }).join('');
  return { svg, legend, total };
}
