export const householdProfile = {
  familyName: 'Keluarga Prasetyo',
  city: 'Jakarta Selatan',
  members: '2 dewasa + 2 anak',
  asOf: '2026-11-26',
  month: '2026-11',
  incomeMonthly: 14_500_000,
  earners: [
    { name: 'Bagas', role: 'pegawai swasta', takeHome: 9_200_000, payday: 25 },
    { name: 'Nadia', role: 'guru dan konsultan les', takeHome: 5_300_000, payday: 25 },
  ],
  note: 'Buku contoh yang terisi penuh, dipatok pada 26 November 2026 agar angka demonstrasi konsisten.',
};

export const categoryGroups = {
  needs: { label: 'Kebutuhan', short: 'Needs', target: 0.50 },
  wants: { label: 'Keinginan', short: 'Wants', target: 0.30 },
  savings: { label: 'Tabungan', short: 'Savings', target: 0.20 },
  buffer: { label: 'Cadangan', short: 'Buffer', target: 0 },
};

export const budgetCategories = [
  { key: 'housing', label: 'Hunian & KPR', group: 'needs', essential: true, note: 'Angsuran KPR BTN, jatuh tempo tanggal 1' },
  { key: 'groceries', label: 'Belanja dapur', group: 'needs', essential: true, note: 'Pasar, warung sembako, Indomaret, supermarket' },
  { key: 'transport', label: 'Transportasi', group: 'needs', essential: true, note: 'Bensin motor, KRL, Gojek/Grab, parkir' },
  { key: 'utilities', label: 'Utilitas rumah', group: 'needs', essential: true, note: 'PLN, PDAM, internet rumah' },
  { key: 'school', label: 'Sekolah & anak', group: 'needs', essential: true, note: 'SPP, buku, seragam, kegiatan kelas' },
  { key: 'health', label: 'Kesehatan & BPJS', group: 'needs', essential: true, note: 'Iuran BPJS keluarga dan obat ringan' },
  { key: 'dining', label: 'Makan luar & kopi', group: 'wants', essential: false, note: 'Warteg, kopi, makan keluarga' },
  { key: 'familyFun', label: 'Hiburan keluarga', group: 'wants', essential: false, note: 'Bioskop, taman, kegiatan akhir pekan' },
  { key: 'personal', label: 'Belanja pribadi', group: 'wants', essential: false, note: 'Pakaian, perawatan, perlengkapan rumah kecil' },
  { key: 'arisan', label: 'Arisan & sosial', group: 'wants', essential: false, note: 'Arisan RT dan hadiah keluarga' },
  { key: 'emergencyFund', label: 'Dana darurat', group: 'savings', essential: true, note: 'Transfer otomatis setelah gajian' },
  { key: 'mudikFund', label: 'Dana mudik', group: 'savings', essential: true, note: 'Ongkos Lebaran dan oleh-oleh' },
  { key: 'schoolFund', label: 'Dana pendidikan', group: 'savings', essential: true, note: 'Sinking fund biaya semester dan buku' },
  { key: 'motorFund', label: 'Dana motor', group: 'savings', essential: true, note: 'Penggantian motor keluarga' },
  { key: 'buffer', label: 'Cadangan tak terduga', group: 'buffer', essential: true, note: 'Ruang napas untuk biaya kecil yang luput' },
];

export const categoryByKey = Object.fromEntries(budgetCategories.map((category) => [category.key, category]));

export const archivedMonthlyTotals = [
  { month: '2026-06', income: 13_900_000, outflow: 12_820_000, closed: true },
  { month: '2026-07', income: 14_100_000, outflow: 13_080_000, closed: true },
  { month: '2026-08', income: 14_500_000, outflow: 13_420_000, closed: true },
  { month: '2026-09', income: 14_500_000, outflow: 12_960_000, closed: true },
];
