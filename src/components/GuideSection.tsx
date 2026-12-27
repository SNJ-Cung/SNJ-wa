import { useState } from 'react';
import { ChevronDown, Download } from 'lucide-react';

interface GuideSectionProps {
  appName: string;
  onDownloadZip: () => void;
  isDownloading: boolean;
}

const FAQS = [
  {
    q: 'Apakah aman membuka 2 WhatsApp dengan nomor yang sama?',
    a: 'Ya. Pendekatan ini memakai fitur resmi Perangkat Tertaut (Linked Devices) dari WhatsApp Web tanpa memodifikasi protokol, bot, atau skrip otomatisasi. Satu nomor mendukung hingga 4 perangkat tertaut aktif secara bersamaan.',
  },
  {
    q: 'Mengapa tidak bisa memakai 2 tab biasa dalam 1 jendela browser?',
    a: 'Dalam satu profil browser, kedua tab berbagi penyimpanan sesi (cookies/IndexedDB) yang sama. Saat tab kedua dibuka, WhatsApp Web akan mendeteksi duplikasi tab dan meminta Anda memilih satu saja. Karena itu DuaWA memisahkan direktori profil (Slot1/Slot2 atau partisi persist:wa-slot-1/2).',
  },
  {
    q: 'Mana yang lebih ringan: mode Portable atau Electron?',
    a: 'Mode Portable (.bat + PowerShell) jauh lebih ringan di ruang disk karena langsung memanfaatkan Microsoft Edge atau Chrome bawaan Windows tanpa membawa runtime Chromium tambahan. Mode Electron lebih rapi karena menggabungkan kedua sesi ke dalam satu jendela tunggal lengkap dengan System Tray.',
  },
  {
    q: 'Bagaimana cara menjalankan 2 WhatsApp dengan nomor yang sama di HP Android?',
    a: 'Paling cepat dan resmi: aktifkan fitur Dual Messenger / Dual Apps / Klon Aplikasi bawaan HP Android Anda, lalu pada WhatsApp kedua pilih "Tautkan sebagai perangkat pendamping" dan pindai QR dari HP utama. Anda juga bisa membuka proyek Kotlin di folder android/ untuk membangun APK sendiri.',
  },
  {
    q: 'Bagaimana cara memastikan notifikasi tetap muncul real-time di Windows 11?',
    a: 'Izinkan notifikasi saat WhatsApp Web pertama kali meminta izin, aktifkan opsi Notifikasi untuk Microsoft Edge/Chrome atau DuaWA di Pengaturan Windows > Sistem > Notifikasi, serta hindari mode Focus Assist / Do Not Disturb ketika jam kerja.',
  },
];

