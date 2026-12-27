import { useState } from 'react';
import {
  Bell,
  ChevronUp,
  Download,
  Monitor,
  Smartphone,
  Tablet,
  Wifi,
  Volume2,
  CheckCheck,
  Search,
  Layers,
  X,
} from 'lucide-react';
import type { AppConfig } from '../types';

interface InstallPreviewProps {
  config: AppConfig;
  isDownloading: boolean;
  onDownloadZip: () => void;
  onDownloadAndroidApk: () => void;
  onDownloadWindowsPc: () => void;
  onOpenWorkspace: () => void;
  onOpenConfig: () => void;
}

type PreviewPlatform = 'electron' | 'portable' | 'android';

const WALLPAPER_URL = '/src/assets/images/windows_desktop_wallpaper_1798217082358.jpg';

function AppBadgeIcon({ className = 'h-7 w-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 256 256" className={className} aria-hidden="true">
      <rect width="256" height="256" rx="56" fill="#0F7A53" />
      <rect
        x="52"
        y="52"
        width="102"
        height="102"
        rx="18"
        fill="none"
        stroke="#FFFFFF"
        strokeOpacity="0.45"
        strokeWidth="11"
      />
      <rect x="102" y="102" width="102" height="102" rx="18" fill="#FFFFFF" />
      <text
        x="153"
        y="174"
        textAnchor="middle"
        fill="#0F7A53"
        fontFamily="system-ui, -apple-system, sans-serif"
        fontSize="72"
        fontWeight="700"
      >
        2
      </text>
    </svg>
  );
}

interface MiniChatPaneProps {
  contactName: string;
  contactInitials: string;
  contactRole: string;
  avatarClass: string;
  incomingText: string;
  outgoingText: string;
  secondIncomingText: string;
  unreadOtherName: string;
  unreadOtherCount: number;
  time1: string;
  time2: string;
  compact?: boolean;
}

