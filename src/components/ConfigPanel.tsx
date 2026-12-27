import { Download, RotateCcw } from 'lucide-react';
import type { AppConfig, LayoutMode, PackageTarget, SplitRatio } from '../types';
import { generateFiles } from '../utils/generators';

interface ConfigPanelProps {
  config: AppConfig;
  isDownloading: boolean;
  onUpdate: (patch: Partial<AppConfig>) => void;
  onReset: () => void;
  onDownloadZip: () => void;
  onDownloadAndroidApk: () => void;
  onDownloadWindowsPc: () => void;
  onInspectCode: () => void;
}

interface ToggleRowProps {
  id: string;
  label: string;
  description: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

function ToggleRow({ id, label, description, checked, onChange }: ToggleRowProps) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-[#ECEFF2] py-3.5 last:border-b-0 dark:border-[#222933]">
      <label htmlFor={id} className="cursor-pointer">
        <span className="block text-sm font-medium text-[#111820] dark:text-[#F1F5F9]">
          {label}
        </span>
        <span className="mt-0.5 block text-xs leading-relaxed text-[#64748B] dark:text-[#94A3B8]">
          {description}
        </span>
      </label>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative mt-0.5 inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors duration-150 ${
          checked
            ? 'bg-[#0F7A53] dark:bg-[#22A06B]'
            : 'bg-[#CBD5E1] dark:bg-[#334155]'
        }`}
      >
        <span
          className={`inline-block h-4 w-4 rounded-full bg-white shadow-sm transition-transform duration-150 ${
            checked ? 'translate-x-6' : 'translate-x-1'
          }`}
        />
      </button>
    </div>
  );
}

export function ConfigPanel({
  config,
  isDownloading,
  onUpdate,
  onReset,
  onDownloadZip,
  onDownloadAndroidApk,
  onDownloadWindowsPc,
  onInspectCode,
}: ConfigPanelProps) {
  const generatedFiles = generateFiles(config);

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6">
      <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#111820] sm:text-3xl dark:text-[#F1F5F9]">
            Konfigurasi Paket Windows &amp; Android
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-[#4B5563] dark:text-[#9CA3AF]">
            Setiap perubahan di bawah langsung memperbarui skrip PowerShell Windows,
            konfigurasi Electron, proyek Kotlin Android, dan arsip <span className="font-mono">.zip</span>{' '}
            Anda secara real-time.
          </p>
        </div>
        <button
          type="button"
          onClick={onReset}
          className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-lg border border-[#E2E6EA] bg-[#FFFFFF] px-3.5 py-2 text-xs font-medium text-[#334155] transition-colors hover:bg-[#F8FAFB] sm:self-auto dark:border-[#242B35] dark:bg-[#151A22] dark:text-[#CBD5E1] dark:hover:bg-[#1D2430]"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Reset Bawaan</span>
        </button>
      </div>

      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
        {/* Left: Form controls */}
        <div className="space-y-8">
          {/* Section 1: Jenis Paket */}
          <section className="rounded-xl border border-[#E2E6EA] bg-[#FFFFFF] p-6 dark:border-[#242B35] dark:bg-[#151A22]">
            <h2 className="font-display text-base font-semibold text-[#111820] dark:text-[#F1F5F9]">
              01. Jenis Paket Aplikasi
            </h2>
            <p className="mt-1 text-xs text-[#64748B] dark:text-[#94A3B8]">
              Pilih format keluaran yang paling sesuai dengan kebutuhan perangkat Windows atau Android Anda.
            </p>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {(
                [
                  {
                    id: 'all' as PackageTarget,
                    title: 'Semua Platform',
                    meta: 'Windows + Android',
                    desc: 'Portable, Electron .exe, dan proyek APK Android sekaligus.',
                  },
                  {
                    id: 'portable' as PackageTarget,
                    title: 'Portable Ringan',
                    meta: 'Windows · Tanpa Node.js',
                    desc: 'Langsung jalan via Edge atau Chrome mode aplikasi.',
                  },
                  {
                    id: 'electron' as PackageTarget,
                    title: 'Desktop Electron',
                    meta: 'Windows · Siap build .exe',
                    desc: 'Satu jendela terpadu dengan System Tray Windows.',
                  },
                  {
                    id: 'android' as PackageTarget,
                    title: 'Android APK',
                    meta: 'Kotlin · Multi-Profile',
                    desc: 'Proyek Android Studio untuk build APK dengan 2 profil WebView.',
                  },
                ]
              ).map((opt) => {
                const active = config.packageTarget === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onUpdate({ packageTarget: opt.id })}
                    className={`rounded-lg border p-4 text-left transition-colors ${
                      active
                        ? 'border-[#0F7A53] bg-[#EEF6F2] dark:border-[#22A06B] dark:bg-[#142B22]'
                        : 'border-[#E2E6EA] bg-[#FAFBFB] hover:bg-[#F3F5F7] dark:border-[#242B35] dark:bg-[#10141B] dark:hover:bg-[#1A2029]'
                    }`}
                  >
                    <p className="text-sm font-semibold text-[#111820] dark:text-[#F1F5F9]">
                      {opt.title}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#0F7A53] dark:text-[#22A06B]">
                      {opt.meta}
                    </p>
                    <p className="mt-2 text-xs leading-relaxed text-[#4B5563] dark:text-[#94A3B8]">
                      {opt.desc}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Section 2: Identitas & Tata Letak */}
          <section className="rounded-xl border border-[#E2E6EA] bg-[#FFFFFF] p-6 dark:border-[#242B35] dark:bg-[#151A22]">
            <h2 className="font-display text-base font-semibold text-[#111820] dark:text-[#F1F5F9]">
              02. Identitas dan Tata Letak Awal
            </h2>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="cfg-app-name"
                  className="mb-1.5 block text-xs font-medium text-[#334155] dark:text-[#CBD5E1]"
                >
                  Nama Aplikasi
                </label>
                <input
                  id="cfg-app-name"
                  type="text"
                  value={config.appName}
                  onChange={(e) => onUpdate({ appName: e.target.value })}
                  className="w-full rounded-lg border border-[#D4DAE1] bg-[#FAFBFB] px-3 py-2 text-sm text-[#111820] focus:border-[#0F7A53] focus:bg-[#FFFFFF] focus:outline-none dark:border-[#2E3744] dark:bg-[#0E1116] dark:text-[#F1F5F9] dark:focus:border-[#22A06B]"
                />
              </div>
              <div>
                <label
                  htmlFor="cfg-phone-label"
                  className="mb-1.5 block text-xs font-medium text-[#334155] dark:text-[#CBD5E1]"
                >
                  Label Nomor (opsional)
                </label>
                <input
                  id="cfg-phone-label"
                  type="text"
                  value={config.phoneLabel}
                  onChange={(e) => onUpdate({ phoneLabel: e.target.value })}
                  placeholder="+62 812-••••-7890"
                  className="font-mono w-full rounded-lg border border-[#D4DAE1] bg-[#FAFBFB] px-3 py-2 text-sm tabular-nums text-[#111820] focus:border-[#0F7A53] focus:bg-[#FFFFFF] focus:outline-none dark:border-[#2E3744] dark:bg-[#0E1116] dark:text-[#F1F5F9] dark:focus:border-[#22A06B]"
                />
              </div>
              <div>
                <label
                  htmlFor="cfg-slot1"
                  className="mb-1.5 block text-xs font-medium text-[#334155] dark:text-[#CBD5E1]"
                >
                  Label Slot 1
                </label>
                <input
                  id="cfg-slot1"
                  type="text"
                  value={config.slot1Label}
                  onChange={(e) => onUpdate({ slot1Label: e.target.value })}
                  className="w-full rounded-lg border border-[#D4DAE1] bg-[#FAFBFB] px-3 py-2 text-sm text-[#111820] focus:border-[#0F7A53] focus:bg-[#FFFFFF] focus:outline-none dark:border-[#2E3744] dark:bg-[#0E1116] dark:text-[#F1F5F9] dark:focus:border-[#22A06B]"
                />
              </div>
              <div>
                <label
                  htmlFor="cfg-slot2"
                  className="mb-1.5 block text-xs font-medium text-[#334155] dark:text-[#CBD5E1]"
                >
                  Label Slot 2
                </label>
                <input
                  id="cfg-slot2"
                  type="text"
                  value={config.slot2Label}
                  onChange={(e) => onUpdate({ slot2Label: e.target.value })}
                  className="w-full rounded-lg border border-[#D4DAE1] bg-[#FAFBFB] px-3 py-2 text-sm text-[#111820] focus:border-[#0F7A53] focus:bg-[#FFFFFF] focus:outline-none dark:border-[#2E3744] dark:bg-[#0E1116] dark:text-[#F1F5F9] dark:focus:border-[#22A06B]"
                />
              </div>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label
                  htmlFor="cfg-layout"
                  className="mb-1.5 block text-xs font-medium text-[#334155] dark:text-[#CBD5E1]"
                >
                  Tata Letak Saat Dibuka
                </label>
                <select
                  id="cfg-layout"
                  value={config.defaultLayout}
                  onChange={(e) =>
                    onUpdate({ defaultLayout: e.target.value as LayoutMode })
                  }
                  className="w-full rounded-lg border border-[#D4DAE1] bg-[#FAFBFB] px-3 py-2 text-sm text-[#111820] focus:border-[#0F7A53] focus:outline-none dark:border-[#2E3744] dark:bg-[#0E1116] dark:text-[#F1F5F9]"
                >
                  <option value="split">Berdampingan</option>
                  <option value="slot1">Fokus Slot 1</option>
                  <option value="slot2">Fokus Slot 2</option>
                </select>
              </div>
              <div>
                <label
                  htmlFor="cfg-ratio"
                  className="mb-1.5 block text-xs font-medium text-[#334155] dark:text-[#CBD5E1]"
                >
                  Rasio Split Layar
                </label>
                <select
                  id="cfg-ratio"
                  value={config.splitRatio}
                  onChange={(e) =>
                    onUpdate({ splitRatio: e.target.value as SplitRatio })
                  }
                  className="font-mono w-full rounded-lg border border-[#D4DAE1] bg-[#FAFBFB] px-3 py-2 text-sm tabular-nums text-[#111820] focus:border-[#0F7A53] focus:outline-none dark:border-[#2E3744] dark:bg-[#0E1116] dark:text-[#F1F5F9]"
                >
                  <option value="50-50">50 / 50</option>
                  <option value="60-40">60 / 40</option>
                  <option value="40-60">40 / 60</option>
                </select>
              </div>
              <div>
                <label
                  htmlFor="cfg-browser"
                  className="mb-1.5 block text-xs font-medium text-[#334155] dark:text-[#CBD5E1]"
                >
                  Engine Mode Portable
                </label>
                <select
                  id="cfg-browser"
                  value={config.browserChoice}
                  onChange={(e) =>
                    onUpdate({
                      browserChoice: e.target.value as 'edge' | 'chrome',
                    })
                  }
                  className="w-full rounded-lg border border-[#D4DAE1] bg-[#FAFBFB] px-3 py-2 text-sm text-[#111820] focus:border-[#0F7A53] focus:outline-none dark:border-[#2E3744] dark:bg-[#0E1116] dark:text-[#F1F5F9]"
                >
                  <option value="edge">Microsoft Edge (Bawaan)</option>
                  <option value="chrome">Google Chrome</option>
                </select>
              </div>
            </div>

            <div className="mt-5">
              <div className="mb-1.5 flex items-center justify-between text-xs">
                <label
                  htmlFor="cfg-zoom"
                  className="font-medium text-[#334155] dark:text-[#CBD5E1]"
                >
                  Skala Zoom Antarmuka (Electron)
                </label>
                <span className="font-mono font-semibold tabular-nums text-[#0F7A53] dark:text-[#22A06B]">
                  {config.zoomPercent}%
                </span>
              </div>
              <input
                id="cfg-zoom"
                type="range"
                min={80}
                max={120}
                step={5}
                value={config.zoomPercent}
                onChange={(e) => onUpdate({ zoomPercent: Number(e.target.value) })}
                className="w-full accent-[#0F7A53]"
              />
            </div>
          </section>

          {/* Section 3: Notifikasi & Performa */}
          <section className="rounded-xl border border-[#E2E6EA] bg-[#FFFFFF] p-6 dark:border-[#242B35] dark:bg-[#151A22]">
            <h2 className="font-display text-base font-semibold text-[#111820] dark:text-[#F1F5F9]">
              03. Notifikasi Real-Time dan Performa Ringan
            </h2>
            <div className="mt-2">
              <ToggleRow
                id="cfg-notif"
                label="Notifikasi Native Windows"
                description="Tampilkan toast notifikasi Windows saat ada pesan baru dan kedipkan ikon taskbar."
                checked={config.enableNotifications}
                onChange={(val) => onUpdate({ enableNotifications: val })}
              />
              <ToggleRow
                id="cfg-sound"
                label="Bunyi Notifikasi"
                description="Putar bunyi peringatan sistem setiap kali pesan baru masuk."
                checked={config.enableSound}
                onChange={(val) => onUpdate({ enableSound: val })}
              />
              <ToggleRow
                id="cfg-tray"
                label="Perkecil ke System Tray saat Ditutup"
                description="Menjaga kedua sesi tetap hidup di latar belakang agar notifikasi tidak terlewat."
                checked={config.minimizeToTray}
                onChange={(val) => onUpdate({ minimizeToTray: val })}
              />
              <ToggleRow
                id="cfg-mem"
                label="Mode Hemat Memori"
                description="Membatasi alokasi heap JavaScript per sesi dan menidurkan rendering panel tersembunyi."
                checked={config.memorySaver}
                onChange={(val) => onUpdate({ memorySaver: val })}
              />
              <ToggleRow
                id="cfg-hw"
                label="Akselerasi Perangkat Keras (GPU)"
                description="Matikan jika PC lama mengalami flicker layar atau ingin beban GPU minimal."
                checked={config.hardwareAcceleration}
                onChange={(val) => onUpdate({ hardwareAcceleration: val })}
              />
              <ToggleRow
                id="cfg-ontop"
                label="Selalu di Atas (Always on Top)"
                description="Tampilkan jendela aplikasi tetap berada di atas jendela lain saat dibuka."
                checked={config.alwaysOnTop}
                onChange={(val) => onUpdate({ alwaysOnTop: val })}
              />
              <ToggleRow
                id="cfg-autostart"
                label="Jalankan Otomatis saat Windows Menyala"
                description="Membuka aplikasi di latar belakang setiap kali pengguna masuk ke Windows."
                checked={config.autoStartWindows}
                onChange={(val) => onUpdate({ autoStartWindows: val })}
              />
            </div>
          </section>
        </div>

        {/* Right: Live package summary */}
        <aside className="rounded-xl border border-[#E2E6EA] bg-[#FFFFFF] p-6 lg:sticky lg:top-20 dark:border-[#242B35] dark:bg-[#151A22]">
          <h2 className="font-display text-base font-semibold text-[#111820] dark:text-[#F1F5F9]">
            Ringkasan Paket
          </h2>
          <p className="mt-1 text-xs text-[#64748B] dark:text-[#94A3B8]">
            {generatedFiles.length} file siap pakai akan disertakan dalam arsip.
          </p>

          <dl className="mt-5 space-y-2.5 border-y border-[#ECEFF2] py-4 text-xs dark:border-[#222933]">
            <div className="flex items-center justify-between gap-2">
              <dt className="text-[#64748B] dark:text-[#94A3B8]">Nama Paket</dt>
              <dd className="font-medium text-[#111820] dark:text-[#F1F5F9]">
                {config.appName || 'DuaWA'}-
                {config.packageTarget === 'all'
                  ? 'Windows-Android'
                  : config.packageTarget === 'android'
                  ? 'Android'
                  : 'Windows'}
                .zip
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-[#64748B] dark:text-[#94A3B8]">Target</dt>
              <dd className="font-medium text-[#111820] dark:text-[#F1F5F9]">
                {config.packageTarget === 'all'
                  ? 'Windows + Android'
                  : config.packageTarget === 'both'
                  ? 'Portable + Electron'
                  : config.packageTarget === 'portable'
                  ? 'Portable Ringan'
                  : config.packageTarget === 'android'
                  ? 'Android (APK)'
                  : 'Electron (.exe)'}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-[#64748B] dark:text-[#94A3B8]">Tata Letak</dt>
              <dd className="font-mono font-medium tabular-nums text-[#111820] dark:text-[#F1F5F9]">
                {config.defaultLayout} · {config.splitRatio.replace('-', '/')}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-[#64748B] dark:text-[#94A3B8]">Zoom</dt>
              <dd className="font-mono font-medium tabular-nums text-[#111820] dark:text-[#F1F5F9]">
                {config.zoomPercent}%
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-[#64748B] dark:text-[#94A3B8]">Notifikasi Windows</dt>
              <dd className="font-medium text-[#111820] dark:text-[#F1F5F9]">
                {config.enableNotifications ? 'Aktif' : 'Nonaktif'}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-[#64748B] dark:text-[#94A3B8]">Hemat Memori</dt>
              <dd className="font-medium text-[#111820] dark:text-[#F1F5F9]">
                {config.memorySaver ? 'Aktif' : 'Nonaktif'}
              </dd>
            </div>
          </dl>

          <ul className="mt-4 max-h-48 space-y-1.5 overflow-y-auto text-xs thin-scroll">
            {generatedFiles.map((file) => (
              <li
                key={file.path}
                className="font-mono truncate text-[11px] text-[#475569] dark:text-[#94A3B8]"
              >
                {file.path}
              </li>
            ))}
          </ul>

          <div className="mt-6 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={onDownloadZip}
              disabled={isDownloading}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#0F7A53] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0C6544] disabled:opacity-70 dark:bg-[#22A06B] dark:text-[#0B1210]"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>
                {isDownloading ? 'Menyiapkan Arsip...' : 'Unduh Paket Kustom (.zip)'}
              </span>
            </button>
            <button
              type="button"
              onClick={onDownloadAndroidApk}
              disabled={isDownloading}
              className="w-full rounded-lg border border-[#0F7A53] bg-[#E9F5EF] px-4 py-2 text-xs font-semibold text-[#0F7A53] transition-colors hover:bg-[#DCF0E6] disabled:opacity-70 dark:border-[#22A06B] dark:bg-[#132C22] dark:text-[#4ADE80]"
            >
              Unduh Khusus Proyek Android (.apk)
            </button>
            <button
              type="button"
              onClick={onDownloadWindowsPc}
              disabled={isDownloading}
              className="w-full rounded-lg border border-[#0F7A53] bg-[#E9F5EF] px-4 py-2 text-xs font-semibold text-[#0F7A53] transition-colors hover:bg-[#DCF0E6] disabled:opacity-70 dark:border-[#22A06B] dark:bg-[#132C22] dark:text-[#4ADE80]"
            >
              Unduh Khusus Proyek PC Windows (.exe)
            </button>
            <button
              type="button"
              onClick={onInspectCode}
              className="w-full rounded-lg border border-[#E2E6EA] bg-[#FAFBFB] px-4 py-2 text-xs font-medium text-[#334155] transition-colors hover:bg-[#F1F5F9] dark:border-[#242B35] dark:bg-[#10141B] dark:text-[#CBD5E1] dark:hover:bg-[#1A2029]"
            >
              Lihat semua kode sumber
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
