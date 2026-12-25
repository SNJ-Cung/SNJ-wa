import { useState } from 'react';
import {
  Bell,
  BellOff,
  Check,
  CheckCheck,
  Columns2,
  Maximize2,
  MessageSquarePlus,
  Minimize2,
  Moon,
  Pin,
  QrCode,
  Reply,
  RotateCw,
  Search,
  Send,
  SmilePlus,
  Sun,
  Volume2,
  VolumeX,
  X,
  Copy,
} from 'lucide-react';
import type {
  AppConfig,
  ChatThread,
  LayoutMode,
  SlotId,
  SplitRatio,
  ThemePreference,
} from '../types';
import type { BrowserNotificationPermission } from '../utils/sound';
import { PWAInstallButton } from './PWAInstallButton';

interface DualWorkspaceProps {
  config: AppConfig;
  threads: ChatThread[];
  layout: LayoutMode;
  splitRatio: SplitRatio;
  theme: ThemePreference;
  mutedSlots: Record<SlotId, boolean>;
  activeThreadBySlot: Record<SlotId, string>;
  browserPermission: BrowserNotificationPermission;
  soundEnabled: boolean;
  onChangeLayout: (layout: LayoutMode) => void;
  onChangeSplitRatio: (ratio: SplitRatio) => void;
  onToggleTheme: () => void;
  onToggleSound: () => void;
  onToggleMuteSlot: (slotId: SlotId) => void;
  onRequestBrowserPermission: () => void;
  onSelectThread: (slotId: SlotId, threadId: string) => void;
  onSendMessage: (
    slotId: SlotId,
    threadId: string,
    text: string,
    replyTo?: { id: string; senderName: string; text: string }
  ) => void;
  onToggleReaction: (threadId: string, messageId: string, emoji: string) => void;
  onSimulateIncoming: (targetSlot?: SlotId) => void;
  onOpenConfig: () => void;
  onOpenGuide: () => void;
}

/**
 * Deterministic SVG QR pattern unique per slot so users see how
 * two isolated Linked Device sessions pair with the same phone number.
 */
function PairingQrVisual({ slotId }: { slotId: SlotId }) {
  const cells = 15;
  const seed = slotId === 1 ? 13 : 29;
  const rects: { x: number; y: number }[] = [];

  for (let y = 0; y < cells; y++) {
    for (let x = 0; x < cells; x++) {
      const inTopLeft = x < 4 && y < 4;
      const inTopRight = x >= cells - 4 && y < 4;
      const inBottomLeft = x < 4 && y >= cells - 4;
      if (inTopLeft || inTopRight || inBottomLeft) {
        const lx = inTopRight ? x - (cells - 4) : x;
        const ly = inBottomLeft ? y - (cells - 4) : y;
        const isBorder = lx === 0 || lx === 3 || ly === 0 || ly === 3;
        const isCenter = lx >= 1 && lx <= 2 && ly >= 1 && ly <= 2;
        if (isBorder || isCenter) rects.push({ x, y });
        continue;
      }
      const val = (x * 7 + y * 11 + seed + x * y * 3) % 5;
      if (val === 0 || val === 2) {
        rects.push({ x, y });
      }
    }
  }

  return (
    <svg
      viewBox={`0 0 ${cells} ${cells}`}
      className="h-36 w-36 rounded-lg bg-white p-2 shadow-sm ring-1 ring-[#E2E6EA]"
      role="img"
      aria-label={`Ilustrasi kode QR perangkat tertaut Slot ${slotId}`}
    >
      {rects.map((r, i) => (
        <rect
          key={i}
          x={r.x}
          y={r.y}
          width="0.92"
          height="0.92"
          rx="0.14"
          fill="#111820"
        />
      ))}
    </svg>
  );
}

interface PaneProps {
  slotId: SlotId;
  label: string;
  threads: ChatThread[];
  activeThreadId: string;
  otherSlotThreadId: string;
  muted: boolean;
  showQr: boolean;
  isReloading: boolean;
  onToggleMute: () => void;
  onToggleQr: () => void;
  onReload: () => void;
  onSimulateIncoming: () => void;
  onSelectThread: (threadId: string) => void;
  onSendMessage: (
    threadId: string,
    text: string,
    replyTo?: { id: string; senderName: string; text: string }
  ) => void;
  onToggleReaction: (threadId: string, messageId: string, emoji: string) => void;
}

const QUICK_REACTIONS = ['✅', '❌', '👍', '❤️', '😂', '😮', '😢', '🙏'];