export function GuideSection({
  appName,
  onDownloadZip,
  isDownloading,
}: GuideSectionProps) {
  const [openFaq, setOpenFaq] = useState<number>(0);

  return (
    <div className="mx-auto max-w-[1160px] px-4 py-8 sm:px-6">
      <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl">
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#111820] sm:text-3xl dark:text-[#F1F5F9]">
            Cara Kerja dan Panduan Windows &amp; Android
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-[#4B5563] dark:text-[#9CA3AF]">
            Langkah singkat menautkan 1 nomor WhatsApp ke 2 sesi terpisah di
            Windows 10/11 maupun perangkat Android.
          </p>
        </div>
        <button
          type="button"
          onClick={onDownloadZip}
          disabled={isDownloading}
          className="inline-flex shrink-0 items-center gap-2 self-start rounded-lg bg-[#0F7A53] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0C6544] sm:self-auto dark:bg-[#22A06B] dark:text-[#0B1210]"
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{isDownloading ? 'Menyiapkan...' : 'Unduh Paket'}</span>
        </button>
      </div>

      {/* Architecture schematic SVG */}
      <section className="mb-10 rounded-xl border border-[#E2E6EA] bg-[#FFFFFF] p-6 sm:p-8 dark:border-[#242B35] dark:bg-[#151A22]">
        <h2 className="font-display text-base font-semibold text-[#111820] dark:text-[#F1F5F9]">
          Arsitektur Isolasi Sesi
        </h2>
        <p className="mt-1 text-xs text-[#64748B] dark:text-[#94A3B8]">
          Satu nomor di ponsel terhubung ke dua penyimpanan sesi independen di PC
          Windows sehingga tidak saling keluar (logout).
        </p>

        <div className="mt-6 overflow-x-auto">
          <svg
            viewBox="0 0 820 200"
            className="mx-auto h-auto w-full min-w-[600px] max-w-[820px]"
            role="img"
            aria-label="Diagram 1 nomor WhatsApp terhubung ke 2 sesi Windows terpisah"
          >
            {/* Phone Node */}
            <rect
              x="16"
              y="56"
              width="190"
              height="88"
              rx="10"
              className="fill-[#FAFBFB] stroke-[#CBD5E1] dark:fill-[#10141B] dark:stroke-[#2E3744]"
              strokeWidth="1.5"
            />
            <text
              x="111"
              y="92"
              textAnchor="middle"
              className="fill-[#111820] text-[13px] font-semibold dark:fill-[#F1F5F9]"
            >
              1 HP Utama
            </text>
            <text
              x="111"
              y="113"
              textAnchor="middle"
              className="fill-[#64748B] text-[11px] dark:fill-[#94A3B8]"
            >
              Nomor WhatsApp Sama
            </text>

            {/* Center Node */}
            <line
              x1="206"
              y1="100"
              x2="288"
              y2="100"
              stroke="#0F7A53"
              strokeWidth="1.75"
              strokeDasharray="4 4"
            />
            <rect
              x="288"
              y="60"
              width="196"
              height="80"
              rx="10"
              className="fill-[#E9F5EF] stroke-[#0F7A53] dark:fill-[#132C22] dark:stroke-[#22A06B]"
              strokeWidth="1.5"
            />
            <text
              x="386"
              y="94"
              textAnchor="middle"
              className="fill-[#0F7A53] text-[13px] font-semibold dark:fill-[#4ADE80]"
            >
              Perangkat Tertaut
            </text>
            <text
              x="386"
              y="114"
              textAnchor="middle"
              className="fill-[#2B634C] text-[11px] dark:fill-[#86C9AA]"
            >
              Maks. 4 sesi aktif resmi
            </text>

            {/* Split Connectors */}
            <path
              d="M484 86 L552 86 L552 46 L592 46"
              fill="none"
              stroke="#0F7A53"
              strokeWidth="1.75"
            />
            <path
              d="M484 114 L552 114 L552 154 L592 154"
              fill="none"
              stroke="#0F7A53"
              strokeWidth="1.75"
            />

            {/* Slot 1 Node */}
            <rect
              x="592"
              y="12"
              width="212"
              height="68"
              rx="10"
              className="fill-[#FAFBFB] stroke-[#CBD5E1] dark:fill-[#10141B] dark:stroke-[#2E3744]"
              strokeWidth="1.5"
            />
            <text
              x="698"
              y="40"
              textAnchor="middle"
              className="fill-[#111820] text-[13px] font-semibold dark:fill-[#F1F5F9]"
            >
              Slot 1 · Utama
            </text>
            <text
              x="698"
              y="60"
              textAnchor="middle"
              className="fill-[#64748B] font-mono text-[10.5px] dark:fill-[#94A3B8]"
            >
              persist:wa-slot-1
            </text>

            {/* Slot 2 Node */}
            <rect
              x="592"
              y="120"
              width="212"
              height="68"
              rx="10"
              className="fill-[#FAFBFB] stroke-[#CBD5E1] dark:fill-[#10141B] dark:stroke-[#2E3744]"
              strokeWidth="1.5"
            />
            <text
              x="698"
              y="148"
              textAnchor="middle"
              className="fill-[#111820] text-[13px] font-semibold dark:fill-[#F1F5F9]"
            >
              Slot 2 · Cadangan
            </text>
            <text
              x="698"
              y="168"
              textAnchor="middle"
              className="fill-[#64748B] font-mono text-[10.5px] dark:fill-[#94A3B8]"
            >
              persist:wa-slot-2
            </text>
          </svg>
        </div>
      </section>

      {/* 4 Step Walkthrough */}
      <section className="mb-10">
        <h2 className="font-display mb-4 text-lg font-semibold text-[#111820] dark:text-[#F1F5F9]">
          Langkah Penautan di Windows
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {[
            {
              step: '01. Ekstrak Paket Unduhan',
              desc: `Unduh ${appName}-Windows.zip lalu ekstrak seluruh isinya ke folder permanen di PC Anda (misalnya D:\\${appName}).`,
            },
            {
              step: '02. Jalankan Mode Pilihan',
              desc: 'Untuk langsung pakai tanpa instalasi, klik dua kali portable/Buka-DuaWA.bat. Untuk file .exe dengan System Tray, unduh DuaWA-Setup.exe / DuaWA-Portable.exe dari GitHub Releases (latest) bersama APK Android, atau jalankan desktop/build-exe.bat.',
            },
            {
              step: '03. Pindai QR di Slot 1 & Slot 2',
              desc: 'Pada ponsel utama buka WhatsApp > Perangkat tertaut > Tautkan perangkat. Pindai kode QR pada jendela pertama, lalu ulangi proses untuk jendela kedua.',
            },
            {
              step: '04. Aktifkan Notifikasi Windows',
              desc: 'Klik Izinkan (Allow) saat browser meminta izin notifikasi. Kedua sesi otomatis tersinkronisasi dan mengirim toast real-time saat ada pesan masuk.',
            },
          ].map((item) => (
            <div
              key={item.step}
              className="rounded-xl border border-[#E2E6EA] bg-[#FFFFFF] p-5 dark:border-[#242B35] dark:bg-[#151A22]"
            >
              <h3 className="font-display text-sm font-semibold text-[#111820] dark:text-[#F1F5F9]">
                {item.step}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[#4B5563] dark:text-[#9CA3AF]">
                {item.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Android Options */}
      <section className="mb-10">
        <h2 className="font-display mb-4 text-lg font-semibold text-[#111820] dark:text-[#F1F5F9]">
          3 Cara Menjalankan di Android
        </h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {[
            {
              title: '1. Dual Messenger + Companion Mode',
              meta: 'Resmi · Paling Ringan',
              desc: 'Aktifkan fitur Klon Aplikasi bawaan (Samsung, Xiaomi, Oppo, Vivo, Realme). Pada WhatsApp kedua, ketuk menu titik tiga lalu pilih "Tautkan sebagai perangkat pendamping" dan pindai QR dari nomor utama.',
            },
            {
              title: '2. Dua Browser Berbeda',
              meta: 'Tanpa Instal Aplikasi Baru',
              desc: 'Buka web.whatsapp.com (centang Situs Desktop) di Google Chrome untuk Slot 1, lalu buka di Edge, Firefox, atau Brave untuk Slot 2 agar cookie dan notifikasi terpisah.',
            },
            {
              title: '3. Build APK dari Proyek Kotlin',
              meta: 'Tersedia di folder android/',
              desc: 'Buka folder android/ hasil unduhan di Android Studio lalu klik Build > Build APK(s). Menggunakan AndroidX WebKit Multi-Profile (wa_slot_1 & wa_slot_2) dengan notifikasi native Android 13+.',
            },
          ].map((item) => (
            <div
              key={item.title}
              className="rounded-xl border border-[#E2E6EA] bg-[#FFFFFF] p-5 dark:border-[#242B35] dark:bg-[#151A22]"
            >
              <h3 className="font-display text-sm font-semibold text-[#111820] dark:text-[#F1F5F9]">
                {item.title}
              </h3>
              <p className="mt-0.5 text-[11px] font-medium text-[#0F7A53] dark:text-[#22A06B]">
                {item.meta}
              </p>
              <p className="mt-2 text-sm leading-relaxed text-[#4B5563] dark:text-[#9CA3AF]">
                {item.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Comparison Table */}
      <section className="mb-10">
        <h2 className="font-display mb-4 text-lg font-semibold text-[#111820] dark:text-[#F1F5F9]">
          Perbandingan Pendekatan
        </h2>
        <div className="overflow-x-auto rounded-xl border border-[#E2E6EA] bg-[#FFFFFF] dark:border-[#242B35] dark:bg-[#151A22]">
          <table className="w-full min-w-[640px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#E2E6EA] bg-[#F8FAFB] text-xs font-semibold text-[#475569] dark:border-[#242B35] dark:bg-[#10141B] dark:text-[#94A3B8]">
                <th className="px-4 py-3">Aspek</th>
                <th className="px-4 py-3">Portable (.bat / .ps1)</th>
                <th className="px-4 py-3">Electron (.exe)</th>
                <th className="px-4 py-3">2 Tab Browser Biasa</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ECEFF2] text-xs dark:divide-[#222933]">
              <tr className="hover:bg-[#FAFBFB] dark:hover:bg-[#1A2029]">
                <td className="px-4 py-3 font-medium text-[#111820] dark:text-[#F1F5F9]">
                  Isolasi 2 sesi dengan 1 nomor
                </td>
                <td className="px-4 py-3 text-[#0F7A53] dark:text-[#22A06B]">
                  Didukung penuh
                </td>
                <td className="px-4 py-3 text-[#0F7A53] dark:text-[#22A06B]">
                  Didukung penuh
                </td>
                <td className="px-4 py-3 text-[#DC2626] dark:text-[#F87171]">
                  Saling bentrok
                </td>
              </tr>
              <tr className="hover:bg-[#FAFBFB] dark:hover:bg-[#1A2029]">
                <td className="px-4 py-3 font-medium text-[#111820] dark:text-[#F1F5F9]">
                  Ukuran paket di disk
                </td>
                <td className="font-mono px-4 py-3 tabular-nums text-[#334155] dark:text-[#CBD5E1]">
                  &lt; 20 KB
                </td>
                <td className="font-mono px-4 py-3 tabular-nums text-[#334155] dark:text-[#CBD5E1]">
                  ~90–110 MB (setelah build)
                </td>
                <td className="font-mono px-4 py-3 tabular-nums text-[#334155] dark:text-[#CBD5E1]">
                  0 KB
                </td>
              </tr>
              <tr className="hover:bg-[#FAFBFB] dark:hover:bg-[#1A2029]">
                <td className="px-4 py-3 font-medium text-[#111820] dark:text-[#F1F5F9]">
                  Butuh instalasi tambahan
                </td>
                <td className="px-4 py-3 text-[#334155] dark:text-[#CBD5E1]">
                  Tidak (pakai Edge/Chrome)
                </td>
                <td className="px-4 py-3 text-[#334155] dark:text-[#CBD5E1]">
                  Node.js hanya saat build
                </td>
                <td className="px-4 py-3 text-[#334155] dark:text-[#CBD5E1]">
                  Tidak
                </td>
              </tr>
              <tr className="hover:bg-[#FAFBFB] dark:hover:bg-[#1A2029]">
                <td className="px-4 py-3 font-medium text-[#111820] dark:text-[#F1F5F9]">
                  Notifikasi Windows real-time
                </td>
                <td className="px-4 py-3 text-[#0F7A53] dark:text-[#22A06B]">
                  Ya (Action Center)
                </td>
                <td className="px-4 py-3 text-[#0F7A53] dark:text-[#22A06B]">
                  Ya + System Tray &amp; badge
                </td>
                <td className="px-4 py-3 text-[#64748B] dark:text-[#94A3B8]">
                  Terbatas 1 sesi aktif
                </td>
              </tr>
              <tr className="hover:bg-[#FAFBFB] dark:hover:bg-[#1A2029]">
                <td className="px-4 py-3 font-medium text-[#111820] dark:text-[#F1F5F9]">
                  Satu jendela terpadu &amp; Always on Top
                </td>
                <td className="px-4 py-3 text-[#64748B] dark:text-[#94A3B8]">
                  2 jendela auto-tile
                </td>
                <td className="px-4 py-3 text-[#0F7A53] dark:text-[#22A06B]">
                  Ya, lengkap dengan pin
                </td>
                <td className="px-4 py-3 text-[#64748B] dark:text-[#94A3B8]">
                  Tidak
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* FAQ Accordion */}
      <section>
        <h2 className="font-display mb-4 text-lg font-semibold text-[#111820] dark:text-[#F1F5F9]">
          Pertanyaan Umum
        </h2>
        <div className="divide-y divide-[#E2E6EA] overflow-hidden rounded-xl border border-[#E2E6EA] bg-[#FFFFFF] dark:divide-[#242B35] dark:border-[#242B35] dark:bg-[#151A22]">
          {FAQS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={item.q}>
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                  aria-expanded={isOpen}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-medium text-[#111820] transition-colors hover:bg-[#FAFBFB] dark:text-[#F1F5F9] dark:hover:bg-[#1A2029]"
                >
                  <span>{item.q}</span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-[#64748B] transition-transform duration-150 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>
                {isOpen && (
                  <div className="px-5 pb-4 text-sm leading-relaxed text-[#4B5563] dark:text-[#9CA3AF]">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
