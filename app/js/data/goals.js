export const savingsGoals = [
  {
    key: 'emergencyFund',
    name: 'Dana darurat',
    target: 60_180_000,
    balance: 24_100_000,
    monthlyContribution: 1_000_000,
    dueMonth: '2029-10',
    priority: 1,
    why: 'Enam bulan biaya kebutuhan pokok Keluarga Prasetyo (Rp 10.030.000 per bulan).',
  },
  {
    key: 'schoolFund',
    name: 'Biaya semester anak',
    target: 6_000_000,
    balance: 4_200_000,
    monthlyContribution: 300_000,
    dueMonth: '2027-01',
    priority: 2,
    why: 'Uang pangkal kecil, buku semester, dan kegiatan sekolah yang datang di awal tahun.',
  },
  {
    key: 'mudikFund',
    name: 'Mudik & Lebaran',
    target: 4_500_000,
    balance: 2_450_000,
    monthlyContribution: 350_000,
    dueMonth: '2027-02',
    priority: 3,
    why: 'Tiket perjalanan, amplop keluarga, dan oleh-oleh tanpa memakai utang.',
  },
  {
    key: 'motorFund',
    name: 'Motor cadangan',
    target: 8_000_000,
    balance: 3_150_000,
    monthlyContribution: 350_000,
    dueMonth: '2028-02',
    priority: 4,
    why: 'DP motor bekas berkualitas atau dana servis besar agar transportasi kerja aman.',
  },
];

export const goalMethodNotes = [
  'Tanggal selesai diproyeksikan dari sisa target dibagi kontribusi bulanan yang sedang dipilih.',
  'Bila tanggal target lebih cepat dari proyeksi, SAKU menampilkan kekurangan bulanan yang harus ditutup.',
];
