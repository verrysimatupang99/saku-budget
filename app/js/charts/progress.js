import { clamp, escapeHtml, cssClassForPercent } from '../dom.js';
import { formatPercent, formatRpCompact } from '../format.js';

export function renderBudgetProgressRow(row, options = {}) {
  const pct = Number.isFinite(row.percent) ? row.percent : 1.4;
  const width = clamp(pct * 100, 0, 100);
  const pace = options.pace ? `<span class="pace-marker" style="left:${clamp(options.pace * 100, 0, 100)}%"></span>` : '';
  return `
    <div class="progress-row">
      <div class="name" title="${escapeHtml(row.label)}">${escapeHtml(row.label)}</div>
      <div class="progress-track" role="img" aria-label="${escapeHtml(row.label)} terpakai ${escapeHtml(formatPercent(pct, 0))}">
        <div class="progress-fill ${cssClassForPercent(pct)}" style="--pct:${width}%"></div>${pace}
      </div>
      <div class="figures num">${escapeHtml(formatRpCompact(row.spent))} / ${escapeHtml(formatRpCompact(row.assigned))}</div>
    </div>`;
}

export function renderProgressRing(percent, options = {}) {
  const size = options.size || 100;
  const stroke = options.stroke || 9;
  const center = size / 2;
  const radius = center - stroke;
  const circumference = 2 * Math.PI * radius;
  const clamped = clamp(percent, 0, 1);
  const dash = circumference * clamped;
  const color = options.color || '#176f4b';
  const label = options.label ?? formatPercent(percent, 0);
  return `
    <svg viewBox="0 0 ${size} ${size}" role="img" aria-label="${escapeHtml(options.aria || `progres ${formatPercent(percent, 0)}`)}">
      <circle cx="${center}" cy="${center}" r="${radius}" fill="none" stroke="#e5dcc9" stroke-width="${stroke}"/>
      <circle cx="${center}" cy="${center}" r="${radius}" fill="none" stroke="${color}" stroke-width="${stroke}" stroke-linecap="round"
        stroke-dasharray="${dash.toFixed(2)} ${(circumference - dash).toFixed(2)}" transform="rotate(-90 ${center} ${center})"/>
      <text x="${center}" y="${center + 4}" text-anchor="middle" fill="#1d2722" font-size="${size * 0.19}" font-weight="800">${escapeHtml(label)}</text>
    </svg>`;
}

export function renderEnvelopeCard(row) {
  const pct = Number.isFinite(row.percent) ? row.percent : 1.4;
  return `
    <article class="envelope-card">
      <div class="env-top"><span>${escapeHtml(row.label)}</span><span class="num">${escapeHtml(formatPercent(pct, 0))}</span></div>
      <div class="env-left num">${escapeHtml(formatRpCompact(row.left))} tersisa</div>
      <div class="progress-track"><div class="progress-fill ${cssClassForPercent(pct)}" style="--pct:${clamp(pct * 100, 0, 100)}%"></div></div>
      <div class="env-meta num"><span>isi ${escapeHtml(formatRpCompact(row.assigned))}</span><span>pakai ${escapeHtml(formatRpCompact(row.spent))}</span></div>
    </article>`;
}
