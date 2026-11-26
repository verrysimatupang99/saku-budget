import { householdProfile, categoryGroups } from '../data/household.js';
import { budgetMethodNotes } from '../data/budget.js';
import { store, selectBudgetSummary, selectEnvelopeRows } from '../state.js';
import { renderEnvelopeCard } from '../charts/progress.js';
import { clamp, escapeHtml, numberFromInput, renderHtml, showToast, cssClassForPercent } from '../dom.js';
import { formatPercent, formatRp, formatRpCompact, monthLabel } from '../format.js';

export function renderRatioGauge(ratios, allocated) {
  const values = [ratios.needs, ratios.wants, ratios.savings];
  const colors = ['#176f4b', '#78a989', '#b7a77e'];
  const radius = 55;
  const length = Math.PI * radius;
  let consumed = 0;
  const arcs = values.map((ratio, index) => {
    const part = clamp(ratio, 0, 1) * length;
    const dash = `${part.toFixed(2)} ${(length - part).toFixed(2)}`;
    const offset = -consumed;
    consumed += part;
    return `<path d="M 20 90 A 55 55 0 0 1 130 90" fill="none" stroke="${colors[index]}" stroke-width="14" stroke-dasharray="${dash}" stroke-dashoffset="${offset.toFixed(2)}"/>`;
  }).join('');
  return `<svg viewBox="0 0 150 98" role="img" aria-label="pengukur alokasi ${escapeHtml(formatPercent(allocated, 0))}">
    <path d="M 20 90 A 55 55 0 0 1 130 90" fill="none" stroke="#e5dcc9" stroke-width="14"/>
    ${arcs}
    <text x="75" y="68" text-anchor="middle" fill="#1d2722" font-size="19" font-weight="800">${escapeHtml(formatPercent(allocated, 0))}</text>
    <text x="75" y="82" text-anchor="middle" fill="#68756d" font-size="8.5">gaji teralokasi</text>
  </svg>`;
}

export function renderRatioRows(summary) {
  const rows = [
    ['Kebutuhan', summary.ratios.needs, categoryGroups.needs.target, '#176f4b'],
    ['Keinginan', summary.ratios.wants, categoryGroups.wants.target, '#78a989'],
    ['Tabungan + cadangan', summary.ratios.savings, categoryGroups.savings.target, '#b7a77e'],
  ];
  return rows.map(([label, actual, target, color]) => `
    <div class="ratio-row"><strong>${escapeHtml(label)}</strong>
      <div class="progress-track"><div class="progress-fill" style="--pct:${clamp(actual * 100, 0, 100)}%; background:${color}"></div></div>
      <span class="ratio-target num">${escapeHtml(formatPercent(actual, 1))} / ${escapeHtml(formatPercent(target, 0))}</span>
    </div>`).join('');
}

export function renderBudgetTable(summary) {
  let currentGroup = '';
  const body = summary.rows.map((row) => {
    const groupHeader = row.group !== currentGroup ? `<tr class="group-row"><td colspan="6">${escapeHtml(categoryGroups[row.group].label)}</td></tr>` : '';
    currentGroup = row.group;
    const stateClass = row.percent > 1 ? 'over' : row.percent >= 0.82 ? 'hot' : 'ok';
    const stateText = row.percent > 1 ? 'lewat' : row.percent >= 0.82 ? 'ketat' : 'aman';
    return `${groupHeader}<tr data-budget-row="${escapeHtml(row.key)}">
      <td class="description"><strong>${escapeHtml(row.label)}</strong><span class="subline">${escapeHtml(row.note)}</span></td>
      <td class="amount"><input class="amount-input" data-budget-input="${escapeHtml(row.key)}" value="${row.assigned}" inputmode="numeric" aria-label="Anggaran ${escapeHtml(row.label)}"></td>
      <td class="amount num" data-spent-for="${escapeHtml(row.key)}">${escapeHtml(formatRp(row.spent))}</td>
      <td class="amount num" data-left-for="${escapeHtml(row.key)}">${escapeHtml(formatRp(row.left))}</td>
      <td><div class="progress-track"><div class="progress-fill ${cssClassForPercent(row.percent)}" data-progress-for="${escapeHtml(row.key)}" style="--pct:${clamp(row.percent * 100, 0, 100)}%"></div></div></td>
      <td class="budget-state ${stateClass}" data-state-for="${escapeHtml(row.key)}">${stateText}</td>
    </tr>`;
  }).join('');
  return `<div class="table-wrap"><table class="data-table budget-table">
    <thead><tr><th>Kategori</th><th class="amount">Amplop bulan ini</th><th class="amount">Terpakai</th><th class="amount">Sisa</th><th>Progres</th><th>Kondisi</th></tr></thead>
    <tbody>${body}</tbody>
    <tfoot><tr><td>Total diberi pekerjaan</td><td class="amount num" data-total-assigned>${escapeHtml(formatRp(summary.assigned))}</td><td class="amount num">${escapeHtml(formatRp(summary.spent))}</td><td class="amount num" data-total-left>${escapeHtml(formatRp(summary.left))}</td><td colspan="2" data-total-share>${escapeHtml(formatPercent(summary.assigned / householdProfile.incomeMonthly, 1))} gaji</td></tr></tfoot>
  </table></div>`;
}

