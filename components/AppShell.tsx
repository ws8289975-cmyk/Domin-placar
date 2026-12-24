'use client';

import type { ReactNode } from 'react';
import type { AppView } from '@/lib/types';

interface AppShellProps {
  activeView: AppView;
  children: ReactNode;
}

export function AppShell({ activeView, children }: AppShellProps) {
  return (
    <div
      className={
        activeView === 'scoreboard'
          ? 'no-print flex min-h-screen flex-col bg-[radial-gradient(ellipse_at_top,_#122B20_0%,_#0A110E_48%,_#060908_100%)] text-[#F1F5F3]'
          : 'no-print flex min-h-screen flex-col bg-[#F7F7F5] text-[#111312] dark:bg-[#0B0D0C] dark:text-[#F4F5F4]'
      }
    >
      <main
        className={
          activeView === 'home'
            ? 'flex-1'
            : 'mx-auto w-full max-w-6xl flex-1 px-4 pb-10 pt-6 sm:px-6 md:pb-12 md:pt-8'
        }
      >
        {children}
      </main>
    </div>
  );
}
