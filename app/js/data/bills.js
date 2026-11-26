export const recurringBills = [
  { id: 'kpr', name: 'KPR BTN Cipete', payee: 'Bank BTN', amount: 2_800_000, dueDate: '2026-12-01', day: 1, category: 'housing', autopay: true, account: 'Rekening payroll Bagas' },
  { id: 'pln', name: 'PLN pascabayar', payee: 'PLN', amount: 470_000, dueDate: '2026-12-02', day: 2, category: 'utilities', autopay: false, account: 'Aplikasi PLN Mobile' },
  { id: 'arisan', name: 'Arisan RT Melati', payee: 'Ibu Ratna', amount: 500_000, dueDate: '2026-12-03', day: 3, category: 'arisan', autopay: false, account: 'Transfer bank' },
  { id: 'spp', name: 'SPP Sekolah Cendekia', payee: 'SD-SMP Cendekia', amount: 1_150_000, dueDate: '2026-12-05', day: 5, category: 'school', autopay: false, account: 'Virtual account sekolah' },
  { id: 'pdam', name: 'PDAM Jakarta', payee: 'PAM Jaya', amount: 148_000, dueDate: '2026-12-08', day: 8, category: 'utilities', autopay: false, account: 'Mobile banking' },
  { id: 'bpjs', name: 'BPJS Kesehatan keluarga', payee: 'BPJS Kesehatan', amount: 400_000, dueDate: '2026-12-10', day: 10, category: 'health', autopay: true, account: 'Autodebit Bank Jago' },
  { id: 'internet', name: 'Internet rumah', payee: 'IndiHome', amount: 349_000, dueDate: '2026-12-18', day: 18, category: 'utilities', autopay: true, account: 'Kartu debit Nadia' },
];

export const debts = [
  {
    id: 'kpr-house',
    name: 'KPR rumah Cipete',
    lender: 'Bank BTN',
    balance: 486_000_000,
    annualRate: 0.0725,
    monthlyPayment: 2_800_000,
    startMonth: '2022-09',
    asOf: '2026-11-26',
    collateral: 'Rumah tinggal keluarga',
    note: 'Suku bunga fixed contoh; jadwal bank asli dapat berbeda setelah masa fixed berakhir.',
  },
];

export const billMethodNotes = [
  'Hitung mundur memakai tanggal contoh 26 November 2026 agar buku demo stabil.',
  'Menandai tagihan lunas hanya mengubah catatan di browser ini; tidak membayar tagihan apa pun.',
];
