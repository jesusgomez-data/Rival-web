'use client';

import { useEffect, useState } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

export type ToastType = 'success' | 'error' | 'info';

export function showToast(message: string, type: ToastType = 'info') {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent('rival-toast', { detail: { message, type } }));
}

export default function GlobalToast() {
  const [toast, setToast] = useState<{ message: string; type: ToastType } | null>(null);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | null = null;
    const handler = (e: Event) => {
      const detail = (e as CustomEvent<{ message: string; type?: ToastType }>).detail;
      if (!detail?.message) return;
      setToast({ message: detail.message, type: detail.type || 'info' });
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => setToast(null), 4200);
    };
    window.addEventListener('rival-toast', handler);
    return () => {
      window.removeEventListener('rival-toast', handler);
      if (timer) clearTimeout(timer);
    };
  }, []);

  if (!toast) return null;

  const styles =
    toast.type === 'error'
      ? 'bg-red-600 text-white border-red-500/40'
      : toast.type === 'success'
        ? 'bg-emerald-600 text-white border-emerald-500/40'
        : 'bg-zinc-900 text-white border-white/15 dark-section';

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed bottom-24 lg:bottom-8 left-1/2 -translate-x-1/2 z-[10000] flex items-center gap-3 px-5 py-3.5 rounded-2xl shadow-2xl border font-bold text-sm max-w-[90vw] sm:max-w-md keep-white animate-in fade-in slide-in-from-bottom-4 duration-200 ${styles}`}
    >
      {toast.type === 'error' ? (
        <AlertCircle className="w-4 h-4 shrink-0" />
      ) : toast.type === 'success' ? (
        <CheckCircle2 className="w-4 h-4 shrink-0" />
      ) : (
        <Info className="w-4 h-4 shrink-0 text-blue-400" />
      )}
      <span className="leading-snug">{toast.message}</span>
      <button
        type="button"
        onClick={() => setToast(null)}
        aria-label="Cerrar notificación"
        className="ml-1 p-1 rounded-lg hover:bg-white/15 transition-colors shrink-0"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}
