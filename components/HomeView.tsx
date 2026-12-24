'use client';

import { motion } from 'motion/react';

interface HomeViewProps {
  onStartNewMatch: () => void;
}

export function HomeView({ onStartNewMatch }: HomeViewProps) {
  return (
    <section className="relative flex min-h-[100dvh] w-full items-center justify-center overflow-hidden bg-transparent px-4">
      <motion.button
        type="button"
        onClick={onStartNewMatch}
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
        whileTap={{ scale: 0.97 }}
        className="font-display relative z-10 min-h-[64px] whitespace-nowrap rounded-2xl border border-[#7DD3FC]/55 bg-gradient-to-r from-[#0284C7] via-[#0EA5E9] to-[#2563EB] px-10 py-4 text-lg font-bold tracking-wider text-white shadow-[0_0_32px_rgba(14,165,233,0.5),0_12px_32px_rgba(0,0,0,0.55)] transition-all hover:from-[#0EA5E9] hover:via-[#38BDF8] hover:to-[#3B82F6] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#7DD3FC]/70 sm:px-14 sm:py-5 sm:text-xl"
      >
        NOVA PARTIDA
      </motion.button>
    </section>
  );
}
