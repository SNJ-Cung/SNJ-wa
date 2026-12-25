import { Bell, X } from 'lucide-react';
import type { SlotId, ToastNotification } from '../types';

interface ToastStackProps {
  toasts: ToastNotification[];
  onDismiss: (id: string) => void;
  onFocusToast: (slotId: SlotId, threadId: string, toastId: string) => void;
}

export function ToastStack({ toasts, onDismiss, onFocusToast }: ToastStackProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      aria-label="Notifikasi real-time"
      className="pointer-events-none fixed right-4 bottom-4 z-50 flex w-[calc(100vw-2rem)] max-w-[360px] flex-col gap-2.5 sm:right-5 sm:bottom-5"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className="animate-toast-in pointer-events-auto rounded-xl border border-[#D4DAE1] bg-[#FFFFFF] p-3.5 shadow-[0_12px_32px_-8px_rgba(15,23,42,0.18)] dark:border-[#2E3744] dark:bg-[#1B222C] dark:shadow-[0_12px_32px_-8px_rgba(0,0,0,0.5)]"
        >
          <div className="flex items-start justify-between gap-3">
            <button
              type="button"
              onClick={() => onFocusToast(toast.slotId, toast.threadId, toast.id)}
              className="flex min-w-0 flex-1 items-start gap-3 text-left"
            >
              <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#E9F5EF] text-[#0F7A53] dark:bg-[#132C22] dark:text-[#22A06B]">
                <Bell className="h-4 w-4" aria-hidden="true" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                  <span className="truncate font-medium text-[#0F7A53] dark:text-[#22A06B]">
                    {toast.slotLabel}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono shrink-0 tabular-nums">{toast.timestamp}</span>
                </div>
                <p className="mt-0.5 truncate text-sm font-semibold text-[#111820] dark:text-[#F1F5F9]">
                  {toast.senderName}
                </p>
                <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-[#475569] dark:text-[#CBD5E1]">
                  {toast.preview}
                </p>
              </div>
            </button>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Tutup notifikasi"
              className="shrink-0 rounded-md p-1 text-[#64748B] transition-colors hover:bg-[#F1F5F9] hover:text-[#111820] dark:text-[#94A3B8] dark:hover:bg-[#242B35] dark:hover:text-[#F1F5F9]"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
          <div className="mt-2.5 flex items-center justify-end border-t border-[#ECEFF2] pt-2 dark:border-[#242B35]">
            <button
              type="button"
              onClick={() => onFocusToast(toast.slotId, toast.threadId, toast.id)}
              className="text-xs font-medium text-[#0F7A53] transition-colors hover:text-[#0C6544] dark:text-[#22A06B] dark:hover:text-[#4ADE80]"
            >
              Buka percakapan di Slot {toast.slotId}
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
