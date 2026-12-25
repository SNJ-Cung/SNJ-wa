import type { ChatThread } from '../types';

export const INITIAL_THREADS: ChatThread[] = [
  {
    id: 'pelanggan-andi',
    name: 'Andi Saputra',
    initials: 'AS',
    role: 'Pelanggan · Pesanan #408',
    avatarBg: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300',
    lastTime: '09:14',
    unreadSlot1: 1,
    unreadSlot2: 0,
    messages: [
      {
        id: 'm1',
        sender: 'in',
        text: 'Halo kak, apakah stok ukuran L warna hitam masih tersedia untuk dikirim hari ini?',
        timestamp: '09:12',
      },
      {
        id: 'm2',
        sender: 'out',
        text: 'Halo Kak Andi, masih tersedia 4 pcs. Bisa langsung diproses sebelum jam 15.00.',
        timestamp: '09:13',
        originSlot: 1,
        status: 'read',
        reactions: [{ emoji: '👍', count: 1, mine: false }],
      },
      {
        id: 'm3',
        sender: 'in',
        text: 'Baik, saya ambil 2 pcs ya. Tolong kirimkan total ongkir ke Bandung.',
        timestamp: '09:14',
      },
    ],
  },
  {
    id: 'tim-operasional',
    name: 'Tim Operasional',
    initials: 'TO',
    role: 'Grup Internal · 6 anggota',
    avatarBg: 'bg-slate-200 text-slate-800 dark:bg-slate-800 dark:text-slate-200',
    lastTime: '08:52',
    unreadSlot1: 0,
    unreadSlot2: 2,
    messages: [
      {
        id: 'm4',
        sender: 'in',
        text: 'Rekap resi sesi pagi sudah diunggah. Ada 3 paket perlu konfirmasi alamat.',
        timestamp: '08:49',
        reactions: [{ emoji: '🙏', count: 1, mine: true }],
      },
      {
        id: 'm5',
        sender: 'in',
        text: 'Mohon bantu cek dari slot cadangan supaya tidak menumpuk di chat masuk.',
        timestamp: '08:52',
      },
    ],
  },
  {
    id: 'vendor-kirim',
    name: 'Kurir & Logistik',
    initials: 'KL',
    role: 'Ekspedisi · Pick-up',
    avatarBg: 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300',
    lastTime: '08:30',
    unreadSlot1: 0,
    unreadSlot2: 0,
    messages: [
      {
        id: 'm6',
        sender: 'in',
        text: 'Armada pick-up dijadwalkan tiba sekitar pukul 13.30 di gudang utama.',
        timestamp: '08:28',
      },
      {
        id: 'm7',
        sender: 'out',
        text: 'Siap Pak, paket kami siapkan sebelum jam 13.00.',
        timestamp: '08:30',
        originSlot: 2,
        status: 'delivered',
      },
    ],
  },
  {
    id: 'dewi-lestari',
    name: 'Dewi Lestari',
    initials: 'DL',
    role: 'Admin Pembayaran',
    avatarBg: 'bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300',
    lastTime: 'Kemarin',
    unreadSlot1: 0,
    unreadSlot2: 0,
    messages: [
      {
        id: 'm8',
        sender: 'in',
        text: 'Mutasi bank sudah dicocokkan semua untuk transaksi tanggal kemarin.',
        timestamp: '17:40',
      },
    ],
  },
  {
    id: 'siti-rahma',
    name: 'Siti Rahma',
    initials: 'SR',
    role: 'Pelanggan · Tanya Produk',
    avatarBg: 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300',
    lastTime: '08:15',
    unreadSlot1: 1,
    unreadSlot2: 0,
    messages: [
      {
        id: 'm9',
        sender: 'in',
        text: 'Selamat pagi kak, apakah paket bundling warna sage masih promo sampai minggu ini?',
        timestamp: '08:15',
      },
    ],
  },
  {
    id: 'gudang-barat',
    name: 'Gudang Barat',
    initials: 'GB',
    role: 'Grup Stok · 4 anggota',
    avatarBg: 'bg-teal-100 text-teal-800 dark:bg-teal-950/60 dark:text-teal-300',
    lastTime: 'Kemarin',
    unreadSlot1: 0,
    unreadSlot2: 1,
    messages: [
      {
        id: 'm10',
        sender: 'in',
        text: 'Stok masuk 120 pcs ukuran M dan L sudah selesai dicek dan masuk rak B2.',
        timestamp: '16:20',
      },
    ],
  },
];

export const SIMULATED_INCOMING_SAMPLES = [
  {
    threadId: 'pelanggan-andi',
    senderName: 'Andi Saputra',
    text: 'Sudah saya transfer ya kak, bukti pembayarannya saya lampirkan sebentar lagi.',
  },
  {
    threadId: 'tim-operasional',
    senderName: 'Tim Operasional',
    text: 'Pesanan #409 baru masuk dan sudah dikemas, siap menunggu kurir.',
  },
  {
    threadId: 'vendor-kirim',
    senderName: 'Kurir & Logistik',
    text: 'Driver sudah dekat lokasi, sekitar 10 menit lagi tiba di depan gudang.',
  },
  {
    threadId: 'dewi-lestari',
    senderName: 'Dewi Lestari',
    text: 'Ada pembayaran masuk atas nama Budi Santoso sebesar Rp340.000, mohon konfirmasi pesanan.',
  },
  {
    threadId: 'siti-rahma',
    senderName: 'Siti Rahma',
    text: 'Kalau saya pesan 3 paket sekarang, bisa dikirim via instan hari ini kak?',
  },
  {
    threadId: 'gudang-barat',
    senderName: 'Gudang Barat',
    text: 'Pengiriman tambahan untuk stok ukuran XL dijadwalkan tiba besok pagi pukul 09.00.',
  },
];
