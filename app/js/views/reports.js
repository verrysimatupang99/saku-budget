import { store, selectAverageDailySpend, selectCategorySpending, selectMerchantTotals, selectMonthTotals, transactionsForMonth } from '../state.js';
import { renderCategoryDonut } from '../charts/donut.js';
import { renderGroupedMonthBars } from '../charts/bars.js';
import { escapeHtml, renderHtml, sumBy } from '../dom.js';
import { formatPercent, formatRp, formatRpCompact, monthLabel } from '../format.js';

let reportMonth = '2026-11';

export function renderReportMetric(label, value, sub, tone = '') {
  return `<article class="metric-card ${tone}"><div class="label">${escapeHtml(label)}</div><div class="value num">${escapeHtml(value)}</div><div class="sub">${escapeHtml(sub)}</div></article>`;
}

export function renderRankedCategoryRows(rows, total) {
  return rows.map((row, index) => `<div class="rank-row">
    <span class="rank-no">${index + 1}</span>
    <div><div class="rank-label">${escapeHtml(row.label)}</div><div class="rank-sub">${escapeHtml(formatPercent(total ? row.amount / total : 0, 1))} dari pengeluaran</div></div>
    <div class="rank-amount num">${escapeHtml(formatRp(row.amount))}</div>
  </div>`).join('');
}

export function renderMerchantRows(rows) {
  return rows.slice(0, 8).map((row, index) => `<div class="rank-row">
    <span class="rank-no">${index + 1}</span>
    <div><div class="rank-label">${escapeHtml(row.payee)}</div><div class="rank-sub">${row.count} transaksi</div></div>
    <div class="rank-amount num">${escapeHtml(formatRpCompact(row.amount))}</div>
  </div>`).join('');
}

export function renderReportsPage(root) {
  const state = store.getState();
  const totals = selectMonthTotals(state, reportMonth);
  const categories = selectCategorySpending(state, reportMonth);
  const merchants = selectMerchantTotals(state, reportMonth);
  const average = selectAverageDailySpend(state, reportMonth);
  const monthRows = ['2026-09', '2026-10', '2026-11'].map((month) => {
    const monthTotals = selectMonthTotals(state, month);
    return { month, income: monthTotals.income, spending: monthTotals.spending };
  });
  const donut = renderCategoryDonut(categories);
  const transactionsCount = transactionsForMonth(state, reportMonth).filter((row) => row.type === 'expense').length;
  const topShare = categories.length && totals.spending ? categories[0].amount / totals.spending : 0;
  renderHtml(root, `
    <section class="page-head" aria-labelledby="reports-title">
      <div class="page-title">
        <div class="eyebrow">Laporan belanja</div>
        <h1 id="reports-title">Ke mana uang pergi</h1>
        <p>Potongan kategori, pedagang terbesar, irama harian, dan perbandingan bulan. Pindah bulan dengan kontrol di kanan.</p>
      </div>
      <div class="month-switch" role="group" aria-label="Pilih bulan laporan">
        ${['2026-10', '2026-11'].map((month) => `<button type="button" data-report-month="${month}" aria-pressed="${reportMonth === month}">${escapeHtml(monthLabel(month, 'short'))}</button>`).join('')}
      </div>
    </section>

    <section class="metric-strip" aria-label="Metrik laporan">
      ${renderReportMetric('Pengeluaran konsumsi', formatRp(totals.spending), `${transactionsCount} transaksi keluar · ${escapeHtml(monthLabel(reportMonth, 'short'))}`)}
      ${renderReportMetric('Rata-rata per hari', formatRp(Math.round(average.amount)), `${average.days} hari terhitung`)}
      ${renderReportMetric('Kategori terbesar', categories[0]?.label ?? '—', `${escapeHtml(formatPercent(topShare, 1))} dari belanja`, topShare > 0.3 ? 'warn' : '')}
      ${renderReportMetric('Masuk minus keluar', formatRp(totals.net), 'setelah transfer tabungan', totals.net < 0 ? 'danger' : '')}
    </section>

    <div class="grid-12">
      <section class="panel span-5" aria-labelledby="donut-title">
        <header class="panel-head"><div><h2 id="donut-title">Donat kategori</h2><p>${escapeHtml(monthLabel(reportMonth))} · tidak memasukkan transfer tabungan</p></div></header>
        <div class="panel-body donut-layout"><div class="chart-wrap">${donut.svg}</div><div class="legend-list">${donut.legend}</div></div>
      </section>
      <section class="panel span-4" aria-labelledby="rank-title">
        <header class="panel-head"><div><h2 id="rank-title">Peringkat pengeluaran</h2><p>bagian dari total konsumsi</p></div></header>
        <div class="panel-body rank-list compact-list">${renderRankedCategoryRows(categories, totals.spending)}</div>
      </section>
      <section class="panel span-3" aria-labelledby="merchant-title">
        <header class="panel-head"><div><h2 id="merchant-title">Penerima terbesar</h2><p>payee yang paling sering/termahal</p></div></header>
        <div class="panel-body rank-list compact-list">${renderMerchantRows(merchants)}</div>
      </section>
      <section class="panel span-7" aria-labelledby="mom-title">
        <header class="panel-head"><div><h2 id="mom-title">Bulan ke bulan</h2><p>pemasukan vs pengeluaran konsumsi</p></div></header>
        <div class="panel-body chart-wrap">${renderGroupedMonthBars(monthRows, { width: 620, height: 220 })}</div>
      </section>
      <section class="panel span-5" aria-labelledby="insight-title">
        <header class="panel-head"><div><h2 id="insight-title">Catatan meja</h2><p>hal yang layak diputuskan minggu ini</p></div></header>
        <div class="panel-body small">
          <ul class="insight-list">
            <li><strong>Belanja dapur</strong> adalah kategori terbesar setelah KPR; cek apakah top-up supermarket benar-benar menggantikan pasar atau hanya menambah stok.</li>
            <li><strong>Makan luar</strong> sudah memakai ${escapeHtml(formatPercent((categories.find((row) => row.key === 'dining')?.amount ?? 0) / 520000, 0))} amplop November; sisa bulan cocok untuk warteg sederhana, bukan pesan antar besar.</li>
            <li><strong>Transportasi</strong> masih di bawah amplop; selisihnya dapat dipindahkan ke dana motor bila bertahan sampai tanggal 30.</li>
          </ul>
        </div>
      </section>
    </div>`);
  bindReportControls(root);
}

export function bindReportControls(root) {
  root.querySelectorAll('[data-report-month]').forEach((button) => {
    button.addEventListener('click', () => {
      reportMonth = button.dataset.reportMonth;
      renderReportsPage(root);
    });
  });
}

export function renderView(root) {
  renderReportsPage(root);
}
