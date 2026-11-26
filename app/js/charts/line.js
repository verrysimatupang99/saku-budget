import { axisMoney, areaPath, chartColors, niceTicks, pointPath, scaleLinear } from './axes.js';
import { escapeHtml } from '../dom.js';
import { formatRpCompact, monthLabel } from '../format.js';

export function renderIncomeTrendChart(series, options = {}) {
  const width = options.width || 560;
  const height = options.height || 218;
  const pad = { top: 14, right: 14, bottom: 27, left: 45 };
  const innerW = width - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;
  const maxValue = Math.max(...series.flatMap((row) => [row.income, row.outflow]), 1);
  const { ticks, top } = niceTicks(maxValue, 4);
  const x = (index) => pad.left + (index / Math.max(1, series.length - 1)) * innerW;
  const y = scaleLinear(0, top, pad.top + innerH, pad.top);
  const incomePoints = series.map((row, index) => [x(index), y(row.income)]);
  const outflowPoints = series.map((row, index) => [x(index), y(row.outflow)]);
  const grid = ticks.map((tick) => `
    <line class="chart-grid" x1="${pad.left}" x2="${width - pad.right}" y1="${y(tick)}" y2="${y(tick)}"/>
    <text class="chart-axis" x="${pad.left - 7}" y="${y(tick) + 3}" text-anchor="end">${axisMoney(tick)}</text>`).join('');
  const labels = series.map((row, index) => `
    <text class="chart-axis" x="${x(index)}" y="${height - 8}" text-anchor="middle">${escapeHtml(monthLabel(row.month, 'short').replace(' 2026', ''))}</text>`).join('');
  const incomeDots = series.map((row, index) => `
    <circle class="chart-point" cx="${x(index)}" cy="${y(row.income)}" r="4" stroke="${chartColors.accent}" tabindex="0">
      <title>${escapeHtml(monthLabel(row.month))}: pemasukan ${escapeHtml(formatRpCompact(row.income))}</title>
    </circle>`).join('');
  const outflowDots = series.map((row, index) => `
    <circle class="chart-point" cx="${x(index)}" cy="${y(row.outflow)}" r="3.5" stroke="${chartColors.danger}" tabindex="0">
      <title>${escapeHtml(monthLabel(row.month))}: keluar ${escapeHtml(formatRpCompact(row.outflow))}${row.closed ? '' : ' sementara'}</title>
    </circle>`).join('');
  return `
    <svg viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="trend-title trend-desc">
      <title id="trend-title">Pemasukan dan uang keluar enam bulan</title>
      <desc id="trend-desc">Garis hijau adalah pemasukan; garis merah bata adalah pengeluaran dan transfer tabungan.</desc>
      ${grid}
      <path class="chart-area-income" d="${areaPath(incomePoints, pad.top + innerH)}"/>
      <path class="chart-line-income" d="${pointPath(incomePoints)}"/>
      <path class="chart-line-expense" d="${pointPath(outflowPoints)}"/>
      ${incomeDots}${outflowDots}${labels}
    </svg>
    <div class="chart-key" aria-hidden="true">
      <span style="color:${chartColors.accent}"><i class="key-swatch"></i>Pemasukan</span>
      <span style="color:${chartColors.danger}"><i class="key-swatch"></i>Uang keluar</span>
    </div>`;
}
