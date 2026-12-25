import { useEffect, useState } from 'react';
import { Smartphone, WifiOff } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export function PWAInstallButton() {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  useEffect(() => {
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    setIsInstalled(isStandalone);

    const ua = window.navigator.userAgent.toLowerCase();
    setIsIOS(/iphone|ipad|ipod/.test(ua));

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  if (isInstalled) return null;

  if (deferredPrompt) {
    const handleInstall = async () => {
      await deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setIsInstalled(true);
        setDeferredPrompt(null);
      }
    };

    return (
      <button
        type="button"
        onClick={handleInstall}
        className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#E2E6EA] bg-[#FFFFFF] px-3 py-1.5 text-xs font-medium text-[#111820] transition-colors hover:bg-[#F8FAFB] dark:border-[#242B35] dark:bg-[#151A22] dark:text-[#F1F5F9] dark:hover:bg-[#1D2430]"
      >
        <Smartphone className="h-3.5 w-3.5 text-[#0F7A53] dark:text-[#22A06B]" aria-hidden="true" />
        <span>Pasang di Perangkat</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#E2E6EA] bg-[#FFFFFF] px-3 py-1.5 text-xs font-medium text-[#334155] transition-colors hover:bg-[#F8FAFB] dark:border-[#242B35] dark:bg-[#151A22] dark:text-[#CBD5E1]"
        >
          <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Pasang di iOS</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="w-full max-w-sm rounded-xl border border-[#E2E6EA] bg-[#FFFFFF] p-6 shadow-xl dark:border-[#242B35] dark:bg-[#151A22]">
              <h3 className="font-display text-base font-semibold text-[#111820] dark:text-[#F1F5F9]">
                Pasang di iPhone atau iPad
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#4B5563] dark:text-[#9CA3AF]">
                1. Ketuk tombol <strong className="font-semibold text-[#111820] dark:text-[#F1F5F9]">Bagikan (Share)</strong> di bilah Safari.
                <br />
                2. Gulir ke bawah lalu pilih{' '}
                <strong className="font-semibold text-[#111820] dark:text-[#F1F5F9]">
                  Tambahkan ke Layar Utama
                </strong>
                .
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full rounded-lg bg-[#0F7A53] py-2 text-xs font-semibold text-white hover:bg-[#0C6544] dark:bg-[#22A06B] dark:text-[#0B1210]"
              >
                Tutup
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}

export function OfflineIndicator() {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-4 left-4 z-50 inline-flex items-center gap-2 rounded-lg border border-[#D97706]/30 bg-[#FEF3C7] px-3 py-2 text-xs font-medium text-[#92400E] shadow-md dark:border-[#F59E0B]/40 dark:bg-[#451A03] dark:text-[#FDE68A]"
    >
      <WifiOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>Mode offline — menampilkan data tersimpan.</span>
    </div>
  );
}
