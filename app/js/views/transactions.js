import { householdProfile, budgetCategories, categoryByKey } from '../data/household.js';
import { allTransactions, selectMonthTotals, store } from '../state.js';
import { escapeHtml, numberFromInput, renderHtml, showToast, sumBy } from '../dom.js';
import { formatDateID, formatRp, formatRpCompact, monthLabel } from '../format.js';

const ledgerUi = {
  category: 'all',
  type: 'all',
  sortKey: 'date',
  sortDir: 'desc',
  page: 1,
  perPage: 14,
};

export function transactionTypeLabel(type) {
  return { income: 'masuk', expense: 'keluar', savings: 'tabungan' }[type] ?? type;
}

export function filterLedgerRows(rows, query) {
  const normalized = query.trim().toLowerCase();
  return rows.filter((row) => {
    const categoryMatch = ledgerUi.category === 'all' || row.category === ledgerUi.category;
    const typeMatch = ledgerUi.type === 'all' || row.type === ledgerUi.type;
    const haystack = `${row.description} ${row.payee} ${row.method} ${categoryByKey[row.category]?.label ?? ''}`.toLowerCase();
    return categoryMatch && typeMatch && (!normalized || haystack.includes(normalized));
  });
}

export function sortLedgerRows(rows) {
  const direction = ledgerUi.sortDir === 'asc' ? 1 : -1;
  return [...rows].sort((a, b) => {
    let result = 0;
    if (ledgerUi.sortKey === 'amount') result = a.amount - b.amount;
    else if (ledgerUi.sortKey === 'description') result = a.description.localeCompare(b.description, 'id');
    else if (ledgerUi.sortKey === 'category') result = (categoryByKey[a.category]?.label ?? a.category).localeCompare(categoryByKey[b.category]?.label ?? b.category, 'id');
    else result = a.date.localeCompare(b.date) || a.id.localeCompare(b.id);
    return result * direction;
  });
}

export function renderLedgerTable(rows) {
  const start = (ledgerUi.page - 1) * ledgerUi.perPage;
  const visible = rows.slice(start, start + ledgerUi.perPage);
  const body = visible.map((row) => {
    const out = row.type !== 'income';
    return `<tr>
      <td class="num">${escapeHtml(formatDateID(row.date))}</td>
      <td class="description"><strong>${escapeHtml(row.description)}</strong><span class="subline">${escapeHtml(row.payee)} · ${escapeHtml(row.method)}${row.userAdded ? ' · catatan Anda' : ''}</span></td>
      <td>${escapeHtml(categoryByKey[row.category]?.label ?? 'Pemasukan')}</td>
      <td><span class="chip" aria-hidden="true">${escapeHtml(transactionTypeLabel(row.type))}</span></td>
      <td class="amount num ${row.type === 'income' ? 'positive' : ''}">${out ? '−' : '+'}${escapeHtml(formatRp(row.amount))}</td>
    </tr>`;
  }).join('');
  return `<div class="table-wrap"><table class="data-table ledger-table">
    <thead><tr>
      ${[['date', 'Tanggal'], ['description', 'Uraian'], ['category', 'Kategori'], ['type', 'Jenis'], ['amount', 'Jumlah']].map(([key, label]) => {
        const current = ledgerUi.sortKey === key ? ledgerUi.sortDir === 'asc' ? 'ascending' : 'descending' : 'none';
        return `<th class="${key === 'amount' ? 'amount' : ''}"><button class="sort-button" type="button" data-sort-key="${key}" aria-sort="${current}">${label}</button></th>`;
      }).join('')}
    </tr></thead>
    <tbody>${body || '<tr><td colspan="5">Tidak ada transaksi yang cocok.</td></tr>'}</tbody>
  </table></div>`;
}

