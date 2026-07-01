'use client';
import { useState, useEffect, useCallback, useRef } from 'react';
import { Terminal, X } from 'lucide-react';

const MAX_VISIBLE = 2;
const TOAST_LIFETIME_MS = 5000;

export function showToast(message: string, type: 'error' | 'info' = 'error') {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('alie-toast', { detail: { message, type } }));
  }
}

interface Toast {
  id: number;
  message: string;
  type: string;
}

export default function GlobalToast() {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const activeMessages = useRef<Set<string>>(new Set());

  const dismiss = useCallback((id: number, message: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
    activeMessages.current.delete(message);
  }, []);

  useEffect(() => {
    const handleToast = (e: any) => {
      const { message, type } = e.detail;

      // Deduplicate: ignore if an identical message is already visible
      if (activeMessages.current.has(message)) return;

      const id = Date.now() + Math.random();
      activeMessages.current.add(message);

      setToasts(prev => {
        // Enforce max visible limit — drop oldest if at capacity
        const next = [...prev, { id, message, type }];
        while (next.length > MAX_VISIBLE) {
          const removed = next.shift()!;
          activeMessages.current.delete(removed.message);
        }
        return next;
      });

      setTimeout(() => {
        dismiss(id, message);
      }, TOAST_LIFETIME_MS);
    };

    window.addEventListener('alie-toast', handleToast);
    return () => window.removeEventListener('alie-toast', handleToast);
  }, [dismiss]);

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-6 right-6 z-[9999] flex flex-col gap-2 pointer-events-none">
      {toasts.map(t => (
        <div
          key={t.id}
          className="bg-[#1e1e1e] border border-[#333] rounded-md shadow-lg px-3.5 py-3 flex items-start gap-3 w-80 animate-fade-in pointer-events-auto"
          style={{ fontFamily: "'Inter', sans-serif" }}
        >
          <Terminal size={14} className="text-[#10b981] mt-0.5 shrink-0" />
          <div className="flex-1 min-w-0 flex flex-col">
            <span className="text-[10px] font-semibold text-[#10b981] uppercase tracking-wider mb-1">System Event</span>
            <span className="text-xs text-gray-300 leading-relaxed break-words">{t.message}</span>
          </div>
          <button
            onClick={() => dismiss(t.id, t.message)}
            className="shrink-0 p-0.5 text-gray-500 hover:text-gray-300 transition-colors"
          >
            <X size={12} />
          </button>
        </div>
      ))}
    </div>
  );
}
