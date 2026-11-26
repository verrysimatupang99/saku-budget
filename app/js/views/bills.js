import { billMethodNotes } from '../data/bills.js';
import { selectDebtRows, selectUpcomingBills, store } from '../state.js';
import { escapeHtml, numberFromInput, renderHtml, showToast } from '../dom.js';
import { formatDateID, formatRp, formatRpCompact, monthLabel } from '../format.js';

export function payoffLabel(projection) {
  if (!Number.isFinite(projection.months)) return 'tidak terlunasi';
  const years = Math.floor(projection.months / 12);
  const months = projection.months % 12;
  const length = years ? `${years} thn ${months} bln` : `${months} bln`;
  return `${length} · ${monthLabel(projection.payoffMonth, 'short')}`;
}

export function renderBillRow(bill) {
  return `<tr>
    <td class="description"><strong>${escapeHtml(bill.name)}</strong><span class="subline">${escapeHtml(bill.payee)} · ${escapeHtml(bill.account)}</span></td>
    <td>${escapeHtml(formatDateID(bill.dueDate))}</td>
    <td>${bill.autopay ? 'autodebit' : 'manual'}</td>
    <td class="amount num">${escapeHtml(formatRp(bill.amount))}</td>
    <td><span class="bill-count ${bill.daysLeft <= 3 && !bill.paid ? 'late' : ''}">${bill.paid ? 'lunas dicatat' : `${bill.daysLeft} hari`}</span></td>
    <td><button class="button secondary small" type="button" data-toggle-bill="${escapeHtml(bill.id)}">${bill.paid ? 'Batalkan lunas' : 'Tandai lunas'}</button></td>
  </tr>`;
}

export function renderBillCalendar(bills) {
  const year = 2026;
  const month = 11;
  const first = new Date(year, month, 1).getDay();
  const days = new Date(year, month + 1, 0).getDate();
  const names = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
  const cells = [];
  for (let i = 0; i < first; i += 1) cells.push(`<div class="calendar-cell outside"><span class="calendar-day">·</span></div>`);
  for (let day = 1; day <= days; day += 1) {
    const iso = `${year}-12-${`${day}`.padStart(2, '0')}`;
    const dayBills = bills.filter((bill) => bill.dueDate === iso);
    cells.push(`<div class="calendar-cell"><span class="calendar-day">${day} ${names[new Date(year, month, day).getDay()]}</span>${dayBills.map((bill) => `<div class="calendar-bill ${bill.daysLeft <= 3 ? 'duesoon' : ''} ${bill.paid ? 'paid' : ''}">${escapeHtml(bill.name)}<br><span class="num">${escapeHtml(formatRpCompact(bill.amount))}</span></div>`).join('')}</div>`);
  }
  return `<div class="calendar-grid">${cells.join('')}</div>`;
}

export function renderDebtSchedule(debt) {
  const rows = debt.projected.schedule.map((row) => `<tr>
    <td>${escapeHtml(monthLabel(row.month, 'short'))}</td><td class="amount num">${escapeHtml(formatRpCompact(row.payment))}</td><td class="amount num">${escapeHtml(formatRpCompact(row.interest))}</td><td class="amount num">${escapeHtml(formatRpCompact(row.principal))}</td><td class="amount num">${escapeHtml(formatRpCompact(row.balance))}</td>
  </tr>`).join('');
  return `<div class="table-wrap"><table class="data-table"><thead><tr><th>Bulan</th><th class="amount">Bayar</th><th class="amount">Bunga</th><th class="amount">Pokok</th><th class="amount">Sisa</th></tr></thead><tbody>${rows}</tbody></table></div>`;
}

export function updateDebtComputation(root) {
  const debt = selectDebtRows(store.getState())[0];
  const payoff = root.querySelector('[data-projected-payoff]');
  const interest = root.querySelector('[data-projected-interest]');
  const saving = root.querySelector('[data-interest-saving]');
  const schedule = root.querySelector('[data-debt-schedule]');
  if (payoff) payoff.textContent = payoffLabel(debt.projected);
  if (interest) interest.textContent = formatRp(debt.projected.interestTotal);
  if (saving) {
    const difference = debt.baseline.interestTotal - debt.projected.interestTotal;
    saving.textContent = difference > 0 ? `${formatRpCompact(difference)} bunga terhemat` : 'tanpa tambahan, sama seperti baseline';
  }
  if (schedule) schedule.innerHTML = renderDebtSchedule(debt);
}

