'use client';

import dynamic from 'next/dynamic';
import { TabletopHud } from '@/components/hud/TabletopHud';

const TabletopCanvas = dynamic(
  () => import('@/components/scene/TabletopCanvas').then((m) => m.TabletopCanvas),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-screen w-screen items-center justify-center bg-[#05070c] text-sm text-slate-400">
        Initializing 3D Tabletop...
      </div>
    ),
  }
);

export function TabletopExperience() {
  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#05070c]">
      <TabletopCanvas />
      <TabletopHud />
    </main>
  );
}
