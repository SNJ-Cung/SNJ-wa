import { useCallback, useEffect, useRef, useState } from 'react';
import { ConfigPanel } from './components/ConfigPanel';
import { DualWorkspace } from './components/DualWorkspace';
import { GuideSection } from './components/GuideSection';
import { Header } from './components/Header';
import { InstallPreview } from './components/InstallPreview';
import { SourceViewer } from './components/SourceViewer';
import { ToastStack } from './components/ToastStack';
import { OfflineIndicator } from './components/PWAInstallButton';
import type {
  AppConfig,
  ChatThread,
  LayoutMode,
  NavView,
  SlotId,
  SplitRatio,
  ThemePreference,
  ToastNotification,
} from './types';
import {
  DEFAULT_CONFIG,
  downloadAndroidApkZip,
  downloadWindowsPcZip,
  downloadWindowsZip,
} from './utils/generators';
import { INITIAL_THREADS, SIMULATED_INCOMING_SAMPLES } from './utils/sampleData';
import {
  type BrowserNotificationPermission,
  getBrowserNotificationPermission,
  playNotificationChime,
  requestBrowserNotificationPermission,
  sendBrowserNotification,
} from './utils/sound';

const STORAGE_CONFIG_KEY = 'duawa_config_v1';
const STORAGE_THEME_KEY = 'duawa_theme_v1';

