import { axisMoney, chartColors, niceTicks, scaleLinear } from './axes.js';
import { escapeHtml } from '../dom.js';
import { formatRpCompact } from '../format.js';

export function renderCashflowWaterfall(rows, options = {}) {
  const width = options.width || 560;
  const height = options.height || 220;
  const pad = { top: 16, right: 12, bottom: 42, left: 45 };
  const innerW = width - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;
  let cursor = 0;
  const steps = rows.map((row) => {
    if (row.kind === 'start') {
      cursor = row.value;
      return { ...row, start: 0, end: row.value };
    }
    if (row.kind === 'end') return { ...row, start: 0, end: row.value };
    const start = cursor;
    cursor += row.value;
    return { ...row, start, end: cursor };
  });
  const maxValue = Math.max(...steps.flatMap((row) => [row.start, row.end]), 1);
  const { ticks, top } = niceTicks(maxValue, 4);
  const y = scaleLinear(0, top, pad.top + innerH, pad.top);
  const slot = innerW / steps.length;
  const barW = Math.min(72, slot * 0.58);
  const grid = ticks.map((tick) => `
    <line class="chart-grid" x1="${pad.left}" x2="${width - pad.right}" y1="${y(tick)}" y2="${y(tick)}"/>
    <text class="chart-axis" x="${pad.left - 7}" y="${y(tick) + 3}" text-anchor="end">${axisMoney(tick)}</text>`).join('');
  const bars = steps.map((row, index) => {
    const x = pad.left + slot * index + (slot - barW) / 2;
    const upper = Math.max(row.start, row.end);
    const lower = Math.min(row.start, row.end);
    const barY = y(upper);
    const barH = Math.max(2, y(lower) - y(upper));
    const cls = row.kind === 'out' ? 'neg' : row.kind === 'end' ? 'net' : 'pos';
    const value = row.kind === 'out' ? row.value : row.end;
    const connector = index < steps.length - 1
      ? `<line class="waterfall-connector" x1="${x + barW}" x2="${x + slot}" y1="${y(row.end)}" y2="${y(row.end)}"/>`
      : '';
    return `
      <rect class="waterfall-bar ${cls}" x="${x}" y="${barY}" width="${barW}" height="${barH}" rx="4" tabindex="0">
        <title>${escapeHtml(row.label)}: ${escapeHtml(formatRpCompact(Math.abs(value)))}</title>
      </rect>${connector}
      <text class="waterfall-value" x="${x + barW / 2}" y="${Math.max(12, barY - 6)}" text-anchor="middle">${escapeHtml(formatRpCompact(Math.abs(value)))}</text>
      <text class="waterfall-label" x="${x + barW / 2}" y="${height - 24}" text-anchor="middle">${escapeHtml(row.label)}</text>`;
  }).join('');
  return `
    <svg viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="waterfall-title waterfall-desc">
      <title id="waterfall-title">Air terjun arus kas November</title>
      <desc id="waterfall-desc">Dari gaji masuk, kebutuhan, keinginan, tabungan, sampai sisa kas bulan ini.</desc>
      ${grid}${bars}
      <text class="waterfall-label" x="${pad.left}" y="${height - 6}">Tanda merah bata adalah uang yang diberi pekerjaan; batang gelap adalah kas belum terpakai.</text>
    </svg>`;
}