function MiniWhatsAppPane({
  contactName,
  contactInitials,
  contactRole,
  avatarClass,
  incomingText,
  outgoingText,
  secondIncomingText,
  unreadOtherName,
  unreadOtherCount,
  time1,
  time2,
  compact = false,
}: MiniChatPaneProps) {
  return (
    <div className="flex h-full min-h-0 flex-1 bg-white text-[#111820]">
      {/* Mini sidebar (hidden on very compact mobile frame) */}
      {!compact && (
        <div className="hidden w-[138px] shrink-0 flex-col border-r border-[#E6EAEE] bg-[#FFFFFF] sm:flex">
          <div className="border-b border-[#EEF1F4] p-2">
            <div className="flex items-center gap-1.5 rounded-md bg-[#F3F5F7] px-2 py-1 text-[10px] text-[#64748B]">
              <Search className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
              <span className="truncate">Cari chat...</span>
            </div>
          </div>
          <div className="bg-[#EEF6F2] px-2 py-2 border-b border-[#EEF1F4]">
            <div className="flex items-center gap-1.5">
              <div
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[9px] font-semibold ${avatarClass}`}
              >
                {contactInitials}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[10px] font-semibold text-[#111820]">
                  {contactName}
                </p>
                <p className="truncate text-[9px] text-[#475569]">{secondIncomingText}</p>
              </div>
            </div>
          </div>
          <div className="px-2 py-2 border-b border-[#EEF1F4]">
            <div className="flex items-center justify-between gap-1">
              <span className="truncate text-[10px] font-medium text-[#334155]">
                {unreadOtherName}
              </span>
              <span className="font-mono text-[9px] font-bold tabular-nums text-[#0F7A53]">
                ({unreadOtherCount})
              </span>
            </div>
            <p className="mt-0.5 truncate text-[9px] text-[#64748B]">
              Pesan baru masuk...
            </p>
          </div>
          <div className="px-2 py-2 opacity-75">
            <p className="truncate text-[10px] font-medium text-[#334155]">Dewi Lestari</p>
            <p className="mt-0.5 truncate text-[9px] text-[#64748B]">
              Mutasi bank cocok.
            </p>
          </div>
        </div>
      )}

      {/* Mini chat stream */}
      <div className="flex min-w-0 flex-1 flex-col bg-[#F1F4F2]">
        <div className="flex items-center gap-2 border-b border-[#E6EAEE] bg-[#FFFFFF] px-2.5 py-1.5">
          <div
            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[9px] font-semibold ${avatarClass}`}
          >
            {contactInitials}
          </div>
          <div className="min-w-0">
            <p className="truncate text-[11px] font-semibold text-[#111820]">
              {contactName}
            </p>
            <p className="truncate text-[9px] text-[#64748B]">{contactRole}</p>
          </div>
        </div>

        <div className="flex flex-1 flex-col justify-end gap-1.5 p-2.5">
          <div className="max-w-[88%] self-start rounded-lg border border-[#E2E6EA] bg-white px-2.5 py-1.5 text-[10px] leading-snug text-[#111820]">
            {incomingText}
            <div className="mt-0.5 text-right font-mono text-[8px] tabular-nums text-[#64748B]">
              {time1}
            </div>
          </div>
          <div className="max-w-[86%] self-end rounded-lg bg-[#DCF2E7] px-2.5 py-1.5 text-[10px] leading-snug text-[#0E291F]">
            {outgoingText}
            <div className="mt-0.5 flex items-center justify-end gap-1 font-mono text-[8px] tabular-nums text-[#2B634C]">
              <span>{time1}</span>
              <CheckCheck className="h-2.5 w-2.5 text-[#0F7A53]" aria-hidden="true" />
            </div>
          </div>
          <div className="max-w-[88%] self-start rounded-lg border border-[#E2E6EA] bg-white px-2.5 py-1.5 text-[10px] leading-snug text-[#111820]">
            {secondIncomingText}
            <div className="mt-0.5 text-right font-mono text-[8px] tabular-nums text-[#64748B]">
              {time2}
            </div>
          </div>
        </div>

        <div className="border-t border-[#E6EAEE] bg-white px-2.5 py-1.5">
          <div className="rounded-md border border-[#DCE1E7] bg-[#F8FAFB] px-2.5 py-1 text-[10px] text-[#64748B]">
            Ketik pesan untuk {contactName}...
          </div>
        </div>
      </div>
    </div>
  );
}

export function InstallPreview({
  config,
  isDownloading,
  onDownloadZip,
  onDownloadAndroidApk,
  onDownloadWindowsPc,
  onOpenWorkspace,
  onOpenConfig,
}: InstallPreviewProps) {
  const [platform, setPlatform] = useState<PreviewPlatform>('android');
  const [showTrayMenu, setShowTrayMenu] = useState(true);
  const [showToast, setShowToast] = useState(true);
  const [androidTab, setAndroidTab] = useState<1 | 2>(1);
  const [wallpaperFailed, setWallpaperFailed] = useState(false);

  const appName = config.appName.trim() || 'DuaWA';
  const splitGrid =
    config.splitRatio === '60-40'
      ? 'md:grid-cols-[3fr_2fr]'
      : config.splitRatio === '40-60'
      ? 'md:grid-cols-[2fr_3fr]'
      : 'md:grid-cols-2';

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-7 sm:px-6">
      {/* Header row */}
      <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl">
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#111820] text-balance sm:text-3xl dark:text-[#F1F5F9]">
            Pratinjau Tampilan Setelah Terpasang
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-[#4B5563] dark:text-[#9CA3AF]">
            Gambaran langsung bagaimana <strong>{appName}</strong> tampil di desktop
            Windows 11 maupun perangkat Android dengan pengaturan Anda saat ini (
            <span className="font-mono text-xs">{config.slot1Label}</span> dan{' '}
            <span className="font-mono text-xs">{config.slot2Label}</span> membuka
            chat berbeda sekaligus).
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenConfig}
            className="rounded-lg border border-[#E2E6EA] bg-[#FFFFFF] px-3.5 py-2 text-xs font-medium text-[#334155] transition-colors hover:bg-[#F8FAFB] dark:border-[#242B35] dark:bg-[#151A22] dark:text-[#CBD5E1] dark:hover:bg-[#1D2430]"
          >
            Ubah Label &amp; Rasio
          </button>
          <button
            type="button"
            onClick={onDownloadZip}
            disabled={isDownloading}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F7A53] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0C6544] disabled:opacity-70 dark:bg-[#22A06B] dark:text-[#0B1210]"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isDownloading ? 'Menyiapkan...' : 'Unduh Semua'}</span>
          </button>
        </div>
      </div>

      {/* Equal availability strip: Android & PC Windows */}
      <div className="mb-5 grid grid-cols-1 gap-3 md:grid-cols-2">
        <div className="flex flex-col justify-between gap-3 rounded-xl border border-[#E2E6EA] bg-[#FFFFFF] p-4 sm:flex-row sm:items-center dark:border-[#242B35] dark:bg-[#151A22]">
          <div className="flex min-w-0 items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#E9F5EF] text-[#0F7A53] dark:bg-[#132C22] dark:text-[#4ADE80]">
              <Smartphone className="h-4 w-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[#111820] dark:text-[#F1F5F9]">
                Tersedia untuk Android
              </p>
              <p className="mt-0.5 text-xs text-[#64748B] dark:text-[#94A3B8]">
                <span className="font-mono">DuaWA-debug.apk</span> · 2 profil terpisah, tampilan mobile, &amp; rilis{' '}
                <span className="font-mono">latest</span>.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setPlatform('android');
              onDownloadAndroidApk();
            }}
            disabled={isDownloading}
            className="shrink-0 rounded-lg border border-[#0F7A53] px-3 py-1.5 text-xs font-semibold text-[#0F7A53] transition-colors hover:bg-[#E9F5EF] disabled:opacity-70 dark:border-[#22A06B] dark:text-[#4ADE80] dark:hover:bg-[#132C22]"
          >
            Unduh Proyek APK
          </button>
        </div>

        <div className="flex flex-col justify-between gap-3 rounded-xl border border-[#E2E6EA] bg-[#FFFFFF] p-4 sm:flex-row sm:items-center dark:border-[#242B35] dark:bg-[#151A22]">
          <div className="flex min-w-0 items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#E9F5EF] text-[#0F7A53] dark:bg-[#132C22] dark:text-[#4ADE80]">
              <Monitor className="h-4 w-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[#111820] dark:text-[#F1F5F9]">
                Tersedia untuk PC Windows
              </p>
              <p className="mt-0.5 text-xs text-[#64748B] dark:text-[#94A3B8]">
                <span className="font-mono">DuaWA-Setup.exe</span> &amp;{' '}
                <span className="font-mono">Portable.exe</span> · System Tray &amp; rilis{' '}
                <span className="font-mono">latest</span>.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setPlatform('electron');
              onDownloadWindowsPc();
            }}
            disabled={isDownloading}
            className="shrink-0 rounded-lg border border-[#0F7A53] px-3 py-1.5 text-xs font-semibold text-[#0F7A53] transition-colors hover:bg-[#E9F5EF] disabled:opacity-70 dark:border-[#22A06B] dark:text-[#4ADE80] dark:hover:bg-[#132C22]"
          >
            Unduh Proyek PC
          </button>
        </div>
      </div>

      {/* Mode switcher */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div
          role="group"
          aria-label="Pilih platform pratinjau"
          className="inline-flex flex-wrap items-center gap-0.5 rounded-lg border border-[#E2E6EA] bg-[#FFFFFF] p-0.5 dark:border-[#242B35] dark:bg-[#151A22]"
        >
          <button
            type="button"
            onClick={() => setPlatform('electron')}
            className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors ${
              platform === 'electron'
                ? 'bg-[#0F7A53] text-white dark:bg-[#22A06B] dark:text-[#0B1210]'
                : 'text-[#4B5563] hover:text-[#111820] dark:text-[#9CA3AF] dark:hover:text-[#F1F5F9]'
            }`}
          >
            <Monitor className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Windows · Electron (.exe)</span>
          </button>
          <button
            type="button"
            onClick={() => setPlatform('portable')}
            className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors ${
              platform === 'portable'
                ? 'bg-[#0F7A53] text-white dark:bg-[#22A06B] dark:text-[#0B1210]'
                : 'text-[#4B5563] hover:text-[#111820] dark:text-[#9CA3AF] dark:hover:text-[#F1F5F9]'
            }`}
          >
            <Layers className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Windows · Portable (.bat)</span>
          </button>
          <button
            type="button"
            onClick={() => setPlatform('android')}
            className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors ${
              platform === 'android'
                ? 'bg-[#0F7A53] text-white dark:bg-[#22A06B] dark:text-[#0B1210]'
                : 'text-[#4B5563] hover:text-[#111820] dark:text-[#9CA3AF] dark:hover:text-[#F1F5F9]'
            }`}
          >
            <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Android (HP &amp; Tablet)</span>
          </button>
        </div>

        {platform !== 'android' && (
          <div className="flex items-center gap-2 text-xs">
            <button
              type="button"
              onClick={() => setShowToast((v) => !v)}
              className="rounded-lg border border-[#E2E6EA] bg-[#FFFFFF] px-3 py-1.5 font-medium text-[#334155] transition-colors hover:bg-[#F8FAFB] dark:border-[#242B35] dark:bg-[#151A22] dark:text-[#CBD5E1]"
            >
              {showToast ? 'Sembunyikan Notifikasi' : 'Tampilkan Notifikasi'}
            </button>
            {platform === 'electron' && (
              <button
                type="button"
                onClick={() => setShowTrayMenu((v) => !v)}
                className="rounded-lg border border-[#E2E6EA] bg-[#FFFFFF] px-3 py-1.5 font-medium text-[#334155] transition-colors hover:bg-[#F8FAFB] dark:border-[#242B35] dark:bg-[#151A22] dark:text-[#CBD5E1]"
              >
                {showTrayMenu ? 'Tutup Menu Tray' : 'Buka Menu Tray'}
              </button>
            )}
          </div>
        )}
      </div>

      {/* WINDOWS DESKTOP PREVIEW (ELECTRON & PORTABLE) */}
      {(platform === 'electron' || platform === 'portable') && (
        <div className="relative overflow-hidden rounded-2xl border border-[#CBD5E1] bg-gradient-to-br from-[#E2ECF5] via-[#EEF4F2] to-[#DCE8E4] shadow-[0_20px_50px_-20px_rgba(15,23,42,0.28)] dark:border-[#2B3544]">
          {/* Wallpaper */}
          {!wallpaperFailed && (
            <img
              src={WALLPAPER_URL}
              alt="Latar belakang desktop Windows 11"
              referrerPolicy="no-referrer"
              onError={() => setWallpaperFailed(true)}
              className="pointer-events-none absolute inset-0 h-full w-full object-cover"
            />
          )}

          {/* Desktop surface */}
          <div className="relative z-10 flex min-h-[540px] flex-col justify-between p-4 pb-0 sm:p-6 sm:pb-0">
            <div className="flex flex-1 gap-4">
              {/* Desktop shortcut icon */}
              <div className="hidden w-16 shrink-0 flex-col items-center gap-1 pt-1 lg:flex">
                <div className="flex flex-col items-center rounded-md p-1.5">
                  <AppBadgeIcon className="h-10 w-10 drop-shadow-sm" />
                  <span className="mt-1 text-center text-[11px] font-medium text-[#0F172A] drop-shadow-[0_1px_2px_rgba(255,255,255,0.9)]">
                    {appName}
                  </span>
                </div>
              </div>

              {/* Active Window(s) */}
              {platform === 'electron' ? (
                <div className="flex min-h-[450px] min-w-0 flex-1 flex-col overflow-hidden rounded-xl border border-[#C5CFD9] bg-[#FFFFFF] shadow-[0_22px_50px_-14px_rgba(15,23,42,0.32)]">
                  {/* Native Electron Title + Toolbar */}
                  <div className="flex items-center justify-between gap-2 border-b border-[#DCE2E8] bg-[#F3F5F7] px-3 py-1.5 text-[11px] text-[#334155]">
                    <div className="flex min-w-0 items-center gap-2">
                      <AppBadgeIcon className="h-4 w-4 shrink-0" />
                      <span className="truncate font-semibold text-[#111820]">
                        (3) {appName}
                      </span>
                      {config.phoneLabel && (
                        <span className="hidden font-mono text-[10px] text-[#64748B] sm:inline">
                          · {config.phoneLabel}
                        </span>
                      )}
                    </div>
                    <div className="flex shrink-0 items-center gap-3 text-[11px] text-[#475569]">
                      <span aria-hidden="true">—</span>
                      <span aria-hidden="true">□</span>
                      <span aria-hidden="true">×</span>
                    </div>
                  </div>

                  {/* Electron 42px lightweight toolbar */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E6EA] bg-[#FFFFFF] px-3 py-1.5 text-[11px]">
                    <div className="flex items-center gap-1 rounded-md bg-[#EEF1F4] p-0.5">
                      <span className="rounded bg-white px-2 py-0.5 font-semibold text-[#0F7A53] shadow-xs">
                        Berdampingan
                      </span>
                      <span className="px-2 py-0.5 text-[#334155]">
                        {config.slot1Label} <strong className="font-mono text-[#0F7A53]">(1)</strong>
                      </span>
                      <span className="hidden px-2 py-0.5 text-[#334155] sm:inline">
                        {config.slot2Label} <strong className="font-mono text-[#0F7A53]">(2)</strong>
                      </span>
                    </div>
                    <div className="hidden items-center gap-3 text-[#475569] md:flex">
                      <span>Suara 1</span>
                      <span>Suara 2</span>
                      <span>Notifikasi</span>
                      <span>Sematkan</span>
                      <span>Ke Tray</span>
                    </div>
                  </div>

                  {/* Side-by-side different chats */}
                  <div className={`grid min-h-0 flex-1 grid-cols-1 divide-y divide-[#DCE2E8] md:divide-x md:divide-y-0 ${splitGrid}`}>
                    <MiniWhatsAppPane
                      contactName="Andi Saputra"
                      contactInitials="AS"
                      contactRole="Pelanggan · Pesanan #408"
                      avatarClass="bg-emerald-100 text-emerald-800"
                      incomingText="Halo kak, stok ukuran L warna hitam masih ada?"
                      outgoingText="Masih ada 4 pcs kak, siap kirim hari ini."
                      secondIncomingText="Baik, saya ambil 2 pcs ya. Kirim ke Bandung."
                      unreadOtherName="Siti Rahma"
                      unreadOtherCount={1}
                      time1="09:12"
                      time2="09:14"
                    />
                    <MiniWhatsAppPane
                      contactName="Tim Operasional"
                      contactInitials="TO"
                      contactRole="Grup Internal · 6 anggota"
                      avatarClass="bg-slate-200 text-slate-800"
                      incomingText="Rekap resi pagi sudah diunggah di folder."
                      outgoingText="Oke, saya cek sambil balas chat pelanggan."
                      secondIncomingText="Ada 3 paket menunggu konfirmasi alamat."
                      unreadOtherName="Gudang Barat"
                      unreadOtherCount={2}
                      time1="08:50"
                      time2="08:52"
                    />
                  </div>
                </div>
              ) : (
                /* Portable Mode: 2 separate snapped app windows side-by-side */
                <div className={`grid min-h-[450px] min-w-0 flex-1 grid-cols-1 gap-2.5 ${splitGrid}`}>
                  <div className="flex flex-col overflow-hidden rounded-xl border border-[#C5CFD9] bg-white shadow-[0_18px_40px_-14px_rgba(15,23,42,0.28)]">
                    <div className="flex items-center justify-between border-b border-[#E2E6EA] bg-[#F3F5F7] px-3 py-1.5 text-[11px]">
                      <div className="flex min-w-0 items-center gap-1.5">
                        <span className="truncate font-semibold text-[#111820]">
                          WhatsApp — {config.slot1Label}
                        </span>
                        <span className="hidden font-mono text-[9px] text-[#64748B] xl:inline">
                          · Slot1
                        </span>
                      </div>
                      <span className="text-[#475569]">— □ ×</span>
                    </div>
                    <MiniWhatsAppPane
                      contactName="Andi Saputra"
                      contactInitials="AS"
                      contactRole="Pelanggan · Pesanan #408"
                      avatarClass="bg-emerald-100 text-emerald-800"
                      incomingText="Halo kak, stok ukuran L masih tersedia?"
                      outgoingText="Masih 4 pcs kak, siap kirim sebelum jam 15.00."
                      secondIncomingText="Saya ambil 2 pcs ya kak."
                      unreadOtherName="Siti Rahma"
                      unreadOtherCount={1}
                      time1="09:12"
                      time2="09:14"
                    />
                  </div>

                  <div className="flex flex-col overflow-hidden rounded-xl border border-[#C5CFD9] bg-white shadow-[0_18px_40px_-14px_rgba(15,23,42,0.28)]">
                    <div className="flex items-center justify-between border-b border-[#E2E6EA] bg-[#F3F5F7] px-3 py-1.5 text-[11px]">
                      <div className="flex min-w-0 items-center gap-1.5">
                        <span className="truncate font-semibold text-[#111820]">
                          WhatsApp — {config.slot2Label}
                        </span>
                        <span className="hidden font-mono text-[9px] text-[#64748B] xl:inline">
                          · Slot2
                        </span>
                      </div>
                      <span className="text-[#475569]">— □ ×</span>
                    </div>
                    <MiniWhatsAppPane
                      contactName="Tim Operasional"
                      contactInitials="TO"
                      contactRole="Grup Internal · 6 anggota"
                      avatarClass="bg-slate-200 text-slate-800"
                      incomingText="Resi pagi sudah siap diunggah."
                      outgoingText="Siap, saya pantau dari jendela kanan."
                      secondIncomingText="Pesanan #409 sudah masuk pengemasan."
                      unreadOtherName="Gudang Barat"
                      unreadOtherCount={2}
                      time1="08:50"
                      time2="08:54"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Floating System Tray popup menu (Electron only) */}
            {platform === 'electron' && showTrayMenu && (
              <div className="absolute right-24 bottom-14 z-20 hidden w-56 rounded-xl border border-[#D4DAE1] bg-[#FFFFFF]/95 p-1.5 text-xs text-[#111820] shadow-[0_14px_32px_-8px_rgba(15,23,42,0.26)] backdrop-blur-md sm:block">
                <div className="flex items-center justify-between px-2.5 py-1.5 text-[11px] font-semibold text-[#0F7A53]">
                  <span>Buka {appName}</span>
                  <button
                    type="button"
                    onClick={() => setShowTrayMenu(false)}
                    aria-label="Tutup menu tray"
                    className="text-[#64748B] hover:text-[#111820]"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
                <div className="my-1 border-t border-[#ECEFF2]" />
                <div className="space-y-0.5 text-[11px] text-[#334155]">
                  <p className="rounded px-2.5 py-1 hover:bg-[#F1F5F9]">Tampilkan Berdampingan</p>
                  <p className="rounded px-2.5 py-1 hover:bg-[#F1F5F9]">Fokus {config.slot1Label}</p>
                  <p className="rounded px-2.5 py-1 hover:bg-[#F1F5F9]">Fokus {config.slot2Label}</p>
                  <p className="rounded px-2.5 py-1 hover:bg-[#F1F5F9]">Mode Jangan Ganggu</p>
                </div>
                <div className="my-1 border-t border-[#ECEFF2]" />
                <p className="rounded px-2.5 py-1 text-[11px] text-[#DC2626] hover:bg-[#FEF2F2]">
                  Keluar Sepenuhnya
                </p>
              </div>
            )}

            {/* Floating Windows 11 native toast notification */}
            {showToast && (
              <div className="absolute right-4 bottom-14 z-30 w-[290px] rounded-xl border border-[#D4DAE1] bg-[#FFFFFF]/95 p-3 text-[#111820] shadow-[0_14px_34px_-10px_rgba(15,23,42,0.28)] backdrop-blur-md">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-start gap-2.5">
                    <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#E9F5EF] text-[#0F7A53]">
                      <Bell className="h-3.5 w-3.5" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-[10px] font-medium text-[#0F7A53]">
                        {config.slot2Label} · Baru saja
                      </p>
                      <p className="truncate text-xs font-semibold text-[#111820]">
                        Dewi Lestari
                      </p>
                      <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-[#475569]">
                        Pembayaran atas nama Budi Santoso sebesar Rp340.000 masuk.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowToast(false)}
                    aria-label="Tutup contoh toast"
                    className="shrink-0 text-[#64748B] hover:text-[#111820]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            )}

            {/* Simulated Windows 11 Taskbar */}
            <div className="-mx-4 mt-4 flex h-11 items-center justify-between border-t border-white/60 bg-[#F3F6FA]/85 px-4 text-[#1E293B] backdrop-blur-md sm:-mx-6">
              <div className="hidden w-24 text-[11px] text-[#475569] sm:block">28°C Cerah</div>
              <div className="mx-auto flex items-center gap-3">
                <div className="flex h-7 w-7 items-center justify-center rounded bg-[#2563EB]/15">
                  <div className="grid grid-cols-2 gap-0.5">
                    <span className="h-1.5 w-1.5 bg-[#0EA5E9]" />
                    <span className="h-1.5 w-1.5 bg-[#0EA5E9]" />
                    <span className="h-1.5 w-1.5 bg-[#0EA5E9]" />
                    <span className="h-1.5 w-1.5 bg-[#0EA5E9]" />
                  </div>
                </div>
                <div className="relative flex h-8 w-8 items-center justify-center rounded-md bg-white/90 shadow-xs ring-1 ring-[#0F7A53]/25">
                  <AppBadgeIcon className="h-5 w-5" />
                  <span className="absolute -bottom-0.5 h-0.5 w-3 rounded-full bg-[#0F7A53]" />
                </div>
                <div className="hidden h-7 w-7 rounded bg-[#334155]/10 sm:block" />
                <div className="hidden h-7 w-7 rounded bg-[#334155]/10 sm:block" />
              </div>
              <div className="flex items-center gap-2.5 text-[11px] text-[#334155]">
                <button
                  type="button"
                  onClick={() => platform === 'electron' && setShowTrayMenu((v) => !v)}
                  title="Ikon System Tray"
                  className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 hover:bg-white/70"
                >
                  <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                  <AppBadgeIcon className="h-3.5 w-3.5" />
                </button>
                <Wifi className="hidden h-3.5 w-3.5 sm:block" aria-hidden="true" />
                <Volume2 className="hidden h-3.5 w-3.5 sm:block" aria-hidden="true" />
                <span className="font-mono text-[10px] font-medium tabular-nums">
                  09:15
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ANDROID PHONE & TABLET PREVIEW */}
      {platform === 'android' && (
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[310px_minmax(0,1fr)]">
          {/* Phone mockup */}
          <div className="mx-auto w-full max-w-[300px]">
            <p className="mb-3 flex items-center justify-center gap-1.5 text-xs font-medium text-[#475569] dark:text-[#94A3B8]">
              <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
              <span>HP Android (Mode Tab Ringan)</span>
            </p>
            <div className="overflow-hidden rounded-[28px] border-[6px] border-[#1E242D] bg-[#FFFFFF] shadow-[0_18px_40px_-14px_rgba(15,23,42,0.3)] dark:border-[#334155]">
              {/* Status bar */}
              <div className="flex items-center justify-between bg-[#F8FAFB] px-4 py-1.5 text-[10px] font-medium text-[#111820]">
                <span className="font-mono tabular-nums">09:15</span>
                <div className="flex items-center gap-1.5">
                  <Wifi className="h-3 w-3" aria-hidden="true" />
                  <span className="font-mono tabular-nums">92%</span>
                </div>
              </div>

              {/* Heads-up Android notification banner */}
              <div className="mx-2 mt-1.5 rounded-xl border border-[#DCE2E8] bg-[#FFFFFF] p-2.5 shadow-sm">
                <div className="flex items-center gap-2">
                  <AppBadgeIcon className="h-6 w-6 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[10px] font-semibold text-[#0F7A53]">
                      {androidTab === 1 ? config.slot2Label : config.slot1Label} · Baru
                    </p>
                    <p className="truncate text-[10px] text-[#334155]">
                      {androidTab === 1
                        ? 'Tim Operasional: Pesanan #409 dikemas'
                        : 'Andi Saputra: Sudah saya transfer ya kak'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Android native tab toolbar */}
              <div className="mt-2 flex items-center gap-1.5 border-y border-[#E2E6EA] bg-[#FFFFFF] px-2 py-2">
                <button
                  type="button"
                  onClick={() => setAndroidTab(1)}
                  className={`flex-1 truncate rounded-md px-2 py-1.5 text-[10px] font-semibold transition-colors ${
                    androidTab === 1
                      ? 'bg-[#0F7A53] text-white'
                      : 'bg-[#EEF1F4] text-[#334155]'
                  }`}
                >
                  {config.slot1Label} (1)
                </button>
                <button
                  type="button"
                  onClick={() => setAndroidTab(2)}
                  className={`flex-1 truncate rounded-md px-2 py-1.5 text-[10px] font-semibold transition-colors ${
                    androidTab === 2
                      ? 'bg-[#0F7A53] text-white'
                      : 'bg-[#EEF1F4] text-[#334155]'
                  }`}
                >
                  {config.slot2Label} (2)
                </button>
              </div>

              {/* Active mobile pane */}
              <div className="h-[340px]">
                {androidTab === 1 ? (
                  <MiniWhatsAppPane
                    compact
                    contactName="Andi Saputra"
                    contactInitials="AS"
                    contactRole="Pelanggan · Pesanan #408"
                    avatarClass="bg-emerald-100 text-emerald-800"
                    incomingText="Halo kak, stok ukuran L warna hitam masih tersedia?"
                    outgoingText="Masih ada 4 pcs kak, siap kirim hari ini."
                    secondIncomingText="Baik, saya ambil 2 pcs ya."
                    unreadOtherName="Siti Rahma"
                    unreadOtherCount={1}
                    time1="09:12"
                    time2="09:14"
                  />
                ) : (
                  <MiniWhatsAppPane
                    compact
                    contactName="Tim Operasional"
                    contactInitials="TO"
                    contactRole="Grup Internal · 6 anggota"
                    avatarClass="bg-slate-200 text-slate-800"
                    incomingText="Rekap resi pagi sudah selesai diunggah."
                    outgoingText="Siap, saya cek sambil pantau pesanan."
                    secondIncomingText="Pesanan #409 menunggu kurir."
                    unreadOtherName="Gudang Barat"
                    unreadOtherCount={1}
                    time1="08:50"
                    time2="08:52"
                  />
                )}
              </div>

              {/* Quick reaction bar in APK (✅ ❌ first) */}
              <div className="flex items-center justify-around border-t border-[#E2E6EA] bg-[#FFFFFF] px-2 py-1.5 text-sm">
                <span>✅</span>
                <span>❌</span>
                <span>👍</span>
                <span>❤️</span>
                <span>😂</span>
                <span>🙏</span>
              </div>

              {/* Android gesture bar */}
              <div className="flex justify-center bg-white py-2">
                <span className="h-1 w-24 rounded-full bg-[#CBD5E1]" />
              </div>
            </div>
          </div>

          {/* Tablet Split-screen mockup */}
          <div>
            <p className="mb-3 flex items-center gap-1.5 text-xs font-medium text-[#475569] dark:text-[#94A3B8]">
              <Tablet className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Tablet Android (Mode Split Layar Penuh · Multi-Profile)</span>
            </p>
            <div className="overflow-hidden rounded-[22px] border-[8px] border-[#1E242D] bg-[#FFFFFF] shadow-[0_18px_40px_-14px_rgba(15,23,42,0.28)] dark:border-[#334155]">
              <div className="flex items-center justify-between border-b border-[#E2E6EA] bg-[#F8FAFB] px-4 py-1.5 text-[11px] text-[#111820]">
                <div className="flex items-center gap-2">
                  <AppBadgeIcon className="h-4 w-4" />
                  <span className="font-semibold">{appName}</span>
                  <span className="font-mono text-[10px] text-[#64748B]">
                    · wa_slot_1 &amp; wa_slot_2
                  </span>
                </div>
                <span className="font-mono text-[10px] tabular-nums text-[#475569]">
                  09:15 · 88%
                </span>
              </div>
              <div className="grid h-[410px] grid-cols-1 divide-y divide-[#DCE2E8] md:grid-cols-2 md:divide-x md:divide-y-0">
                <MiniWhatsAppPane
                  contactName="Andi Saputra"
                  contactInitials="AS"
                  contactRole="Pelanggan · Pesanan #408"
                  avatarClass="bg-emerald-100 text-emerald-800"
                  incomingText="Halo kak, apakah ukuran L warna hitam masih ada?"
                  outgoingText="Masih 4 pcs kak, siap kirim sebelum jam 15.00."
                  secondIncomingText="Baik, saya pesan 2 pcs ke Bandung."
                  unreadOtherName="Siti Rahma"
                  unreadOtherCount={1}
                  time1="09:12"
                  time2="09:14"
                />
                <MiniWhatsAppPane
                  contactName="Tim Operasional"
                  contactInitials="TO"
                  contactRole="Grup Internal · 6 anggota"
                  avatarClass="bg-slate-200 text-slate-800"
                  incomingText="Rekap resi pagi sudah diunggah di folder."
                  outgoingText="Terima kasih, saya konfirmasi ke pelanggan dulu."
                  secondIncomingText="Ada 3 paket menunggu cek alamat."
                  unreadOtherName="Gudang Barat"
                  unreadOtherCount={2}
                  time1="08:50"
                  time2="08:52"
                />
              </div>
              <div className="flex justify-center border-t border-[#ECEFF2] bg-white py-2">
                <span className="h-1 w-28 rounded-full bg-[#CBD5E1]" />
              </div>
            </div>

            <div className="mt-4 rounded-xl border border-[#E2E6EA] bg-[#FFFFFF] p-4 text-xs leading-relaxed text-[#4B5563] dark:border-[#242B35] dark:bg-[#151A22] dark:text-[#9CA3AF]">
              <p className="font-semibold text-[#111820] dark:text-[#F1F5F9]">
                Siap dibangun menjadi file <span className="font-mono">.apk</span>
              </p>
              <p className="mt-1">
                Lingkungan web ini tidak memiliki Android SDK untuk mengompilasi biner{' '}
                <span className="font-mono">.apk</span> secara langsung, tetapi tombol{' '}
                <strong>Unduh Proyek APK</strong> mengunduh proyek Android Studio
                lengkap (plus workflow GitHub Actions{' '}
                <span className="font-mono">build-apk.yml</span>) yang langsung
                menghasilkan <span className="font-mono">app-debug.apk</span> siap
                pasang dengan 2 profil WebView, notifikasi Android 13+, dan bar emot{' '}
                <span>✅ ❌</span>.
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={onDownloadAndroidApk}
                  disabled={isDownloading}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F7A53] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0C6544] disabled:opacity-70 dark:bg-[#22A06B] dark:text-[#0B1210]"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Unduh Proyek APK (.zip)</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenWorkspace}
                  className="font-medium text-[#0F7A53] underline-offset-4 hover:underline dark:text-[#22A06B]"
                >
                  Coba simulasi chat langsung
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* PC build info when viewing Windows preview */}
      {platform !== 'android' && (
        <div className="mt-4 rounded-xl border border-[#E2E6EA] bg-[#FFFFFF] p-4 text-xs leading-relaxed text-[#4B5563] dark:border-[#242B35] dark:bg-[#151A22] dark:text-[#9CA3AF]">
          <p className="font-semibold text-[#111820] dark:text-[#F1F5F9]">
            Aplikasi PC Windows siap dibangun otomatis ke <span className="font-mono">.exe</span>
          </p>
          <p className="mt-1">
            Folder <span className="font-mono">desktop/</span> dan workflow{' '}
            <span className="font-mono">.github/workflows/build-windows.yml</span> sudah
            tersedia untuk menghasilkan{' '}
            <span className="font-mono">DuaWA-Setup.exe</span> (installer) serta{' '}
            <span className="font-mono">DuaWA-Portable.exe</span> (tanpa instal) di rilis
            GitHub <span className="font-mono">latest</span> (satu tempat bersama{' '}
            <span className="font-mono">DuaWA-debug.apk</span>). Dilengkapi close-to-tray
            tanpa refresh, tombol reload tiap slot, pengatur rasio layar, shortcut{' '}
            <span className="font-mono">Ctrl+1/2/3</span>, dan notifikasi native Windows.
          </p>
        </div>
      )}

      {/* Quiet caption below preview */}
      <p className="mt-4 text-xs leading-relaxed text-[#64748B] dark:text-[#94A3B8]">
        Pratinjau visual di atas mengikuti nama aplikasi, label slot, dan rasio split
        dari tab Konfigurasi. Klik{' '}
        <button
          type="button"
          onClick={onOpenWorkspace}
          className="font-medium text-[#0F7A53] underline-offset-2 hover:underline dark:text-[#22A06B]"
        >
          Workspace
        </button>{' '}
        untuk mencoba kirim pesan, mencari chat berbeda, dan menguji notifikasi suara
        secara langsung.
      </p>
    </div>
  );
}
