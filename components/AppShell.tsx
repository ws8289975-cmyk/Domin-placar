'use client';

import type { ReactNode } from 'react';
import Image from 'next/image';
import type { AppView } from '@/lib/types';

interface AppShellProps {
  activeView: AppView;
  children: ReactNode;
}

export function AppShell({ activeView, children }: AppShellProps) {
  const isScoreboard = activeView === 'scoreboard';
  const isDominoBg = activeView === 'home' || activeView === 'new-match';

  return (
    <div
      className={
        isScoreboard
          ? 'no-print relative flex min-h-screen flex-col bg-[#140A06] text-[#FAF4EC]'
          : isDominoBg
            ? 'no-print relative flex min-h-screen flex-col bg-[#020612] text-[#F8FAFC]'
            : 'no-print flex min-h-screen flex-col bg-[#F7F7F5] text-[#111312] dark:bg-[#0B0D0C] dark:text-[#F4F5F4]'
      }
    >
      {isScoreboard && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
        >
          <Image
            src="/assets/aistudio/5cc0a100602b9f8ad9face44b9e8adc9_d4ef66c9.jpg"
            alt=""
            fill
            priority
            sizes="100vw"
            referrerPolicy="no-referrer"
            className="object-cover object-center"
          />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_rgba(18,9,6,0.2)_0%,_rgba(10,5,3,0.52)_100%)]" />
        </div>
      )}
      {isDominoBg && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
        >
          <Image
            src="/assets/aistudio/398eb36d-b691-4e17-bf70-c8d67b07975c_22e0fb6c.png"
            alt=""
            fill
            priority
            sizes="100vw"
            referrerPolicy="no-referrer"
            className="object-cover object-center"
          />
        </div>
      )}
      <main
        className={
          activeView === 'home'
            ? 'relative z-10 flex-1'
            : 'relative z-10 mx-auto w-full max-w-6xl flex-1 px-4 pb-10 pt-6 sm:px-6 md:pb-12 md:pt-8'
        }
      >
        {children}
      </main>
    </div>
  );
}