export function renderLedgerPager(rows) {
  const pages = Math.max(1, Math.ceil(rows.length / ledgerUi.perPage));
  return `<div class="button-row" style="justify-content:space-between">
    <span class="small muted">${rows.length} transaksi cocok · halaman ${ledgerUi.page} dari ${pages}</span>
    <span class="button-row">
      <button class="button secondary small" type="button" data-page-prev ${ledgerUi.page <= 1 ? 'disabled' : ''}>Sebelumnya</button>
      <button class="button secondary small" type="button" data-page-next ${ledgerUi.page >= pages ? 'disabled' : ''}>Berikutnya</button>
    </span>
  </div>`;
}

export function renderFilterChips() {
  const chips = [{ key: 'all', label: 'Semua' }, ...budgetCategories.map((category) => ({ key: category.key, label: category.label }))];
  return chips.map((chip) => `<button class="chip" type="button" data-filter-category="${escapeHtml(chip.key)}" aria-pressed="${ledgerUi.category === chip.key}">${escapeHtml(chip.label)}</button>`).join('');
}

export function renderLedgerPage(root, query = '') {
  const state = store.getState();
  const rows = sortLedgerRows(filterLedgerRows(allTransactions(state), query));
  const november = selectMonthTotals(state, householdProfile.month);
  const october = selectMonthTotals(state, '2026-10');
  const filteredOut = sumBy(rows.filter((row) => row.type !== 'income'), (row) => row.amount);
  const filteredIn = sumBy(rows.filter((row) => row.type === 'income'), (row) => row.amount);
  renderHtml(root, `
    <section class="page-head" aria-labelledby="ledger-title">
      <div class="page-title">
        <div class="eyebrow">Buku besar keluarga</div>
        <h1 id="ledger-title">Transaksi Oktober–November</h1>
        <p>${allTransactions(state).length} catatan contoh dan catatan Anda, dapat dicari, disaring, diurutkan, dan ditambah. Semua total halaman lain membaca buku yang sama.</p>
      </div>
      <aside class="page-kpi"><div class="label">Pengeluaran Nov s.d. 26</div><div class="value num">${escapeHtml(formatRp(november.spending))}</div><div class="hint">Oktober penuh ${escapeHtml(formatRpCompact(october.spending))}</div></aside>
    </section>

    <div class="grid-12">
      <section class="panel span-8" aria-labelledby="ledger-table-title">
        <header class="panel-head"><div><h2 id="ledger-table-title">Daftar transaksi</h2><p>klik judul kolom untuk mengurutkan</p></div><span class="small muted num">${escapeHtml(formatRpCompact(filteredOut))} keluar · ${escapeHtml(formatRpCompact(filteredIn))} masuk</span></header>
        <div class="panel-body">
          <div class="ledger-toolbar">
            <div class="chip-row">${renderFilterChips()}</div>
            <form class="site-search" data-ledger-search role="search">
              <label class="visually-hidden" for="ledger-q">Cari di buku</label>
              <input id="ledger-q" name="q" type="search" value="${escapeHtml(query)}" placeholder="Cari payee/uraian…">
              <button type="submit" aria-label="Cari">Cari</button>
            </form>
          </div>
          ${renderLedgerTable(rows)}
          <div style="margin-top:10px">${renderLedgerPager(rows)}</div>
        </div>
      </section>

      <div class="span-4 side-stack">
        <section class="panel" aria-labelledby="add-transaction-title">
          <header class="panel-head"><div><h2 id="add-transaction-title">Tambah transaksi</h2><p>langsung masuk buku dan total</p></div></header>
          <div class="panel-body">
            <form class="form-grid" data-add-transaction>
              <div class="field span3"><label for="tx-date">Tanggal</label><input id="tx-date" name="date" type="date" value="${householdProfile.asOf}" required></div>
              <div class="field span3"><label for="tx-type">Jenis</label><select id="tx-type" name="type"><option value="expense">Pengeluaran</option><option value="savings">Tabungan</option><option value="income">Pemasukan</option></select></div>
              <div class="field span6"><label for="tx-description">Uraian</label><input id="tx-description" name="description" maxlength="90" placeholder="Contoh: pasar mingguan" required></div>
              <div class="field span6"><label for="tx-payee">Penerima / sumber</label><input id="tx-payee" name="payee" maxlength="60" placeholder="Contoh: Pasar Santa"></div>
              <div class="field span3"><label for="tx-amount">Jumlah (Rp)</label><input id="tx-amount" name="amount" inputmode="numeric" placeholder="125000" required></div>
              <div class="field span3"><label for="tx-method">Cara bayar</label><select id="tx-method" name="method"><option>transfer</option><option>cash</option><option>debit</option><option>ewallet</option><option>autodebit</option></select></div>
              <div class="field span6"><label for="tx-category">Kategori</label><select id="tx-category" name="category">${budgetCategories.map((category) => `<option value="${category.key}">${escapeHtml(category.label)}</option>`).join('')}</select></div>
              <div class="form-actions"><span class="form-note">Tersimpan di browser bila localStorage tersedia.</span><button class="button" type="submit">Catat</button></div>
            </form>
          </div>
        </section>
        <section class="panel" aria-labelledby="ledger-read-title">
          <header class="panel-head"><div><h2 id="ledger-read-title">Cara membaca</h2></div></header>
          <div class="panel-body small muted">
            <p><strong class="positive">+ hijau</strong> adalah pemasukan; tanda minus adalah pengeluaran atau transfer ke tujuan. Transaksi tabungan tetap “keluar” dari rekening harian, tetapi bukan konsumsi.</p>
            <p style="margin-top:8px">November dipotong pada tanggal 26 sesuai tanggal contoh; Oktober adalah bulan penuh.</p>
          </div>
        </section>
      </div>
    </div>`);
  bindLedgerControls(root, query);
}

