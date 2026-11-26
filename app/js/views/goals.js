import { householdProfile } from '../data/household.js';
import { goalMethodNotes } from '../data/goals.js';
import { novemberBudget } from '../data/budget.js';
import { selectGoalRows, store } from '../state.js';
import { renderProgressRing } from '../charts/progress.js';
import { escapeHtml, numberFromInput, renderHtml, showToast, sumBy } from '../dom.js';
import { formatPercent, formatRp, formatRpCompact, monthLabel } from '../format.js';

export function projectionText(goal) {
  if (!Number.isFinite(goal.monthsNeeded)) return 'isi kontribusi untuk menghitung';
  if (goal.monthsNeeded === 0) return 'sudah tercapai';
  return `${goal.monthsNeeded} bulan lagi · ${monthLabel(goal.projectedMonth, 'short')}`;
}

export function renderGoalCard(goal) {
  const ringColor = goal.key === 'emergencyFund' ? '#0e5137' : goal.key === 'schoolFund' ? '#438761' : goal.key === 'mudikFund' ? '#78a989' : '#8f8064';
  return `<article class="panel panel-pad goal-card" data-goal-card="${escapeHtml(goal.key)}">
    <div>${renderProgressRing(goal.percent, { size: 112, stroke: 11, color: ringColor, aria: `${goal.name} ${formatPercent(goal.percent, 0)}` })}</div>
    <div>
      <div class="eyebrow">prioritas ${goal.priority}</div>
      <h2 class="serif" style="font-size:1.24rem">${escapeHtml(goal.name)}</h2>
      <p class="small muted">${escapeHtml(goal.why)}</p>
      <div class="goal-stats">
        <div class="goal-stat"><div class="k">Saldo / target</div><div class="v num">${escapeHtml(formatRpCompact(goal.balance))} / ${escapeHtml(formatRpCompact(goal.target))}</div></div>
        <div class="goal-stat"><div class="k">Proyeksi selesai</div><div class="v" data-projection-for="${escapeHtml(goal.key)}">${escapeHtml(projectionText(goal))}</div></div>
        <div class="goal-stat"><div class="k">Butuh tiap bulan</div><div class="v num" data-required-for="${escapeHtml(goal.key)}">${escapeHtml(formatRpCompact(goal.requiredMonthly))} agar ${escapeHtml(monthLabel(goal.dueMonth, 'short'))}</div></div>
      </div>
      <div class="field" style="margin-top:9px; max-width:220px">
        <label for="contribution-${escapeHtml(goal.key)}">Kontribusi bulanan</label>
        <input class="contribution-input" id="contribution-${escapeHtml(goal.key)}" data-contribution-input="${escapeHtml(goal.key)}" value="${goal.contribution}" inputmode="numeric">
      </div>
    </div>
  </article>`;
}

export function renderContributionSummary(rows) {
  const total = sumBy(rows, (row) => row.contribution);
  const planned = novemberBudget.emergencyFund + novemberBudget.mudikFund + novemberBudget.schoolFund + novemberBudget.motorFund;
  const difference = planned - total;
  return { total, planned, difference };
}

export function updateGoalComputation(root) {
  const rows = selectGoalRows(store.getState());
  for (const goal of rows) {
    const projection = root.querySelector(`[data-projection-for="${goal.key}"]`);
    const required = root.querySelector(`[data-required-for="${goal.key}"]`);
    if (projection) projection.textContent = projectionText(goal);
    if (required) required.textContent = `${formatRpCompact(goal.requiredMonthly)} agar ${monthLabel(goal.dueMonth, 'short')}`;
  }
  const summary = renderContributionSummary(rows);
  const total = root.querySelector('[data-contribution-total]');
  const difference = root.querySelector('[data-contribution-difference]');
  if (total) total.textContent = formatRp(summary.total);
  if (difference) {
    difference.textContent = summary.difference === 0 ? 'sesuai amplop tabungan' : `${formatRp(Math.abs(summary.difference))} ${summary.difference > 0 ? 'di bawah' : 'di atas'} amplop`;
  }
}

export function renderGoalsPage(root) {
  const rows = selectGoalRows(store.getState());
  const summary = renderContributionSummary(rows);
  const emergency = rows.find((goal) => goal.key === 'emergencyFund');
  const essentialMonthly = 10_030_000;
  const monthsCovered = emergency.balance / essentialMonthly;
  renderHtml(root, `
    <section class="page-head" aria-labelledby="goals-title">
      <div class="page-title">
        <div class="eyebrow">Tujuan tabungan</div>
        <h1 id="goals-title">Empat kantong masa depan</h1>
        <p>Ubah kontribusi bulanan dan tanggal selesai langsung dihitung ulang dari sisa target. Target tanggal tetap jujur menunjukkan bila rencana belum cukup cepat.</p>
      </div>
      <aside class="page-kpi"><div class="label">Dana darurat setara</div><div class="value num">${monthsCovered.toFixed(1).replace('.', ',')} bulan</div><div class="hint">biaya pokok ${escapeHtml(formatRpCompact(essentialMonthly))}/bulan</div></aside>
    </section>

    <section class="metric-strip" aria-label="Ringkasan tujuan">
      <article class="metric-card"><div class="label">Total saldo tujuan</div><div class="value num">${escapeHtml(formatRp(sumBy(rows, (row) => row.balance)))}</div><div class="sub">di empat kantong terpisah</div></article>
      <article class="metric-card"><div class="label">Total target</div><div class="value num">${escapeHtml(formatRpCompact(sumBy(rows, (row) => row.target)))}</div><div class="sub">termasuk enam bulan dana darurat</div></article>
      <article class="metric-card"><div class="label">Rencana kontribusi</div><div class="value num" data-contribution-total>${escapeHtml(formatRp(summary.total))}</div><div class="sub" data-contribution-difference>${summary.difference === 0 ? 'sesuai amplop tabungan' : `${escapeHtml(formatRp(Math.abs(summary.difference)))} selisih`}</div></article>
      <article class="metric-card warn"><div class="label">Paling mendesak</div><div class="value">Biaya semester</div><div class="sub">jatuh tempo Januari 2027</div></article>
    </section>

    <div class="button-row" style="margin-bottom:12px">
      <button class="button secondary" type="button" data-reset-contributions>Kembali ke rencana Rp 2 jt/bulan</button>
      <span class="small muted">${escapeHtml(goalMethodNotes[0])}</span>
    </div>

    <div class="grid-12 goals-grid">${rows.map((goal) => `<div class="span-6">${renderGoalCard(goal)}</div>`).join('')}</div>`);
  bindGoalControls(root);
}

export function bindGoalControls(root) {
  root.querySelectorAll('[data-contribution-input]').forEach((input) => {
    input.addEventListener('input', () => {
      store.setContribution(input.dataset.contributionInput, numberFromInput(input.value));
      updateGoalComputation(root);
    });
  });
  root.querySelector('[data-reset-contributions]')?.addEventListener('click', () => {
    store.resetContributions();
    renderGoalsPage(root);
    showToast('Rencana kontribusi kembali ke Rp 2.000.000 per bulan.');
  });
}

export function renderView(root) {
  renderGoalsPage(root);
}
