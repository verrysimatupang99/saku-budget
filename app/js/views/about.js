import { householdProfile, budgetCategories, categoryGroups } from '../data/household.js';
import { budgetMethodNotes } from '../data/budget.js';
import { escapeHtml, renderHtml } from '../dom.js';
import { formatRp } from '../format.js';

export const glossaryTerms = [
  ['Amplop (envelope)', 'Uang yang diberi satu pekerjaan sebelum dipakai. Sisa amplop adalah batas keputusan, bukan sekadar catatan histori.'],
  ['Sinking fund', 'Kantong untuk biaya besar yang datang tidak setiap bulan, seperti mudik, uang pangkal, atau servis kendaraan.'],
  ['Dana darurat', 'Uang cepat cair untuk kehilangan penghasilan atau kebutuhan mendesak; dihitung dari biaya pokok bulanan.'],
  ['Zero-based budget', 'Pemasukan dikurangi semua pekerjaan yang diberikan sampai nol: bukan nol rupiah di rekening, melainkan tidak ada rupiah tanpa tugas.'],
  ['Kelas BPJS', 'Tingkat iuran dan hak kamar rawat inap dalam jaminan sosial kesehatan; bukan ukuran kualitas klinis dokter.'],
  ['Safe to spend', 'Perkiraan harian yang masih aman setelah amplop penting dan cadangan dipisahkan.'],
];

export function renderAboutPage(root) {
  const needs = budgetCategories.filter((category) => category.group === 'needs');
  renderHtml(root, `
    <section class="page-head" aria-labelledby="about-title">
      <div class="page-title">
        <div class="eyebrow">Tentang SAKU</div>
        <h1 id="about-title">Meja uang keluarga yang transparan</h1>
        <p>SAKU membaca rumah tangga sebagai meja kerja: buku transaksi adalah sumber, amplop adalah keputusan, laporan dan tujuan hanya wajah lain dari angka yang sama.</p>
      </div>
      <aside class="page-kpi"><div class="label">Buku contoh</div><div class="value">${escapeHtml(householdProfile.familyName)}</div><div class="hint">${escapeHtml(householdProfile.members)} · ${escapeHtml(householdProfile.city)}</div></aside>
    </section>

    <div class="grid-12">
      <section class="panel span-7" aria-labelledby="method-title">
        <header class="panel-head"><div><h2 id="method-title">Metodologi angka</h2><p>bagaimana rasio dan kategori bekerja</p></div></header>
        <div class="panel-body small">
          <p><strong>Satu sumber kebenaran.</strong> Realisasi kategori dihitung dari transaksi contoh November dan Oktober; dasbor, tabel anggaran, laporan, dan buku memakai penjumlahan yang sama. Pemasukan contoh adalah ${escapeHtml(formatRp(householdProfile.incomeMonthly))} per bulan.</p>
          <p style="margin-top:9px"><strong>Amplop, bukan ramalan.</strong> Anggaran adalah keputusan sebelum bulan berjalan. Bila belanja dapur melewati amplop ${escapeHtml(formatRp(3_200_000))}, aplikasi tidak menyembunyikannya: bar menjadi merah dan sisa menjadi negatif.</p>
          <p style="margin-top:9px"><strong>50/30/20 sebagai kompas.</strong> Kebutuhan contoh (${escapeHtml(formatRp(10_030_000))}) jauh di atas 50% karena KPR dan sekolah. SAKU tetap menampilkan patokan populer, lalu memberi konteks agar keluarga memilih tuas yang benar.</p>
          <p style="margin-top:9px"><strong>Privasi.</strong> Tidak ada server aplikasi dan tidak ada akun. Transaksi yang Anda tambah atau anggaran yang Anda ubah disimpan hanya di browser ini melalui localStorage bila tersedia; tanpa itu, perubahan hilang saat halaman dimuat ulang.</p>
          <div class="callout" style="margin-top:12px">Cara membaca situs ini: mulai dari Dasbor, lalu buka Anggaran untuk keputusan, Transaksi untuk bukti, Laporan untuk pola, Tujuan untuk masa depan, dan Tagihan untuk kewajiban.</div>
        </div>
      </section>
      <section class="panel span-5" aria-labelledby="sample-title">
        <header class="panel-head"><div><h2 id="sample-title">Rumah tangga contoh</h2><p>mengapa angkanya terasa spesifik</p></div></header>
        <div class="panel-body small">
          <p>${escapeHtml(householdProfile.familyName)} adalah keluarga fiktif di ${escapeHtml(householdProfile.city)} dengan ${escapeHtml(householdProfile.members)}. Bagas membawa pulang ${escapeHtml(formatRp(9_200_000))}; Nadia ${escapeHtml(formatRp(5_300_000))}. Mereka membayar KPR, SPP dua anak, BPJS Kelas II empat anggota, arisan RT, transportasi campuran motor/KRL/ojek, dan empat kantong tabungan.</p>
          <p style="margin-top:9px">Buku dipatok pada ${escapeHtml('26 November 2026')} agar contoh stabil. Angka publik dalam panduan disebutkan dengan tahunnya, tetapi semua rupiah di meja adalah milik rumah tangga contoh, bukan statistik nasional.</p>
        </div>
        <footer class="panel-foot">${escapeHtml(budgetMethodNotes[1])}</footer>
      </section>
      <section class="panel span-12" aria-labelledby="glossary-title">
        <header class="panel-head"><div><h2 id="glossary-title">Glosarium kecil</h2><p>istilah yang dipakai di seluruh meja</p></div></header>
        <div class="panel-body glossary">
          ${glossaryTerms.map(([term, meaning]) => `<div class="glossary-term"><dt>${escapeHtml(term)}</dt><dd>${escapeHtml(meaning)}</dd></div>`).join('')}
        </div>
      </section>
      <section class="panel span-12" aria-labelledby="category-method-title">
        <header class="panel-head"><div><h2 id="category-method-title">Peta kategori</h2><p>kebutuhan, keinginan, tabungan, cadangan</p></div></header>
        <div class="panel-body table-wrap"><table class="data-table"><thead><tr><th>Kelompok</th><th>Kategori</th><th>Prinsip</th></tr></thead><tbody>
          ${Object.entries(categoryGroups).map(([key, group]) => `<tr><td><strong>${escapeHtml(group.label)}</strong></td><td>${escapeHtml(budgetCategories.filter((category) => category.group === key).map((category) => category.label).join(', '))}</td><td>${key === 'needs' ? 'biaya yang harus berjalan agar rumah aman' : key === 'wants' ? 'kenyamanan yang boleh naik turun' : key === 'savings' ? 'transfer untuk masa depan' : 'ruang napas untuk kejutan kecil'}</td></tr>`).join('')}
        </tbody></table></div>
      </section>
    </div>`);
}

export function renderView(root) {
  renderAboutPage(root);
}
