import { axisMoney, chartColors, niceTicks, scaleLinear } from './axes.js';
import { escapeHtml } from '../dom.js';
import { formatRpCompact, monthLabel } from '../format.js';

export function renderGroupedMonthBars(rows, options = {}) {
  const width = options.width || 520;
  const height = options.height || 205;
  const pad = { top: 14, right: 12, bottom: 28, left: 45 };
  const innerW = width - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;
  const maxValue = Math.max(...rows.flatMap((row) => [row.income, row.spending]), 1);
  const { ticks, top } = niceTicks(maxValue, 4);
  const y = scaleLinear(0, top, pad.top + innerH, pad.top);
  const groupW = innerW / rows.length;
  const barW = Math.min(28, groupW * 0.27);
  const grid = ticks.map((tick) => `
    <line class="chart-grid" x1="${pad.left}" x2="${width - pad.right}" y1="${y(tick)}" y2="${y(tick)}"/>
    <text class="chart-axis" x="${pad.left - 7}" y="${y(tick) + 3}" text-anchor="end">${axisMoney(tick)}</text>`).join('');
  const bars = rows.map((row, index) => {
    const cx = pad.left + groupW * index + groupW / 2;
    const incomeH = pad.top + innerH - y(row.income);
    const spendH = pad.top + innerH - y(row.spending);
    return `
      <rect x="${cx - barW - 2}" y="${y(row.income)}" width="${barW}" height="${incomeH}" rx="3" fill="${chartColors.accentLight}" tabindex="0">
        <title>${escapeHtml(monthLabel(row.month))}: pemasukan ${escapeHtml(formatRpCompact(row.income))}</title>
      </rect>
      <rect x="${cx + 2}" y="${y(row.spending)}" width="${barW}" height="${spendH}" rx="3" fill="${chartColors.accentDark}" tabindex="0">
        <title>${escapeHtml(monthLabel(row.month))}: pengeluaran ${escapeHtml(formatRpCompact(row.spending))}</title>
      </rect>
      <text class="chart-axis" x="${cx}" y="${height - 8}" text-anchor="middle">${escapeHtml(monthLabel(row.month, 'short').replace(' 2026', ''))}</text>`;
  }).join('');
  return `
    <svg viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="bars-title bars-desc">
      <title id="bars-title">Perbandingan bulan ke bulan</title>
      <desc id="bars-desc">Batang hijau muda pemasukan, batang hijau tua pengeluaran.</desc>
      ${grid}${bars}
    </svg>
    <div class="chart-key" aria-hidden="true">
      <span style="color:${chartColors.accentLight}"><i class="key-swatch box"></i>Pemasukan</span>
      <span style="color:${chartColors.accentDark}"><i class="key-swatch box"></i>Pengeluaran</span>
    </div>`;
}
