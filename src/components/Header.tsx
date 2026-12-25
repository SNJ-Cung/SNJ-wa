import { Download } from 'lucide-react';
import type { NavView } from '../types';

interface HeaderProps {
  appName: string;
  activeView: NavView;
  onSelectView: (view: NavView) => void;
  onDownloadZip: () => void;
  isDownloading: boolean;
}

const NAV_ITEMS: { id: NavView; label: string }[] = [
  { id: 'workspace', label: 'Workspace' },
  { id: 'preview', label: 'Pratinjau' },
  { id: 'config', label: 'Konfigurasi' },
  { id: 'source', label: 'Kode Sumber' },
  { id: 'guide', label: 'Panduan' },
];

export function Header({
  appName,
  activeView,
  onSelectView,
  onDownloadZip,
  isDownloading,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-[#E2E6EA] bg-[#FFFFFF]/95 backdrop-blur-sm dark:border-[#242B35] dark:bg-[#151A22]/95">
      <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-4 px-4 sm:gap-8 sm:px-6">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => onSelectView('workspace')}
          className="font-display shrink-0 whitespace-nowrap text-lg font-bold tracking-tight text-[#111820] transition-colors hover:text-[#0F7A53] dark:text-[#F1F5F9] dark:hover:text-[#22A06B]"
        >
          {appName || 'DuaWA'}
        </button>

        {/* Zone 2: Clean single-line text nav links */}
        <nav
          aria-label="Navigasi utama"
          className="hidden items-center gap-6 md:flex"
        >
          {NAV_ITEMS.map((item) => {
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectView(item.id)}
                className={`relative shrink-0 whitespace-nowrap py-1 text-sm font-medium transition-colors duration-150 ${
                  active
                    ? 'text-[#0F7A53] dark:text-[#22A06B]'
                    : 'text-[#4B5563] hover:text-[#111820] dark:text-[#9CA3AF] dark:hover:text-[#F1F5F9]'
                }`}
              >
                {item.label}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[17px] h-[2px] bg-[#0F7A53] dark:bg-[#22A06B]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary CTA */}
        <div className="flex shrink-0 items-center">
          <button
            type="button"
            onClick={onDownloadZip}
            disabled={isDownloading}
            className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-lg bg-[#0F7A53] px-4 py-2 text-xs font-semibold text-white transition-colors duration-150 hover:bg-[#0C6544] disabled:cursor-wait disabled:opacity-70 dark:bg-[#22A06B] dark:text-[#0B1210] dark:hover:bg-[#1E8E5F]"
          >
            <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{isDownloading ? 'Menyiapkan...' : 'Unduh Paket'}</span>
          </button>
        </div>
      </div>

      {/* Compact mobile navigation row */}
      <nav
        aria-label="Navigasi seluler"
        className="flex items-center gap-5 overflow-x-auto border-t border-[#E2E6EA] px-4 py-2 md:hidden dark:border-[#242B35]"
      >
        {NAV_ITEMS.map((item) => {
          const active = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectView(item.id)}
              className={`shrink-0 whitespace-nowrap pb-0.5 text-xs font-medium transition-colors ${
                active
                  ? 'border-b-2 border-[#0F7A53] text-[#0F7A53] dark:border-[#22A06B] dark:text-[#22A06B]'
                  : 'text-[#4B5563] dark:text-[#9CA3AF]'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