export function renderBillsPage(root) {
  const state = store.getState();
  const bills = selectUpcomingBills(state);
  const debt = selectDebtRows(state)[0];
  const totalNext30 = bills.reduce((total, bill) => total + (bill.paid ? 0 : bill.amount), 0);
  renderHtml(root, `
    <section class="page-head" aria-labelledby="bills-title">
      <div class="page-title">
        <div class="eyebrow">Kalender kewajiban</div>
        <h1 id="bills-title">Tagihan & utang</h1>
        <p>Tagihan berulang terlihat sebelum menjadi kejutan. Simulasi tambahan pokok KPR menunjukkan berapa bulan dan bunga yang bisa dipangkas.</p>
      </div>
      <aside class="page-kpi"><div class="label">Belum lunas 30 hari</div><div class="value num">${escapeHtml(formatRp(totalNext30))}</div><div class="hint">menandai lunas hanya catatan lokal</div></aside>
    </section>

    <div class="grid-12">
      <section class="panel span-7" aria-labelledby="bill-list-title">
        <header class="panel-head"><div><h2 id="bill-list-title">Daftar jatuh tempo</h2><p>per ${escapeHtml(formatDateID('2026-11-26'))}</p></div></header>
        <div class="panel-body table-wrap"><table class="data-table"><thead><tr><th>Tagihan</th><th>Jatuh tempo</th><th>Metode</th><th class="amount">Jumlah</th><th>Hitung mundur</th><th>Aksi</th></tr></thead><tbody data-bill-table>${bills.map(renderBillRow).join('')}</tbody></table></div>
      </section>
      <section class="panel span-5" aria-labelledby="calendar-title">
        <header class="panel-head"><div><h2 id="calendar-title">Kalender Desember</h2><p>kewajiban awal bulan menumpuk</p></div></header>
        <div class="panel-body" data-bill-calendar>${renderBillCalendar(bills)}</div>
      </section>

      <section class="panel span-12" aria-labelledby="debt-title">
        <header class="panel-head"><div><h2 id="debt-title">Proyeksi lunas KPR</h2><p>${escapeHtml(debt.name)} · ${escapeHtml(debt.lender)}</p></div><span class="small muted">bunga contoh ${((debt.annualRate) * 100).toFixed(2).replace('.', ',')}% per tahun</span></header>
        <div class="panel-body">
          <div class="debt-summary">
            <div class="debt-stat"><div class="k">Sisa pokok</div><div class="v num">${escapeHtml(formatRp(debt.balance))}</div></div>
            <div class="debt-stat"><div class="k">Angsuran kini</div><div class="v num">${escapeHtml(formatRp(debt.monthlyPayment))}</div></div>
            <div class="debt-stat"><div class="k">Baseline lunas</div><div class="v">${escapeHtml(payoffLabel(debt.baseline))}</div></div>
            <div class="debt-stat"><div class="k">Dengan tambahan</div><div class="v" data-projected-payoff>${escapeHtml(payoffLabel(debt.projected))}</div></div>
          </div>
          <div class="form-grid" style="margin:12px 0">
            <div class="field span3"><label for="extra-kpr">Tambahan pokok / bulan</label><input id="extra-kpr" data-extra-kpr value="${state.extraKprPayment}" inputmode="numeric" placeholder="250000"><span class="help">coba isi Rp 250.000 dari cadangan</span></div>
            <div class="field span3"><label>Total bunga proyeksi</label><div class="money" data-projected-interest>${escapeHtml(formatRp(debt.projected.interestTotal))}</div><span class="help" data-interest-saving>${escapeHtml(formatRpCompact(debt.baseline.interestTotal - debt.projected.interestTotal))} bunga terhemat</span></div>
            <div class="field span6"><label>Catatan metodologi</label><div class="small muted">${escapeHtml(billMethodNotes[1])} ${escapeHtml(debt.note)}</div></div>
          </div>
          <div data-debt-schedule>${renderDebtSchedule(debt)}</div>
        </div>
      </section>
    </div>`);
  bindBillControls(root);
}

export function refreshBills(root) {
  const bills = selectUpcomingBills(store.getState());
  const table = root.querySelector('[data-bill-table]');
  const calendar = root.querySelector('[data-bill-calendar]');
  if (table) table.innerHTML = bills.map(renderBillRow).join('');
  if (calendar) calendar.innerHTML = renderBillCalendar(bills);
  bindBillToggleButtons(root);
}

export function bindBillToggleButtons(root) {
  root.querySelectorAll('[data-toggle-bill]').forEach((button) => {
    button.addEventListener('click', () => {
      store.toggleBillPaid(button.dataset.toggleBill);
      refreshBills(root);
      showToast('Status lunas diperbarui di buku browser ini.');
    });
  });
}

export function bindBillControls(root) {
  bindBillToggleButtons(root);
  root.querySelector('[data-extra-kpr]')?.addEventListener('input', (event) => {
    store.setExtraKprPayment(numberFromInput(event.target.value));
    updateDebtComputation(root);
  });
}

export function renderView(root) {
  renderBillsPage(root);
}
