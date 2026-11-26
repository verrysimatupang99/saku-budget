import { householdProfile } from '../data/household.js';
import { store, selectBudgetRows, selectGoalRows, selectMonthTotals, selectSafeToSpend, selectTrendSeries, selectUpcomingBills, selectWaterfall } from '../state.js';
import { renderIncomeTrendChart } from '../charts/line.js';
import { renderCashflowWaterfall } from '../charts/waterfall.js';
import { renderBudgetProgressRow, renderProgressRing } from '../charts/progress.js';
import { escapeHtml, renderHtml } from '../dom.js';
import { formatDateID, formatPercent, formatRp, formatRpCompact, monthLabel, parseIsoDate } from '../format.js';

export function renderMetricCard(label, value, sub, tone = '') {
  return `<article class="metric-card ${tone}"><div class="label">${escapeHtml(label)}</div><div class="value num">${escapeHtml(value)}</div><div class="sub">${escapeHtml(sub)}</div></article>`;
}

export function renderMiniBill(bill) {
  const date = parseIsoDate(bill.dueDate);
  const countdown = bill.paid ? 'lunas dicatat' : bill.daysLeft === 0 ? 'hari ini' : `${bill.daysLeft} hari lagi`;
  return `<div class="bill-item">
    <div class="bill-date"><span>${date.getDate()}<small>DES</small></span></div>
    <div><div class="bill-name">${escapeHtml(bill.name)}</div><div class="bill-meta">${escapeHtml(bill.payee)} · ${bill.autopay ? 'autodebit' : 'manual'}</div></div>
    <div><div class="bill-amount num">${escapeHtml(formatRpCompact(bill.amount))}</div><div class="bill-count ${bill.daysLeft < 0 ? 'late' : ''}">${escapeHtml(countdown)}</div></div>
  </div>`;
}

const shortGoalNames = {
  emergencyFund: 'Darurat',
  schoolFund: 'Semester',
  mudikFund: 'Mudik',
  motorFund: 'Motor',
};

export function renderMiniGoal(goal) {
  const shortName = shortGoalNames[goal.key] ?? goal.name;
  return `<div class="goal-mini">
    ${renderProgressRing(goal.percent, { size: 66, stroke: 7, aria: `${goal.name} ${formatPercent(goal.percent, 0)}` })}
    <div class="goal-name" title="${escapeHtml(goal.name)}">${escapeHtml(shortName)}</div>
    <div class="goal-value num">${escapeHtml(formatRpCompact(goal.balance))}</div>
  </div>`;
}

export function renderRecentTransaction(row) {
  const signed = row.type === 'income' ? row.amount : -row.amount;
  return `<div class="txn-row">
    <div><div class="txn-title">${escapeHtml(row.description)}</div><div class="txn-meta">${escapeHtml(formatDateID(row.date, false))} · ${escapeHtml(row.payee)}</div></div>
    <div class="txn-amount num ${row.type === 'income' ? 'income' : ''}">${row.type === 'income' ? '+' : '−'}${escapeHtml(formatRpCompact(Math.abs(signed)))}</div>
  </div>`;
}