export function bindLedgerControls(root, query) {
  root.querySelectorAll('[data-filter-category]').forEach((button) => {
    button.addEventListener('click', () => {
      ledgerUi.category = button.dataset.filterCategory;
      ledgerUi.page = 1;
      renderLedgerPage(root, query);
    });
  });
  root.querySelectorAll('[data-sort-key]').forEach((button) => {
    button.addEventListener('click', () => {
      const key = button.dataset.sortKey;
      if (ledgerUi.sortKey === key) ledgerUi.sortDir = ledgerUi.sortDir === 'asc' ? 'desc' : 'asc';
      else {
        ledgerUi.sortKey = key;
        ledgerUi.sortDir = key === 'description' || key === 'category' ? 'asc' : 'desc';
      }
      renderLedgerPage(root, query);
    });
  });
  root.querySelector('[data-page-prev]')?.addEventListener('click', () => {
    ledgerUi.page = Math.max(1, ledgerUi.page - 1);
    renderLedgerPage(root, query);
  });
  root.querySelector('[data-page-next]')?.addEventListener('click', () => {
    ledgerUi.page += 1;
    renderLedgerPage(root, query);
  });
  root.querySelector('[data-ledger-search]')?.addEventListener('submit', (event) => {
    event.preventDefault();
    const value = new FormData(event.currentTarget).get('q') || '';
    ledgerUi.page = 1;
    renderLedgerPage(root, String(value));
  });
  root.querySelector('[data-add-transaction]')?.addEventListener('submit', (event) => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget).entries());
    const added = store.addTransaction({ ...data, amount: numberFromInput(data.amount) });
    if (!added) {
      showToast('Transaksi belum lengkap: tanggal, uraian, kategori, dan jumlah diperlukan.');
      return;
    }
    ledgerUi.page = 1;
    ledgerUi.sortKey = 'date';
    ledgerUi.sortDir = 'desc';
    renderLedgerPage(root, query);
    showToast(`${added.description} tercatat sebesar ${formatRp(added.amount)}.`);
  });
}

export function renderView(root, { route }) {
  renderLedgerPage(root, route.query.get('q') || '');
}