export function updateBudgetComputation(root) {
  const state = store.getState();
  const summary = selectBudgetSummary(state);
  for (const row of summary.rows) {
    const left = root.querySelector(`[data-left-for="${row.key}"]`);
    const progress = root.querySelector(`[data-progress-for="${row.key}"]`);
    const stateNode = root.querySelector(`[data-state-for="${row.key}"]`);
    if (left) left.textContent = formatRp(row.left);
    if (progress) {
      progress.style.setProperty('--pct', `${clamp(row.percent * 100, 0, 100)}%`);
      progress.className = `progress-fill ${cssClassForPercent(row.percent)}`;
    }
    if (stateNode) {
      const over = row.percent > 1;
      const hot = !over && row.percent >= 0.82;
      stateNode.textContent = over ? 'lewat' : hot ? 'ketat' : 'aman';
      stateNode.className = `budget-state ${over ? 'over' : hot ? 'hot' : 'ok'}`;
    }
  }
  const totalAssigned = root.querySelector('[data-total-assigned]');
  const totalLeft = root.querySelector('[data-total-left]');
  const totalShare = root.querySelector('[data-total-share]');
  if (totalAssigned) totalAssigned.textContent = formatRp(summary.assigned);
  if (totalLeft) totalLeft.textContent = formatRp(summary.left);
  if (totalShare) totalShare.textContent = `${formatPercent(summary.assigned / householdProfile.incomeMonthly, 1)} gaji`;
  const allocated = root.querySelector('[data-allocated-value]');
  const unassigned = root.querySelector('[data-unassigned-value]');
  if (allocated) allocated.textContent = formatRp(summary.assigned);
  if (unassigned) unassigned.textContent = formatRp(summary.unassigned);
  const gauge = root.querySelector('[data-ratio-gauge]');
  if (gauge) gauge.innerHTML = renderRatioGauge(summary.ratios, summary.assigned / householdProfile.incomeMonthly);
  const ratioRows = root.querySelector('[data-ratio-rows]');
  if (ratioRows) ratioRows.innerHTML = renderRatioRows(summary);
  const envelopes = root.querySelector('[data-envelope-grid]');
  if (envelopes) {
    envelopes.innerHTML = selectEnvelopeRows(state).filter((row) => row.group !== 'buffer').slice(0, 8).map(renderEnvelopeCard).join('');
  }
}

export function bindBudgetControls(root) {
  root.querySelectorAll('[data-budget-input]').forEach((input) => {
    input.addEventListener('input', () => {
      store.setBudgetAmount(input.dataset.budgetInput, numberFromInput(input.value));
      updateBudgetComputation(root);
    });
  });
  root.querySelector('[data-copy-october]')?.addEventListener('click', () => {
    store.copyOctoberBudget();
    renderBudgetPage(root);
    showToast('Amplop Oktober disalin ke tabel. Sesuaikan lagi untuk bulan ini.');
  });
  root.querySelector('[data-reset-budget]')?.addEventListener('click', () => {
    store.resetNovemberBudget();
    renderBudgetPage(root);
    showToast('Anggaran contoh November dikembalikan.');
  });
}

