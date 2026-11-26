import { guideBySlug, moneyGuides } from '../data/guides.js';
import { escapeHtml, renderHtml } from '../dom.js';

export function renderGuideCard(guide, index) {
  return `<a class="guide-card" href="#/guides/${escapeHtml(guide.slug)}">
    <span class="guide-no num">${String(index + 1).padStart(2, '0')}</span>
    <h2>${escapeHtml(guide.title)}</h2>
    <p>${escapeHtml(guide.dek)}</p>
    <span class="read-time">${guide.minutes} menit baca · ${guide.body.length} bagian</span>
  </a>`;
}

export function renderGuideIndex(root) {
  renderHtml(root, `
    <section class="page-head" aria-labelledby="guides-title">
      <div class="page-title">
        <div class="eyebrow">Panduan praktis</div>
        <h1 id="guides-title">Cara keluarga menjaga uang</h1>
        <p>Artikel pendek berbahasa Indonesia untuk keputusan dapur yang nyata: gaji, dana darurat, arisan, BPJS, rasio anggaran, transportasi, dan mudik.</p>
      </div>
      <aside class="page-kpi"><div class="label">Isi perpustakaan</div><div class="value num">${moneyGuides.length} panduan</div><div class="hint">ditulis untuk konteks rumah tangga Indonesia</div></aside>
    </section>
    <div class="guide-grid">${moneyGuides.map(renderGuideCard).join('')}</div>`);
}

export function renderGuideArticle(root, guide) {
  renderHtml(root, `
    <section class="page-head" aria-labelledby="article-title">
      <div class="page-title">
        <div class="eyebrow"><a href="#/guides">Panduan</a> · ${guide.minutes} menit baca</div>
        <h1 id="article-title">${escapeHtml(guide.title)}</h1>
        <p>${escapeHtml(guide.dek)}</p>
      </div>
      <a class="button secondary" href="#/guides">Semua panduan</a>
    </section>
    <article class="article">
      <div class="article-meta">Catatan: angka contoh mengacu pada buku Keluarga Prasetyo; angka publik disebut dengan tahunnya agar mudah diperiksa ulang.</div>
      ${guide.body.map(([heading, ...paragraphs], index) => `
        <h2 id="bagian-${index + 1}">${escapeHtml(heading)}</h2>
        ${paragraphs.map((paragraph, paragraphIndex) => index === 0 && paragraphIndex === 0 ? `<p class="callout">${escapeHtml(paragraph)}</p>` : `<p>${escapeHtml(paragraph)}</p>`).join('')}
      `).join('')}
    </article>`);
}

export function renderGuideMissing(root, slug) {
  renderHtml(root, `
    <section class="panel not-found">
      <div class="code">?</div>
      <h1 class="serif">Panduan tidak ditemukan</h1>
      <p class="muted">Tidak ada panduan bernama “${escapeHtml(slug)}”. Pilih satu dari perpustakaan.</p>
      <p style="margin-top:14px"><a class="button" href="#/guides">Buka panduan</a></p>
    </section>`);
}

export function renderView(root, { route }) {
  if (!route.slug) {
    renderGuideIndex(root);
    return;
  }
  const guide = guideBySlug(route.slug);
  if (guide) renderGuideArticle(root, guide);
  else renderGuideMissing(root, route.slug);
}
