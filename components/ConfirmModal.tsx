'use client';

import { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';

interface ConfirmModalProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmModal({
  open,
  title,
  description,
  confirmLabel = 'Confirmar',
  cancelLabel = 'Cancelar',
  destructive = false,
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onCancel]);

  return (
    <AnimatePresence>
      {open && (
        <div
          className="no-print fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center"
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-modal-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={onCancel}
            className="fixed inset-0 bg-black/50 backdrop-blur-[2px]"
          />
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-md rounded-2xl border border-[#E4E4E0] bg-white p-6 shadow-xl dark:border-[#242B27] dark:bg-[#141816]"
          >
            <div className="flex items-start justify-between gap-4">
              <h2
                id="confirm-modal-title"
                className="font-display text-lg font-semibold text-[#111312] dark:text-[#F4F5F4]"
              >
                {title}
              </h2>
              <button
                type="button"
                onClick={onCancel}
                aria-label="Fechar"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[#525855] transition-colors hover:bg-[#F0F0EC] hover:text-[#111312] dark:text-[#94A099] dark:hover:bg-[#1F2522] dark:hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-2.5 text-sm leading-relaxed text-[#525855] dark:text-[#94A099]">
              {description}
            </p>

            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={onCancel}
                className="min-h-[44px] whitespace-nowrap rounded-xl border border-[#D4D4CE] bg-transparent px-4 py-2 text-sm font-medium text-[#111312] transition-colors hover:bg-[#F2F2EE] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15803D] dark:border-[#2E3732] dark:text-[#F4F5F4] dark:hover:bg-[#1D2420]"
              >
                {cancelLabel}
              </button>
              <button
                type="button"
                onClick={onConfirm}
                className={`min-h-[44px] whitespace-nowrap rounded-xl px-5 py-2 text-sm font-semibold text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#141816] ${
                  destructive
                    ? 'bg-[#B91C1C] hover:bg-[#991B1B] focus-visible:ring-[#B91C1C]'
                    : 'bg-[#15803D] hover:bg-[#166534] focus-visible:ring-[#15803D] dark:bg-[#16A34A] dark:hover:bg-[#15803D]'
                }`}
              >
                {confirmLabel}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