export function renderBudgetPage(root) {
  const state = store.getState();
  const summary = selectBudgetSummary(state);
  const envelopeRows = selectEnvelopeRows(state).filter((row) => row.group !== 'buffer').slice(0, 8);
  renderHtml(root, `
    <section class="page-head" aria-labelledby="budget-title">
      <div class="page-title">
        <div class="eyebrow">Perencana amplop</div>
        <h1 id="budget-title">Anggaran ${escapeHtml(monthLabel(householdProfile.month))}</h1>
        <p>Setiap rupiah diberi pekerjaan. Ubah angka amplop dan total, rasio 50/30/20, serta kartu amplop langsung bergerak.</p>
      </div>
      <aside class="page-kpi"><div class="label">Belum diberi pekerjaan</div><div class="value num" data-unassigned-value>${escapeHtml(formatRp(summary.unassigned))}</div><div class="hint">target zero-based: Rp 0</div></aside>
    </section>
    <section class="metric-strip" aria-label="Ringkasan anggaran">
      <article class="metric-card"><div class="label">Diberi pekerjaan</div><div class="value num" data-allocated-value>${escapeHtml(formatRp(summary.assigned))}</div><div class="sub">dari gaji ${escapeHtml(formatRp(householdProfile.incomeMonthly))}</div></article>
      <article class="metric-card"><div class="label">Sudah terpakai</div><div class="value num">${escapeHtml(formatRp(summary.spent))}</div><div class="sub">dari catatan contoh dan tambahan Anda</div></article>
      <article class="metric-card"><div class="label">Sisa amplop</div><div class="value num">${escapeHtml(formatRp(summary.left))}</div><div class="sub">belum termasuk pemasukan berikutnya</div></article>
      <article class="metric-card warn"><div class="label">Titik aman bulan</div><div class="value num">${escapeHtml(formatPercent(26 / 30, 0))}</div><div class="sub">waktu berjalan sampai 26 November</div></article>
    </section>
    <div class="button-row" style="margin-bottom:12px">
      <button class="button secondary" type="button" data-copy-october>Salin rencana Oktober</button>
      <button class="button secondary" type="button" data-reset-budget>Reset contoh November</button>
      <span class="small muted">${escapeHtml(budgetMethodNotes[0])}</span>
    </div>
    <div class="grid-12">
      <section class="panel span-7" aria-labelledby="budget-table-title">
        <header class="panel-head"><div><h2 id="budget-table-title">Tabel amplop hidup</h2><p>angka anggaran dapat diedit; realisasi selalu dihitung dari buku</p></div></header>
        <div class="panel-body">${renderBudgetTable(summary)}</div>
      </section>
      <div class="span-5 side-stack">
        <section class="panel" aria-labelledby="ratio-title">
          <header class="panel-head"><div><h2 id="ratio-title">Analisis 50/30/20</h2><p>disesuaikan untuk rumah tangga berbiaya kota besar</p></div></header>
          <div class="panel-body gauge-wrap"><div data-ratio-gauge>${renderRatioGauge(summary.ratios, summary.assigned / householdProfile.incomeMonthly)}</div><div class="ratio-list" data-ratio-rows>${renderRatioRows(summary)}</div></div>
          <footer class="panel-foot">Kebutuhan contoh memang tinggi karena KPR + sekolah; panduan membahas cara menafsirkannya.</footer>
        </section>
        <section class="panel" aria-labelledby="envelope-title">
          <header class="panel-head"><div><h2 id="envelope-title">Kartu amplop</h2><p>isi · terpakai · tersisa</p></div></header>
          <div class="panel-body envelope-grid" data-envelope-grid>${envelopeRows.map(renderEnvelopeCard).join('')}</div>
        </section>
      </div>
    </div>`);
  bindBudgetControls(root);
}

export function renderView(root) {
  renderBudgetPage(root);
}
