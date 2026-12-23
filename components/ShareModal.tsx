'use client';

import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, Copy, FileDown, MessageCircle, Share2, X } from 'lucide-react';
import { buildWhatsAppSummary, getMatchTitle } from '@/lib/domino-constants';
import type { Match } from '@/lib/types';

interface ShareModalProps {
  open: boolean;
  match: Match | null;
  appName: string;
  onClose: () => void;
  onPrintPdf: () => void;
}

export function ShareModal({
  open,
  match,
  appName,
  onClose,
  onPrintPdf,
}: ShareModalProps) {
  const [copied, setCopied] = useState(false);

  const handleClose = () => {
    setCopied(false);
    onClose();
  };

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setCopied(false);
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!match) return null;

  const summary = buildWhatsAppSummary(match, appName);
  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(summary)}`;
  const canNativeShare =
    typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(summary);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = summary;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    }
  };

  const handleNativeShare = async () => {
    try {
      await navigator.share({
        title: `${appName} — ${getMatchTitle(match)}`,
        text: summary,
      });
    } catch {
      // Usuário cancelou o compartilhamento nativo
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="no-print fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center"
          role="dialog"
          aria-modal="true"
          aria-labelledby="share-modal-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={handleClose}
            className="fixed inset-0 bg-black/50 backdrop-blur-[2px]"
          />
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 14, scale: 0.98 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-lg rounded-2xl border border-[#E4E4E0] bg-white p-6 shadow-xl dark:border-[#242B27] dark:bg-[#141816]"
          >
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2
                  id="share-modal-title"
                  className="font-display text-lg font-semibold text-[#111312] dark:text-[#F4F5F4]"
                >
                  Compartilhar resultado
                </h2>
                <p className="mt-0.5 text-xs text-[#525855] dark:text-[#94A099]">
                  Envie pelo WhatsApp, copie o resumo ou salve em PDF.
                </p>
              </div>
              <button
                type="button"
                onClick={handleClose}
                aria-label="Fechar"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-[#525855] transition-colors hover:bg-[#F0F0EC] hover:text-[#111312] dark:text-[#94A099] dark:hover:bg-[#1F2522] dark:hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <pre className="mt-4 max-h-60 overflow-y-auto whitespace-pre-wrap rounded-xl border border-[#E4E4E0] bg-[#F7F7F5] p-4 font-mono text-xs leading-relaxed text-[#111312] dark:border-[#242B27] dark:bg-[#0E1210] dark:text-[#E6EAE7]">
              {summary}
            </pre>

            <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-[48px] items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[#15803D] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#166534] dark:bg-[#16A34A] dark:hover:bg-[#15803D]"
              >
                <MessageCircle className="h-4 w-4" />
                Enviar no WhatsApp
              </a>

              <button
                type="button"
                onClick={handleCopy}
                className="flex min-h-[48px] items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-[#D4D4CE] bg-white px-4 py-2.5 text-sm font-semibold text-[#111312] transition-colors hover:bg-[#F2F2EE] dark:border-[#2E3732] dark:bg-[#1A201D] dark:text-[#F4F5F4] dark:hover:bg-[#232B27]"
              >
                {copied ? (
                  <>
                    <Check className="h-4 w-4 text-[#15803D] dark:text-[#4ADE80]" />
                    Texto copiado
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" />
                    Copiar resumo
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  handleClose();
                  setTimeout(onPrintPdf, 180);
                }}
                className="flex min-h-[48px] items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-[#D4D4CE] bg-white px-4 py-2.5 text-sm font-medium text-[#111312] transition-colors hover:bg-[#F2F2EE] dark:border-[#2E3732] dark:bg-[#1A201D] dark:text-[#F4F5F4] dark:hover:bg-[#232B27]"
              >
                <FileDown className="h-4 w-4" />
                Exportar em PDF
              </button>

              {canNativeShare && (
                <button
                  type="button"
                  onClick={handleNativeShare}
                  className="flex min-h-[48px] items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-[#D4D4CE] bg-white px-4 py-2.5 text-sm font-medium text-[#111312] transition-colors hover:bg-[#F2F2EE] dark:border-[#2E3732] dark:bg-[#1A201D] dark:text-[#F4F5F4] dark:hover:bg-[#232B27]"
                >
                  <Share2 className="h-4 w-4" />
                  Outras opções
                </button>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