function loadStoredConfig(): AppConfig {
  try {
    const raw = localStorage.getItem(STORAGE_CONFIG_KEY);
    if (!raw) return DEFAULT_CONFIG;
    return { ...DEFAULT_CONFIG, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_CONFIG;
  }
}

function loadStoredTheme(): ThemePreference {
  try {
    const raw = localStorage.getItem(STORAGE_THEME_KEY);
    if (raw === 'dark' || raw === 'light') return raw;
  } catch {
    // ignore storage errors
  }
  return 'light';
}

function formatCurrentTime(): string {
  const d = new Date();
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export default function App() {
  const [config, setConfig] = useState<AppConfig>(loadStoredConfig);
  const [theme, setTheme] = useState<ThemePreference>(loadStoredTheme);
  const [activeView, setActiveView] = useState<NavView>('preview');
  const [layout, setLayout] = useState<LayoutMode>(config.defaultLayout);
  const [splitRatio, setSplitRatio] = useState<SplitRatio>(config.splitRatio);
  const [threads, setThreads] = useState<ChatThread[]>(INITIAL_THREADS);
  const [activeThreadBySlot, setActiveThreadBySlot] = useState<Record<SlotId, string>>({
    1: INITIAL_THREADS[0].id,
    2: INITIAL_THREADS[1].id,
  });
  const [mutedSlots, setMutedSlots] = useState<Record<SlotId, boolean>>({
    1: false,
    2: false,
  });
  const [soundEnabled, setSoundEnabled] = useState<boolean>(config.enableSound);
  const [browserPermission, setBrowserPermission] =
    useState<BrowserNotificationPermission>(getBrowserNotificationPermission);
  const [toasts, setToasts] = useState<ToastNotification[]>([]);
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadNotice, setDownloadNotice] = useState<string | null>(null);

  const sampleIndexRef = useRef(0);

  // Sync Tailwind dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(STORAGE_THEME_KEY, theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  // Persist user configuration locally
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_CONFIG_KEY, JSON.stringify(config));
    } catch {
      // ignore storage errors
    }
  }, [config]);

  // Keep tab title synced with live unread count
  useEffect(() => {
    const totalUnread = threads.reduce(
      (sum, t) => sum + t.unreadSlot1 + t.unreadSlot2,
      0
    );
    const name = config.appName.trim() || 'DuaWA';
    document.title =
      totalUnread > 0
        ? `(${totalUnread}) ${name} — Dual WhatsApp Desktop & Android`
        : `${name} — Dual WhatsApp Desktop & Android`;
  }, [threads, config.appName]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (toast: ToastNotification) => {
      setToasts((prev) => [toast, ...prev].slice(0, 3));
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== toast.id));
      }, 6500);
    },
    []
  );

  const handleUpdateConfig = useCallback((patch: Partial<AppConfig>) => {
    setConfig((prev) => {
      const next = { ...prev, ...patch };
      if (patch.defaultLayout) setLayout(patch.defaultLayout);
      if (patch.splitRatio) setSplitRatio(patch.splitRatio);
      if (typeof patch.enableSound === 'boolean') setSoundEnabled(patch.enableSound);
      return next;
    });
  }, []);

  const handleResetConfig = useCallback(() => {
    setConfig(DEFAULT_CONFIG);
    setLayout(DEFAULT_CONFIG.defaultLayout);
    setSplitRatio(DEFAULT_CONFIG.splitRatio);
    setSoundEnabled(DEFAULT_CONFIG.enableSound);
  }, []);

  const handleDownloadZip = useCallback(async () => {
    if (isDownloading) return;
    setIsDownloading(true);
    try {
      const filename = await downloadWindowsZip(config);
      setDownloadNotice(`Paket ${filename} berhasil diunduh. Ekstrak lalu ikuti panduan di README.md.`);
      window.setTimeout(() => setDownloadNotice(null), 6500);
    } finally {
      setIsDownloading(false);
    }
  }, [config, isDownloading]);

  const handleDownloadAndroidApk = useCallback(async () => {
    if (isDownloading) return;
    setIsDownloading(true);
    try {
      const filename = await downloadAndroidApkZip(config);
      setDownloadNotice(
        `Proyek APK ${filename} berhasil diunduh. Buka di Android Studio atau unggah ke GitHub (build-apk.yml) untuk menghasilkan file .apk.`
      );
      window.setTimeout(() => setDownloadNotice(null), 7500);
    } finally {
      setIsDownloading(false);
    }
  }, [config, isDownloading]);

  const handleDownloadWindowsPc = useCallback(async () => {
    if (isDownloading) return;
    setIsDownloading(true);
    try {
      const filename = await downloadWindowsPcZip(config);
      setDownloadNotice(
        `Proyek PC Windows ${filename} berhasil diunduh. Jalankan desktop/build-exe.bat atau unggah ke GitHub (build-windows.yml) untuk menghasilkan .exe.`
      );
      window.setTimeout(() => setDownloadNotice(null), 7500);
    } finally {
      setIsDownloading(false);
    }
  }, [config, isDownloading]);

  const handleSelectThread = useCallback((slotId: SlotId, threadId: string) => {
    setActiveThreadBySlot((prev) => ({ ...prev, [slotId]: threadId }));
    setThreads((prev) =>
      prev.map((t) =>
        t.id === threadId
          ? {
              ...t,
              unreadSlot1: slotId === 1 ? 0 : t.unreadSlot1,
              unreadSlot2: slotId === 2 ? 0 : t.unreadSlot2,
            }
          : t
      )
    );
  }, []);

  const handleSendMessage = useCallback(
    (
      slotId: SlotId,
      threadId: string,
      text: string,
      replyTo?: { id: string; senderName: string; text: string }
    ) => {
      const time = formatCurrentTime();
      const newMsg = {
        id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        sender: 'out' as const,
        text,
        timestamp: time,
        originSlot: slotId,
        status: 'delivered' as const,
        replyTo,
      };
      setThreads((prev) =>
        prev.map((t) =>
          t.id === threadId
            ? {
                ...t,
                lastTime: time,
                messages: [...t.messages, newMsg],
                unreadSlot1: slotId === 1 ? 0 : t.unreadSlot1,
                unreadSlot2: slotId === 2 ? 0 : t.unreadSlot2,
              }
            : t
        )
      );
    },
    []
  );

  const handleToggleReaction = useCallback(
    (threadId: string, messageId: string, emoji: string) => {
      setThreads((prev) =>
        prev.map((t) => {
          if (t.id !== threadId) return t;
          return {
            ...t,
            messages: t.messages.map((m) => {
              if (m.id !== messageId) return m;
              const current = m.reactions ?? [];
              const existing = current.find((r) => r.emoji === emoji);
              let next;
              if (!existing) {
                next = [...current, { emoji, count: 1, mine: true }];
              } else if (existing.mine) {
                next =
                  existing.count <= 1
                    ? current.filter((r) => r.emoji !== emoji)
                    : current.map((r) =>
                        r.emoji === emoji
                          ? { ...r, count: r.count - 1, mine: false }
                          : r
                      );
              } else {
                next = current.map((r) =>
                  r.emoji === emoji
                    ? { ...r, count: r.count + 1, mine: true }
                    : r
                );
              }
              return { ...m, reactions: next };
            }),
          };
        })
      );
    },
    []
  );

  const handleFocusToast = useCallback(
    (slotId: SlotId, threadId: string, toastId: string) => {
      setActiveView('workspace');
      if (layout !== 'split') {
        setLayout(slotId === 1 ? 'slot1' : 'slot2');
      }
      handleSelectThread(slotId, threadId);
      dismissToast(toastId);
    },
    [dismissToast, handleSelectThread, layout]
  );

  const handleSimulateIncoming = useCallback(
    (explicitSlot?: SlotId) => {
      const sample =
        SIMULATED_INCOMING_SAMPLES[
          sampleIndexRef.current % SIMULATED_INCOMING_SAMPLES.length
        ];
      sampleIndexRef.current += 1;

      const targetSlot: SlotId =
        explicitSlot ?? (sampleIndexRef.current % 2 === 1 ? 1 : 2);
      const time = formatCurrentTime();
      const newMsgId = `in-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

      setThreads((prev) =>
        prev.map((t) => {
          if (t.id !== sample.threadId) return t;
          return {
            ...t,
            lastTime: time,
            unreadSlot1: targetSlot === 1 ? t.unreadSlot1 + 1 : t.unreadSlot1,
            unreadSlot2: targetSlot === 2 ? t.unreadSlot2 + 1 : t.unreadSlot2,
            messages: [
              ...t.messages,
              {
                id: newMsgId,
                sender: 'in',
                text: sample.text,
                timestamp: time,
              },
            ],
          };
        })
      );

      if (!mutedSlots[targetSlot]) {
        const slotLabel = targetSlot === 1 ? config.slot1Label : config.slot2Label;
        if (soundEnabled) {
          playNotificationChime(targetSlot === 1 ? 'slot1' : 'slot2');
        }
        sendBrowserNotification(
          `${slotLabel} · ${sample.senderName}`,
          sample.text,
          () => {
            setActiveView('workspace');
            handleSelectThread(targetSlot, sample.threadId);
          }
        );
        pushToast({
          id: newMsgId,
          slotId: targetSlot,
          slotLabel,
          threadId: sample.threadId,
          senderName: sample.senderName,
          preview: sample.text,
          timestamp: time,
        });
      }
    },
    [config.slot1Label, config.slot2Label, handleSelectThread, mutedSlots, pushToast, soundEnabled]
  );

  const handleRequestBrowserPermission = useCallback(async () => {
    const result = await requestBrowserNotificationPermission();
    setBrowserPermission(result);
    if (result === 'granted') {
      sendBrowserNotification(
        `${config.appName || 'DuaWA'} · Notifikasi Aktif`,
        'Pesan baru dari kedua sesi WhatsApp akan ditampilkan secara real-time.'
      );
    }
  }, [config.appName]);

  return (
    <div className="flex min-h-screen flex-col bg-[#F6F7F8] text-[#111820] dark:bg-[#0E1116] dark:text-[#F1F5F9]">
      <Header
        appName={config.appName}
        activeView={activeView}
        onSelectView={setActiveView}
        onDownloadZip={handleDownloadZip}
        isDownloading={isDownloading}
      />

      {downloadNotice && (
        <div
          role="status"
          className="border-b border-[#B7DFCC] bg-[#E9F5EF] px-4 py-2.5 text-center text-xs font-medium text-[#0E4D35] dark:border-[#1E4B38] dark:bg-[#132C22] dark:text-[#86EFAC]"
        >
          {downloadNotice}
        </div>
      )}

      <main className="flex-1">
        {activeView === 'workspace' && (
          <DualWorkspace
            config={config}
            threads={threads}
            layout={layout}
            splitRatio={splitRatio}
            theme={theme}
            mutedSlots={mutedSlots}
            activeThreadBySlot={activeThreadBySlot}
            browserPermission={browserPermission}
            soundEnabled={soundEnabled}
            onChangeLayout={setLayout}
            onChangeSplitRatio={setSplitRatio}
            onToggleTheme={() =>
              setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))
            }
            onToggleSound={() => setSoundEnabled((prev) => !prev)}
            onToggleMuteSlot={(slotId) =>
              setMutedSlots((prev) => ({ ...prev, [slotId]: !prev[slotId] }))
            }
            onRequestBrowserPermission={handleRequestBrowserPermission}
            onSelectThread={handleSelectThread}
            onSendMessage={handleSendMessage}
            onToggleReaction={handleToggleReaction}
            onSimulateIncoming={handleSimulateIncoming}
            onOpenConfig={() => setActiveView('config')}
            onOpenGuide={() => setActiveView('guide')}
          />
        )}

        {activeView === 'preview' && (
          <InstallPreview
            config={config}
            isDownloading={isDownloading}
            onDownloadZip={handleDownloadZip}
            onDownloadAndroidApk={handleDownloadAndroidApk}
            onDownloadWindowsPc={handleDownloadWindowsPc}
            onOpenWorkspace={() => setActiveView('workspace')}
            onOpenConfig={() => setActiveView('config')}
          />
        )}

        {activeView === 'config' && (
          <ConfigPanel
            config={config}
            isDownloading={isDownloading}
            onUpdate={handleUpdateConfig}
            onReset={handleResetConfig}
            onDownloadZip={handleDownloadZip}
            onDownloadAndroidApk={handleDownloadAndroidApk}
            onDownloadWindowsPc={handleDownloadWindowsPc}
            onInspectCode={() => setActiveView('source')}
          />
        )}

        {activeView === 'source' && (
          <SourceViewer
            config={config}
            isDownloading={isDownloading}
            onDownloadZip={handleDownloadZip}
          />
        )}

        {activeView === 'guide' && (
          <GuideSection
            appName={config.appName}
            onDownloadZip={handleDownloadZip}
            isDownloading={isDownloading}
          />
        )}
      </main>

      <footer className="border-t border-[#E2E6EA] bg-[#FFFFFF] dark:border-[#242B35] dark:bg-[#151A22]">
        <div className="mx-auto flex max-w-[1440px] flex-col items-center justify-between gap-2 px-4 py-4 text-xs text-[#64748B] sm:flex-row sm:px-6 dark:text-[#94A3B8]">
          <span>
            {config.appName || 'DuaWA'} · Utilitas Windows &amp; Android untuk 2 sesi
            WhatsApp dengan nomor yang sama.
          </span>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setActiveView('config')}
              className="hover:text-[#111820] dark:hover:text-[#F1F5F9]"
            >
              Konfigurasi
            </button>
            <button
              type="button"
              onClick={() => setActiveView('source')}
              className="hover:text-[#111820] dark:hover:text-[#F1F5F9]"
            >
              Kode Sumber
            </button>
            <button
              type="button"
              onClick={() => setActiveView('guide')}
              className="hover:text-[#111820] dark:hover:text-[#F1F5F9]"
            >
              Panduan
            </button>
          </div>
        </div>
      </footer>

      <OfflineIndicator />

      <ToastStack
        toasts={toasts}
        onDismiss={dismissToast}
        onFocusToast={handleFocusToast}
      />
    </div>
  );
}
