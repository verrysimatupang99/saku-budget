import { escapeHtml, renderHtml } from '../dom.js';

export function renderNotFoundPage(root, route) {
  renderHtml(root, `
    <section class="panel not-found">
      <div class="code num">404</div>
      <h1 class="serif">Halaman ini tidak ada di meja</h1>
      <p class="muted">Alamat “${escapeHtml(route.path)}” tidak cocok dengan bagian SAKU mana pun.</p>
      <p style="margin-top:16px"><a class="button" href="#/">Kembali ke dasbor</a> <a class="button secondary" href="#/transactions">Buka buku transaksi</a></p>
      <nav class="not-found-links" aria-label="Semua bagian SAKU">
        <a href="#/budget">Anggaran</a><a href="#/reports">Laporan</a><a href="#/goals">Tujuan</a><a href="#/bills">Tagihan</a><a href="#/guides">Panduan</a><a href="#/about">Tentang</a>
      </nav>
    </section>`);
}

export function renderView(root, { route }) {
  renderNotFoundPage(root, route);
}