function WhatsAppSlotPane({
  slotId,
  label,
  threads,
  activeThreadId,
  otherSlotThreadId,
  muted,
  showQr,
  isReloading,
  onToggleMute,
  onToggleQr,
  onReload,
  onSimulateIncoming,
  onSelectThread,
  onSendMessage,
  onToggleReaction,
}: PaneProps) {
  const [draft, setDraft] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'unread'>('all');
  const [replyingTo, setReplyingTo] = useState<{
    id: string;
    senderName: string;
    text: string;
  } | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [reactionPickerId, setReactionPickerId] = useState<string | null>(null);

  const otherSlotId: SlotId = slotId === 1 ? 2 : 1;
  const activeThread = threads.find((t) => t.id === activeThreadId) ?? threads[0];
  const isSameAsOtherSlot = activeThread?.id === otherSlotThreadId;
  const slotUnreadTotal = threads.reduce(
    (sum, t) => sum + (slotId === 1 ? t.unreadSlot1 : t.unreadSlot2),
    0
  );

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const visibleThreads = threads.filter((t) => {
    const unread = slotId === 1 ? t.unreadSlot1 : t.unreadSlot2;
    if (filterMode === 'unread' && unread === 0) return false;
    if (!normalizedQuery) return true;
    return (
      t.name.toLowerCase().includes(normalizedQuery) ||
      t.role.toLowerCase().includes(normalizedQuery)
    );
  });

  const handleSwitchDifferentChat = () => {
    const candidate = threads.find((t) => t.id !== otherSlotThreadId);
    if (candidate) {
      setReplyingTo(null);
      onSelectThread(candidate.id);
    }
  };

  const handleCopyMessage = async (msgId: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    setCopiedId(msgId);
    window.setTimeout(() => {
      setCopiedId((prev) => (prev === msgId ? null : prev));
    }, 1500);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text || !activeThread) return;
    onSendMessage(activeThread.id, text, replyingTo ?? undefined);
    setDraft('');
    setReplyingTo(null);
  };

  return (
    <section
      aria-label={label}
      className="flex min-h-[490px] min-w-0 flex-1 flex-col bg-[#FFFFFF] dark:bg-[#151A22]"
    >
      {/* Pane Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E6EA] bg-[#F8FAFB] px-3.5 py-2 dark:border-[#242B35] dark:bg-[#1A2029]">
        <div className="flex min-w-0 items-center gap-2 text-xs">
          <span className="truncate font-semibold text-[#111820] dark:text-[#F1F5F9]">
            {label}
          </span>
          <span aria-hidden="true" className="text-[#94A3B8]">
            ·
          </span>
          <span className="font-mono shrink-0 text-[11px] text-[#64748B] dark:text-[#94A3B8]">
            persist:wa-slot-{slotId}
          </span>
          {slotUnreadTotal > 0 && (
            <>
              <span aria-hidden="true" className="text-[#94A3B8]">
                ·
              </span>
              <span className="font-mono shrink-0 font-semibold tabular-nums text-[#0F7A53] dark:text-[#22A06B]">
                {slotUnreadTotal} belum dibaca
              </span>
            </>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={onSimulateIncoming}
            title={`Simulasi pesan masuk ke ${label}`}
            className="inline-flex h-7 items-center gap-1 rounded-md px-2 text-[11px] font-medium text-[#475569] transition-colors hover:bg-[#E9ECEF] hover:text-[#111820] dark:text-[#CBD5E1] dark:hover:bg-[#262E3A] dark:hover:text-white"
          >
            <MessageSquarePlus className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Pesan</span>
          </button>
          <button
            type="button"
            onClick={onToggleQr}
            title="Lihat ilustrasi QR Perangkat Tertaut"
            className={`inline-flex h-7 items-center gap-1 rounded-md px-2 text-[11px] font-medium transition-colors ${
              showQr
                ? 'bg-[#E9F5EF] text-[#0F7A53] dark:bg-[#132C22] dark:text-[#22A06B]'
                : 'text-[#475569] hover:bg-[#E9ECEF] hover:text-[#111820] dark:text-[#CBD5E1] dark:hover:bg-[#262E3A] dark:hover:text-white'
            }`}
          >
            <QrCode className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">QR</span>
          </button>
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? `Aktifkan suara ${label}` : `Senyapkan ${label}`}
            title={muted ? 'Suara & notifikasi disenyapkan' : 'Suara & notifikasi aktif'}
            className={`inline-flex h-7 w-7 items-center justify-center rounded-md transition-colors ${
              muted
                ? 'bg-[#FEF2F2] text-[#DC2626] dark:bg-[#3A171B] dark:text-[#F87171]'
                : 'text-[#475569] hover:bg-[#E9ECEF] hover:text-[#111820] dark:text-[#CBD5E1] dark:hover:bg-[#262E3A] dark:hover:text-white'
            }`}
          >
            {muted ? (
              <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>
          <button
            type="button"
            onClick={onReload}
            aria-label={`Muat ulang ${label}`}
            title="Muat ulang sesi"
            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[#475569] transition-colors hover:bg-[#E9ECEF] hover:text-[#111820] dark:text-[#CBD5E1] dark:hover:bg-[#262E3A] dark:hover:text-white"
          >
            <RotateCw
              className={`h-3.5 w-3.5 transition-transform duration-300 ${
                isReloading ? 'rotate-180 text-[#0F7A53] dark:text-[#22A06B]' : ''
              }`}
              aria-hidden="true"
            />
          </button>
        </div>
      </div>

      {/* Pane Body: QR Pairing View OR Interactive Synced Chat */}
      {showQr ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 py-10 text-center">
          <PairingQrVisual slotId={slotId} />
          <div className="max-w-xs space-y-1.5">
            <h3 className="font-display text-sm font-semibold text-[#111820] dark:text-[#F1F5F9]">
              Tautkan Perangkat untuk {label}
            </h3>
            <p className="text-xs leading-relaxed text-[#475569] dark:text-[#94A3B8]">
              Di aplikasi Windows asli, layar ini menampilkan kode QR resmi dari{' '}
              <span className="font-mono">web.whatsapp.com</span>. Pindai dengan nomor
              HP yang sama melalui menu{' '}
              <strong className="font-medium text-[#111820] dark:text-[#F1F5F9]">
                Perangkat Tertaut
              </strong>
              .
            </p>
          </div>
          <button
            type="button"
            onClick={onToggleQr}
            className="rounded-lg border border-[#D4DAE1] bg-[#FFFFFF] px-4 py-1.5 text-xs font-medium text-[#111820] transition-colors hover:bg-[#F8FAFB] dark:border-[#2E3744] dark:bg-[#1E2530] dark:text-[#F1F5F9] dark:hover:bg-[#252E3B]"
          >
            Kembali ke pratinjau obrolan
          </button>
        </div>
      ) : (
        <div className="grid min-h-0 flex-1 grid-cols-1 sm:grid-cols-[200px_minmax(0,1fr)]">
          {/* Contact list with independent search & filter */}
          <div className="flex flex-col border-b border-[#E2E6EA] bg-[#FFFFFF] sm:border-r sm:border-b-0 dark:border-[#242B35] dark:bg-[#151A22]">
            <div className="space-y-2 border-b border-[#ECEFF2] p-2.5 dark:border-[#1E242E]">
              <div className="relative">
                <Search
                  className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#64748B] dark:text-[#94A3B8]"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={`Cari di Slot ${slotId}...`}
                  aria-label={`Cari percakapan di Slot ${slotId}`}
                  className="w-full rounded-md border border-[#E2E6EA] bg-[#F8FAFB] py-1 pr-2 pl-7 text-[11px] text-[#111820] placeholder-[#64748B] focus:border-[#0F7A53] focus:bg-[#FFFFFF] focus:outline-none dark:border-[#2A3340] dark:bg-[#0E1116] dark:text-[#F1F5F9] dark:placeholder-[#7F8CA0] dark:focus:border-[#22A06B]"
                />
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setFilterMode('all')}
                  className={`flex-1 rounded px-2 py-1 text-[11px] font-medium transition-colors ${
                    filterMode === 'all'
                      ? 'bg-[#EEF6F2] text-[#0F7A53] dark:bg-[#142B22] dark:text-[#22A06B]'
                      : 'text-[#64748B] hover:bg-[#F3F5F7] dark:text-[#94A3B8] dark:hover:bg-[#1B212B]'
                  }`}
                >
                  Semua
                </button>
                <button
                  type="button"
                  onClick={() => setFilterMode('unread')}
                  className={`flex-1 rounded px-2 py-1 text-[11px] font-medium transition-colors ${
                    filterMode === 'unread'
                      ? 'bg-[#EEF6F2] text-[#0F7A53] dark:bg-[#142B22] dark:text-[#22A06B]'
                      : 'text-[#64748B] hover:bg-[#F3F5F7] dark:text-[#94A3B8] dark:hover:bg-[#1B212B]'
                  }`}
                >
                  Belum dibaca
                </button>
              </div>
            </div>

            <div className="thin-scroll flex max-h-[380px] overflow-x-auto sm:flex-1 sm:flex-col sm:overflow-x-visible sm:overflow-y-auto">
              {visibleThreads.length === 0 ? (
                <p className="px-3 py-5 text-center text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                  Tidak ada chat cocok.
                </p>
              ) : (
                visibleThreads.map((thread) => {
                  const isSelected = activeThread?.id === thread.id;
                  const openInOther = thread.id === otherSlotThreadId;
                  const unread =
                    slotId === 1 ? thread.unreadSlot1 : thread.unreadSlot2;
                  const lastMsg = thread.messages[thread.messages.length - 1];
                  return (
                    <button
                      key={thread.id}
                      type="button"
                      onClick={() => {
                        setReplyingTo(null);
                        onSelectThread(thread.id);
                      }}
                      className={`flex min-w-[168px] shrink-0 items-center gap-2.5 border-r border-[#ECEFF2] px-3 py-2.5 text-left transition-colors sm:min-w-0 sm:border-r-0 sm:border-b dark:border-[#1E242E] ${
                        isSelected
                          ? 'bg-[#EEF6F2] dark:bg-[#182922]'
                          : 'hover:bg-[#F6F7F8] dark:hover:bg-[#1B212B]'
                      }`}
                    >
                      <div
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold ${thread.avatarBg}`}
                        aria-hidden="true"
                      >
                        {thread.initials}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1">
                          <span className="truncate text-xs font-semibold text-[#111820] dark:text-[#F1F5F9]">
                            {thread.name}
                          </span>
                          <span className="font-mono shrink-0 text-[10px] tabular-nums text-[#64748B] dark:text-[#94A3B8]">
                            {thread.lastTime}
                          </span>
                        </div>
                        <div className="mt-0.5 flex items-center justify-between gap-1.5">
                          <span className="truncate text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                            {lastMsg?.text ?? ''}
                          </span>
                          {unread > 0 && (
                            <span className="font-mono shrink-0 text-[11px] font-bold tabular-nums text-[#0F7A53] dark:text-[#22A06B]">
                              ({unread})
                            </span>
                          )}
                        </div>
                        {openInOther && (
                          <p className="mt-0.5 text-[10px] font-medium text-[#64748B] dark:text-[#94A3B8]">
                            Terbuka di Slot {otherSlotId}
                          </p>
                        )}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Active conversation stream */}
          <div className="flex min-h-[340px] min-w-0 flex-col bg-[#F4F6F5] dark:bg-[#10151B]">
            {/* Thread header */}
            {activeThread && (
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E6EA] bg-[#FFFFFF] px-3.5 py-2 dark:border-[#242B35] dark:bg-[#151A22]">
                <div className="flex min-w-0 items-center gap-2.5">
                  <div
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold ${activeThread.avatarBg}`}
                    aria-hidden="true"
                  >
                    {activeThread.initials}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-[#111820] dark:text-[#F1F5F9]">
                      {activeThread.name}
                    </p>
                    <p className="truncate text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                      {activeThread.role}
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2 text-[11px]">
                  {isSameAsOtherSlot && (
                    <button
                      type="button"
                      onClick={handleSwitchDifferentChat}
                      className="font-medium text-[#0F7A53] underline-offset-2 hover:underline dark:text-[#22A06B]"
                    >
                      Pilih chat berbeda
                    </button>
                  )}
                  {muted && (
                    <span className="font-medium text-[#DC2626] dark:text-[#F87171]">
                      Disenyapkan
                    </span>
                  )}
                </div>
              </div>
            )}

            {/* Messages */}
            <div className="thin-scroll flex flex-1 flex-col gap-2.5 overflow-y-auto px-3.5 py-3">
              {activeThread?.messages.map((msg) => {
                const isOut = msg.sender === 'out';
                const isCopied = copiedId === msg.id;
                const senderLabel = isOut ? 'Anda' : activeThread.name;
                return (
                  <div
                    key={msg.id}
                    className={`group flex flex-col ${isOut ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`max-w-[88%] rounded-xl px-3 py-2 text-xs leading-relaxed ${
                        isOut
                          ? 'bg-[#DCF2E7] text-[#0E291F] dark:bg-[#163B2C] dark:text-[#EAFBF2]'
                          : 'border border-[#E2E6EA] bg-[#FFFFFF] text-[#111820] dark:border-[#242B35] dark:bg-[#1A2029] dark:text-[#F1F5F9]'
                      }`}
                    >
                      {msg.replyTo && (
                        <div className="mb-1.5 rounded-lg bg-black/5 px-2.5 py-1.5 text-[11px] dark:bg-white/10">
                          <p className="font-semibold text-[#0F7A53] dark:text-[#4ADE80]">
                            {msg.replyTo.senderName}
                          </p>
                          <p className="truncate opacity-80">{msg.replyTo.text}</p>
                        </div>
                      )}
                      <p className="select-text break-words">{msg.text}</p>
                      <div
                        className={`mt-1 flex items-center justify-end gap-1.5 font-mono text-[10px] tabular-nums ${
                          isOut
                            ? 'text-[#2B634C] dark:text-[#86C9AA]'
                            : 'text-[#64748B] dark:text-[#94A3B8]'
                        }`}
                      >
                        {isOut && msg.originSlot && (
                          <span>
                            {msg.originSlot === slotId
                              ? 'terkirim'
                              : `sinkron · slot ${msg.originSlot}`}
                          </span>
                        )}
                        <span>{msg.timestamp}</span>
                        {isOut &&
                          (msg.status === 'read' ? (
                            <CheckCheck className="h-3 w-3 text-[#0F7A53] dark:text-[#34D399]" />
                          ) : (
                            <Check className="h-3 w-3" />
                          ))}
                      </div>
                    </div>

                    {/* Active emoji reactions */}
                    {msg.reactions && msg.reactions.length > 0 && (
                      <div className="mt-1 flex flex-wrap items-center gap-1 px-0.5">
                        {msg.reactions.map((r) => (
                          <button
                            key={r.emoji}
                            type="button"
                            onClick={() =>
                              activeThread &&
                              onToggleReaction(activeThread.id, msg.id, r.emoji)
                            }
                            aria-label={`Reaksi ${r.emoji} (${r.count})`}
                            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] transition-colors ${
                              r.mine
                                ? 'border-[#0F7A53]/40 bg-[#E9F5EF] text-[#0E291F] dark:border-[#22A06B]/50 dark:bg-[#142B22] dark:text-[#EAFBF2]'
                                : 'border-[#E2E6EA] bg-[#FFFFFF] text-[#334155] hover:bg-[#F1F5F9] dark:border-[#242B35] dark:bg-[#1A2029] dark:text-[#E2E8F0]'
                            }`}
                          >
                            <span>{r.emoji}</span>
                            <span className="font-mono text-[10px] font-medium tabular-nums">
                              {r.count}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}

                    {/* Quick emoji picker popover */}
                    {reactionPickerId === msg.id && activeThread && (
                      <div
                        role="menu"
                        aria-label="Pilih reaksi emot"
                        className="mt-1 inline-flex items-center gap-0.5 rounded-full border border-[#D4DAE1] bg-[#FFFFFF] px-1.5 py-1 shadow-md dark:border-[#2E3744] dark:bg-[#1B222C]"
                      >
                        {QUICK_REACTIONS.map((emoji) => (
                          <button
                            key={emoji}
                            type="button"
                            onClick={() => {
                              onToggleReaction(activeThread.id, msg.id, emoji);
                              setReactionPickerId(null);
                            }}
                            aria-label={`Beri reaksi ${emoji}`}
                            className="flex h-7 w-7 items-center justify-center rounded-full text-base transition-transform duration-100 hover:scale-115 hover:bg-[#F1F5F9] dark:hover:bg-[#262E3A]"
                          >
                            {emoji}
                          </button>
                        ))}
                      </div>
                    )}

                    {/* Working Reaksi, Reply & Copy controls on every message */}
                    <div
                      className={`mt-1 flex items-center gap-2 px-1 text-[11px] text-[#64748B] transition-opacity duration-150 dark:text-[#94A3B8] ${
                        isCopied || reactionPickerId === msg.id
                          ? 'opacity-100'
                          : 'opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-within:opacity-100'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setReactionPickerId((prev) =>
                            prev === msg.id ? null : msg.id
                          )
                        }
                        className={`inline-flex items-center gap-1 font-medium transition-colors ${
                          reactionPickerId === msg.id
                            ? 'text-[#0F7A53] dark:text-[#4ADE80]'
                            : 'hover:text-[#0F7A53] dark:hover:text-[#22A06B]'
                        }`}
                      >
                        <SmilePlus className="h-3 w-3" aria-hidden="true" />
                        <span>Reaksi</span>
                      </button>
                      <span aria-hidden="true">·</span>
                      <button
                        type="button"
                        onClick={() =>
                          setReplyingTo({
                            id: msg.id,
                            senderName: senderLabel,
                            text: msg.text,
                          })
                        }
                        className="inline-flex items-center gap-1 font-medium transition-colors hover:text-[#0F7A53] dark:hover:text-[#22A06B]"
                      >
                        <Reply className="h-3 w-3" aria-hidden="true" />
                        <span>Balas</span>
                      </button>
                      <span aria-hidden="true">·</span>
                      <button
                        type="button"
                        onClick={() => handleCopyMessage(msg.id, msg.text)}
                        className={`inline-flex items-center gap-1 font-medium transition-colors ${
                          isCopied
                            ? 'text-[#0F7A53] dark:text-[#4ADE80]'
                            : 'hover:text-[#0F7A53] dark:hover:text-[#22A06B]'
                        }`}
                      >
                        {isCopied ? (
                          <Check className="h-3 w-3" aria-hidden="true" />
                        ) : (
                          <Copy className="h-3 w-3" aria-hidden="true" />
                        )}
                        <span>{isCopied ? 'Tersalin' : 'Salin'}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Quoted reply banner above composer */}
            {replyingTo && (
              <div className="flex items-start justify-between gap-2 border-t border-[#E2E6EA] bg-[#EEF6F2] px-3 py-2 text-xs dark:border-[#242B35] dark:bg-[#142B22]">
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-semibold text-[#0F7A53] dark:text-[#4ADE80]">
                    Membalas {replyingTo.senderName}
                  </p>
                  <p className="truncate text-[11px] text-[#334155] dark:text-[#CBD5E1]">
                    {replyingTo.text}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setReplyingTo(null)}
                  aria-label="Batalkan balasan"
                  className="shrink-0 rounded p-0.5 text-[#475569] hover:bg-black/5 hover:text-[#111820] dark:text-[#94A3B8] dark:hover:bg-white/10 dark:hover:text-white"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            )}

            {/* Composer */}
            <form
              onSubmit={handleSubmit}
              className="flex items-center gap-2 border-t border-[#E2E6EA] bg-[#FFFFFF] p-2.5 dark:border-[#242B35] dark:bg-[#151A22]"
            >
              <input
                type="text"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder={
                  replyingTo
                    ? `Balas pesan ${replyingTo.senderName}...`
                    : `Ketik balasan untuk ${activeThread?.name ?? `Slot ${slotId}`}...`
                }
                className="min-w-0 flex-1 rounded-lg border border-[#D8DEE5] bg-[#F8FAFB] px-3 py-1.5 text-xs text-[#111820] placeholder-[#64748B] transition-colors focus:border-[#0F7A53] focus:bg-[#FFFFFF] focus:outline-none dark:border-[#2A3340] dark:bg-[#0E1116] dark:text-[#F1F5F9] dark:placeholder-[#7F8CA0] dark:focus:border-[#22A06B]"
              />
              <button
                type="submit"
                disabled={!draft.trim()}
                aria-label="Kirim pesan"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#0F7A53] text-white transition-colors hover:bg-[#0C6544] disabled:cursor-not-allowed disabled:opacity-40 dark:bg-[#22A06B] dark:text-[#0B1210]"
              >
                <Send className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}

export function DualWorkspace({
  config,
  threads,
  layout,
  splitRatio,
  theme,
  mutedSlots,
  activeThreadBySlot,
  browserPermission,
  soundEnabled,
  onChangeLayout,
  onChangeSplitRatio,
  onToggleTheme,
  onToggleSound,
  onToggleMuteSlot,
  onRequestBrowserPermission,
  onSelectThread,
  onSendMessage,
  onToggleReaction,
  onSimulateIncoming,
  onOpenConfig,
  onOpenGuide,
}: DualWorkspaceProps) {
  const [showQrBySlot, setShowQrBySlot] = useState<Record<SlotId, boolean>>({
    1: false,
    2: false,
  });
  const [reloadingSlot, setReloadingSlot] = useState<SlotId | null>(null);
  const [pinned, setPinned] = useState(config.alwaysOnTop);
  const [minimizedToTray, setMinimizedToTray] = useState(false);

  const totalUnread = threads.reduce(
    (sum, t) => sum + t.unreadSlot1 + t.unreadSlot2,
    0
  );

  const handleReload = (slotId: SlotId) => {
    setReloadingSlot(slotId);
    setTimeout(() => {
      setReloadingSlot((prev) => (prev === slotId ? null : prev));
    }, 450);
  };

  const splitGridClass =
    layout !== 'split'
      ? 'grid-cols-1'
      : splitRatio === '60-40'
      ? 'lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]'
      : splitRatio === '40-60'
      ? 'lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]'
      : 'lg:grid-cols-2';

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6">
      {/* Compact Hero / Intro */}
      <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl">
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#111820] text-balance sm:text-3xl dark:text-[#F1F5F9]">
            Dua WhatsApp, satu nomor, untuk Windows &amp; Android
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-[#4B5563] dark:text-[#9CA3AF]">
            Pratinjau ruang kerja berdampingan dengan isolasi partisi terpisah dan
            notifikasi real-time. Sesuaikan pengaturan lalu unduh paket siap
            pakai untuk Windows (Portable &amp; Electron) serta proyek APK Android.
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-4 text-xs text-[#4B5563] dark:text-[#9CA3AF]">
          <button
            type="button"
            onClick={onOpenConfig}
            className="font-medium text-[#0F7A53] underline-offset-4 hover:underline dark:text-[#22A06B]"
          >
            Sesuaikan paket
          </button>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={onOpenGuide}
            className="font-medium text-[#334155] underline-offset-4 hover:text-[#111820] hover:underline dark:text-[#CBD5E1] dark:hover:text-white"
          >
            Cara tautkan 1 nomor
          </button>
        </div>
      </div>

      {/* Workspace Control Bar */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {/* Layout segmented control */}
          <div
            role="group"
            aria-label="Mode tata letak"
            className="inline-flex items-center gap-0.5 rounded-lg border border-[#E2E6EA] bg-[#FFFFFF] p-0.5 dark:border-[#242B35] dark:bg-[#151A22]"
          >
            <button
              type="button"
              onClick={() => onChangeLayout('split')}
              className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                layout === 'split'
                  ? 'bg-[#0F7A53] text-white dark:bg-[#22A06B] dark:text-[#0B1210]'
                  : 'text-[#4B5563] hover:text-[#111820] dark:text-[#9CA3AF] dark:hover:text-[#F1F5F9]'
              }`}
            >
              <Columns2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Berdampingan</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeLayout('slot1')}
              className={`shrink-0 whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                layout === 'slot1'
                  ? 'bg-[#0F7A53] text-white dark:bg-[#22A06B] dark:text-[#0B1210]'
                  : 'text-[#4B5563] hover:text-[#111820] dark:text-[#9CA3AF] dark:hover:text-[#F1F5F9]'
              }`}
            >
              Fokus Slot 1
            </button>
            <button
              type="button"
              onClick={() => onChangeLayout('slot2')}
              className={`shrink-0 whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                layout === 'slot2'
                  ? 'bg-[#0F7A53] text-white dark:bg-[#22A06B] dark:text-[#0B1210]'
                  : 'text-[#4B5563] hover:text-[#111820] dark:text-[#9CA3AF] dark:hover:text-[#F1F5F9]'
              }`}
            >
              Fokus Slot 2
            </button>
          </div>

          {/* Split Ratio selector */}
          {layout === 'split' && (
            <div
              role="group"
              aria-label="Rasio pembagian layar"
              className="hidden items-center gap-0.5 rounded-lg border border-[#E2E6EA] bg-[#FFFFFF] p-0.5 sm:inline-flex dark:border-[#242B35] dark:bg-[#151A22]"
            >
              {(['50-50', '60-40', '40-60'] as SplitRatio[]).map((ratio) => (
                <button
                  key={ratio}
                  type="button"
                  onClick={() => onChangeSplitRatio(ratio)}
                  className={`font-mono shrink-0 whitespace-nowrap rounded-md px-2.5 py-1.5 text-[11px] font-medium tabular-nums transition-colors ${
                    splitRatio === ratio
                      ? 'bg-[#F1F5F9] text-[#111820] dark:bg-[#242B35] dark:text-[#F1F5F9]'
                      : 'text-[#64748B] hover:text-[#111820] dark:text-[#94A3B8] dark:hover:text-[#F1F5F9]'
                  }`}
                >
                  {ratio.replace('-', '/')}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right utility controls */}
        <div className="flex flex-wrap items-center gap-2">
          <PWAInstallButton />
          <button
            type="button"
            onClick={() => onSimulateIncoming()}
            className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#0F7A53] bg-[#E9F5EF] px-3 py-1.5 text-xs font-semibold text-[#0F7A53] transition-colors hover:bg-[#DCF0E6] dark:border-[#22A06B] dark:bg-[#132C22] dark:text-[#4ADE80] dark:hover:bg-[#193B2D]"
          >
            <Bell className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Uji Notifikasi</span>
          </button>

          {browserPermission !== 'unsupported' && (
            <button
              type="button"
              onClick={onRequestBrowserPermission}
              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#E2E6EA] bg-[#FFFFFF] px-3 py-1.5 text-xs font-medium text-[#334155] transition-colors hover:bg-[#F8FAFB] dark:border-[#242B35] dark:bg-[#151A22] dark:text-[#CBD5E1] dark:hover:bg-[#1D2430]"
            >
              {browserPermission === 'granted' ? (
                <>
                  <Bell className="h-3.5 w-3.5 text-[#0F7A53] dark:text-[#22A06B]" />
                  <span>Izin OS Aktif</span>
                </>
              ) : browserPermission === 'denied' ? (
                <>
                  <BellOff className="h-3.5 w-3.5 text-[#DC2626] dark:text-[#F87171]" />
                  <span>Izin Diblokir</span>
                </>
              ) : (
                <>
                  <Bell className="h-3.5 w-3.5" />
                  <span>Aktifkan Notif OS</span>
                </>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={onToggleSound}
            aria-label={soundEnabled ? 'Matikan bunyi notifikasi' : 'Nyalakan bunyi notifikasi'}
            className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#E2E6EA] bg-[#FFFFFF] px-3 py-1.5 text-xs font-medium text-[#334155] transition-colors hover:bg-[#F8FAFB] dark:border-[#242B35] dark:bg-[#151A22] dark:text-[#CBD5E1] dark:hover:bg-[#1D2430]"
          >
            {soundEnabled ? (
              <Volume2 className="h-3.5 w-3.5 text-[#0F7A53] dark:text-[#22A06B]" />
            ) : (
              <VolumeX className="h-3.5 w-3.5 text-[#64748B]" />
            )}
            <span>{soundEnabled ? 'Suara' : 'Senyap'}</span>
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Beralih ke tema terang' : 'Beralih ke tema gelap'}
            className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#E2E6EA] bg-[#FFFFFF] px-3 py-1.5 text-xs font-medium text-[#334155] transition-colors hover:bg-[#F8FAFB] dark:border-[#242B35] dark:bg-[#151A22] dark:text-[#CBD5E1] dark:hover:bg-[#1D2430]"
          >
            {theme === 'dark' ? (
              <>
                <Sun className="h-3.5 w-3.5" />
                <span>Terang</span>
              </>
            ) : (
              <>
                <Moon className="h-3.5 w-3.5" />
                <span>Gelap</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Simulated Windows Desktop Frame */}
      {minimizedToTray ? (
        <div className="flex flex-col items-center justify-between gap-4 rounded-xl border border-[#E2E6EA] bg-[#FFFFFF] px-6 py-10 text-center sm:flex-row sm:text-left dark:border-[#242B35] dark:bg-[#151A22]">
          <div>
            <h2 className="font-display text-base font-semibold text-[#111820] dark:text-[#F1F5F9]">
              {config.appName} sedang berjalan di System Tray Windows
            </h2>
            <p className="mt-1 text-sm text-[#4B5563] dark:text-[#9CA3AF]">
              Notifikasi real-time tetap masuk meskipun jendela utama ditutup.{' '}
              <span className="font-mono font-semibold tabular-nums text-[#0F7A53] dark:text-[#22A06B]">
                {totalUnread} pesan belum dibaca
              </span>{' '}
              di 2 sesi aktif.
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => onSimulateIncoming()}
              className="rounded-lg border border-[#E2E6EA] bg-[#F8FAFB] px-4 py-2 text-xs font-medium text-[#111820] transition-colors hover:bg-[#EEF2F5] dark:border-[#2E3744] dark:bg-[#1E2530] dark:text-[#F1F5F9]"
            >
              Simulasi Pesan di Latar
            </button>
            <button
              type="button"
              onClick={() => setMinimizedToTray(false)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F7A53] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0C6544] dark:bg-[#22A06B] dark:text-[#0B1210]"
            >
              <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Buka Kembali</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-[#D4DAE1] bg-[#FFFFFF] shadow-[0_8px_24px_-12px_rgba(15,23,42,0.12)] dark:border-[#262F3C] dark:bg-[#151A22] dark:shadow-[0_12px_32px_-12px_rgba(0,0,0,0.45)]">
          {/* Windows-style title bar */}
          <div className="flex items-center justify-between gap-4 border-b border-[#E2E6EA] bg-[#EFF2F5] px-4 py-2 dark:border-[#242B35] dark:bg-[#10141B]">
            <div className="flex min-w-0 items-center gap-2.5 text-xs">
              <svg
                viewBox="0 0 24 24"
                className="h-4 w-4 shrink-0"
                aria-hidden="true"
              >
                <rect x="2" y="2" width="12" height="12" rx="3" fill="#0F7A53" fillOpacity="0.35" />
                <rect x="9" y="9" width="13" height="13" rx="3" fill="#0F7A53" />
                <text x="15.5" y="18.2" textAnchor="middle" fill="#FFFFFF" fontSize="9.5" fontWeight="700" fontFamily="sans-serif">
                  2
                </text>
              </svg>
              <span className="truncate font-semibold text-[#111820] dark:text-[#F1F5F9]">
                {totalUnread > 0 ? `(${totalUnread}) ` : ''}
                {config.appName}
              </span>
              {config.phoneLabel && (
                <>
                  <span aria-hidden="true" className="hidden text-[#94A3B8] sm:inline">
                    ·
                  </span>
                  <span className="font-mono hidden truncate text-[11px] tabular-nums text-[#64748B] sm:inline dark:text-[#94A3B8]">
                    {config.phoneLabel}
                  </span>
                </>
              )}
              {pinned && (
                <>
                  <span aria-hidden="true" className="hidden text-[#94A3B8] sm:inline">
                    ·
                  </span>
                  <span className="hidden text-[11px] font-medium text-[#0F7A53] sm:inline dark:text-[#22A06B]">
                    Disematkan di atas
                  </span>
                </>
              )}
            </div>

            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={() => setPinned((prev) => !prev)}
                title="Simulasi selalu di atas (Always on Top)"
                aria-label="Sematkan jendela di atas"
                className={`inline-flex h-7 items-center gap-1 rounded px-2 text-[11px] font-medium transition-colors ${
                  pinned
                    ? 'bg-[#E9F5EF] text-[#0F7A53] dark:bg-[#132C22] dark:text-[#22A06B]'
                    : 'text-[#475569] hover:bg-[#E2E6EA] dark:text-[#94A3B8] dark:hover:bg-[#242B35]'
                }`}
              >
                <Pin className="h-3 w-3" aria-hidden="true" />
                <span className="hidden sm:inline">Sematkan</span>
              </button>
              <button
                type="button"
                onClick={() => setMinimizedToTray(true)}
                title="Simulasi perkecil ke System Tray Windows"
                aria-label="Perkecil ke System Tray"
                className="inline-flex h-7 items-center gap-1 rounded px-2 text-[11px] font-medium text-[#475569] transition-colors hover:bg-[#E2E6EA] dark:text-[#94A3B8] dark:hover:bg-[#242B35]"
              >
                <Minimize2 className="h-3 w-3" aria-hidden="true" />
                <span className="hidden sm:inline">Ke Tray</span>
              </button>
            </div>
          </div>

          {/* Dual Panes */}
          <div
            className={`grid ${splitGridClass} divide-y divide-[#E2E6EA] lg:divide-x lg:divide-y-0 dark:divide-[#242B35]`}
          >
            {(layout === 'split' || layout === 'slot1') && (
              <WhatsAppSlotPane
                slotId={1}
                label={config.slot1Label}
                threads={threads}
                activeThreadId={activeThreadBySlot[1]}
                otherSlotThreadId={activeThreadBySlot[2]}
                muted={mutedSlots[1]}
                showQr={showQrBySlot[1]}
                isReloading={reloadingSlot === 1}
                onToggleMute={() => onToggleMuteSlot(1)}
                onToggleQr={() =>
                  setShowQrBySlot((p) => ({ ...p, 1: !p[1] }))
                }
                onReload={() => handleReload(1)}
                onSimulateIncoming={() => onSimulateIncoming(1)}
                onSelectThread={(id) => onSelectThread(1, id)}
                onSendMessage={(threadId, text, replyTo) =>
                  onSendMessage(1, threadId, text, replyTo)
                }
                onToggleReaction={onToggleReaction}
              />
            )}
            {(layout === 'split' || layout === 'slot2') && (
              <WhatsAppSlotPane
                slotId={2}
                label={config.slot2Label}
                threads={threads}
                activeThreadId={activeThreadBySlot[2]}
                otherSlotThreadId={activeThreadBySlot[1]}
                muted={mutedSlots[2]}
                showQr={showQrBySlot[2]}
                isReloading={reloadingSlot === 2}
                onToggleMute={() => onToggleMuteSlot(2)}
                onToggleQr={() =>
                  setShowQrBySlot((p) => ({ ...p, 2: !p[2] }))
                }
                onReload={() => handleReload(2)}
                onSimulateIncoming={() => onSimulateIncoming(2)}
                onSelectThread={(id) => onSelectThread(2, id)}
                onSendMessage={(threadId, text, replyTo) =>
                  onSendMessage(2, threadId, text, replyTo)
                }
                onToggleReaction={onToggleReaction}
              />
            )}
          </div>
        </div>
      )}

      {/* Honest 1-line note explaining browser iframe limit vs downloadable real Windows & Android app */}
      <p className="mt-3 text-xs leading-relaxed text-[#64748B] dark:text-[#94A3B8]">
        Pratinjau ini menyimulasikan sinkronisasi 2 sesi WhatsApp dan notifikasi
        real-time secara lokal karena browser memblokir embed langsung{' '}
        <span className="font-mono">web.whatsapp.com</span>. Klik{' '}
        <strong className="font-medium text-[#334155] dark:text-[#CBD5E1]">
          Unduh Paket
        </strong>{' '}
        di kanan atas untuk mendapatkan paket Windows (Portable &amp; Electron) dan
        sumber APK Android asli.
      </p>
    </div>
  );
}