export function renderDashboardPage(root) {
  const state = store.getState();
  const totals = selectMonthTotals(state);
  const rows = selectBudgetRows(state);
  const safe = selectSafeToSpend(state);
  const importantRows = rows.filter((row) => row.group === 'needs' || row.key === 'arisan').filter((row) => row.key !== 'health').slice(0, 6);
  const trend = selectTrendSeries(state);
  const waterfall = selectWaterfall(state);
  const bills = selectUpcomingBills(state).slice(0, 4);
  const goals = selectGoalRows(state);
  const recent = totals.rows.slice(0, 3);
  const monthProgress = parseIsoDate(householdProfile.asOf).getDate() / 30;

  renderHtml(root, `
    <section class="page-head dashboard-head" aria-labelledby="dashboard-title">
      <div class="page-title">
        <div class="eyebrow">${escapeHtml(householdProfile.familyName)} · ${escapeHtml(householdProfile.city)}</div>
        <h1 id="dashboard-title">Meja uang ${escapeHtml(monthLabel(householdProfile.month))}</h1>
        <p>Ringkasan hidup dari buku contoh: anggaran, transaksi, tagihan, dan tujuan saling terhubung pada angka yang sama.</p>
      </div>
      <aside class="page-kpi" aria-label="Aman dibelanjakan hari ini">
        <div class="label">Aman dibelanjakan hari ini</div>
        <div class="value num">${escapeHtml(formatRp(safe.amount))}</div>
        <div class="hint">${escapeHtml(safe.formula)} · per ${escapeHtml(formatDateID(householdProfile.asOf))}</div>
      </aside>
    </section>

    <section class="metric-strip compact-metrics" aria-label="Ringkasan bulan ini">
      ${renderMetricCard('Pemasukan bersih', formatRp(totals.income), 'dua penghasilan, gajian 25 Nov')}
      ${renderMetricCard('Uang keluar', formatRp(totals.outflow), `${totals.count} catatan, termasuk transfer tabungan`, totals.net < 0 ? 'danger' : '')}
      ${renderMetricCard('Sisa kas bulan ini', formatRp(totals.net), `${formatPercent(totals.net / totals.income, 1)} dari pemasukan`, totals.net < 0 ? 'danger' : '')}
      ${renderMetricCard('Dana darurat', `${formatPercent(goals[0].percent, 0)}`, `${escapeHtml(formatRpCompact(goals[0].balance))} dari ${escapeHtml(formatRpCompact(goals[0].target))}`, goals[0].percent < 0.5 ? 'warn' : '')}
    </section>

    <div class="grid-12 dashboard-grid">
      <section class="panel span-5 row-span-2" aria-labelledby="budget-pulse-title">
        <header class="panel-head"><div><h2 id="budget-pulse-title">Denyut anggaran</h2><p>realisasi vs amplop · tanda hitam = titik ideal 26/30 hari</p></div><a class="button quiet small" href="#/budget">Ubah</a></header>
        <div class="panel-body progress-list">
          ${importantRows.map((row) => renderBudgetProgressRow(row, { pace: monthProgress })).join('')}
        </div>
        <header class="panel-head panel-inner-head"><div><h2>Transaksi terbaru</h2><p>tiga catatan terakhir di buku</p></div><a class="button quiet small" href="#/transactions">Buku</a></header>
        <div class="panel-body txn-list compact-list">${recent.map(renderRecentTransaction).join('')}</div>
      </section>

      <section class="panel span-4" aria-labelledby="trend-panel-title">
        <header class="panel-head"><div><h2 id="trend-panel-title">Pemasukan vs uang keluar</h2><p>enam bulan · Nov masih berjalan</p></div></header>
        <div class="panel-body chart-wrap compact-chart">${renderIncomeTrendChart(trend, { width: 520, height: 166 })}</div>
      </section>

      <section class="panel span-3 row-span-2" aria-labelledby="bills-panel-title">
        <header class="panel-head"><div><h2 id="bills-panel-title">Tagihan berikutnya</h2><p>14 hari ke depan</p></div><a class="button quiet small" href="#/bills">Tagihan</a></header>
        <div class="panel-body bill-list compact-list">${bills.map(renderMiniBill).join('')}</div>
        <header class="panel-head panel-inner-head"><div><h2>Cincin tujuan</h2><p>saldo ÷ target</p></div><a class="button quiet small" href="#/goals">Tujuan</a></header>
        <div class="panel-body goal-mini-grid four-row">${goals.map(renderMiniGoal).join('')}</div>
      </section>

      <section class="panel span-4" aria-labelledby="waterfall-panel-title">
        <header class="panel-head"><div><h2 id="waterfall-panel-title">Ke mana gaji pergi</h2><p>air terjun arus kas November</p></div></header>
        <div class="panel-body chart-wrap compact-chart">${renderCashflowWaterfall(waterfall, { width: 520, height: 176 })}</div>
      </section>
    </div>`);
}

export function renderView(root) {
  renderDashboardPage(root);
}
