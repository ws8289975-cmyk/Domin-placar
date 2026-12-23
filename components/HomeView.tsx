'use client';

import { useState } from 'react';
import Image from 'next/image';
import { motion } from 'motion/react';

interface HomeViewProps {
  onStartNewMatch: () => void;
}

export function HomeView({ onStartNewMatch }: HomeViewProps) {
  const [imgError, setImgError] = useState(false);

  return (
    <section className="relative flex min-h-[100dvh] w-full items-center justify-center overflow-hidden bg-[#0F2418]">
      {!imgError ? (
        <Image
          src="/images/domino-hero.jpg"
          alt="Jogo de dominó sobre mesa verde"
          fill
          priority
          sizes="100vw"
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="object-cover"
        />
      ) : (
        <div className="absolute inset-0 bg-gradient-to-br from-[#0D2116] via-[#133020] to-[#0A0F0C]" />
      )}

      <div className="pointer-events-none absolute inset-0 bg-black/45" />

      <motion.button
        type="button"
        onClick={onStartNewMatch}
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
        whileTap={{ scale: 0.97 }}
        className="font-display relative z-10 min-h-[64px] whitespace-nowrap rounded-2xl bg-[#15803D] px-10 py-4 text-lg font-bold tracking-wide text-white shadow-2xl shadow-black/40 transition-colors hover:bg-[#166534] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/60 sm:px-14 sm:py-5 sm:text-xl"
      >
        NOVA PARTIDA
      </motion.button>
    </section>
  );
}
