'use client';

import { useState } from 'react';
import Header from './Header';
import Sidebar from './Sidebar';
import SettingsPanel from './SettingsPanel';
import GlobalToast from './GlobalToast';
import { useAppSelector } from '../redux/hooks';

const DEFAULT_SIDEBAR_WIDTH = 280;

export default function LayoutShell({ children }: { children: React.ReactNode }) {
  const [sidebarWidth, setSidebarWidth] = useState(DEFAULT_SIDEBAR_WIDTH);
  const showSettings = useAppSelector((s) => s.system.showSettingsPanel);

  return (
    <>
      <Header />
      <Sidebar width={sidebarWidth} onWidthChange={setSidebarWidth} />

      {/* Main content — dynamic right padding matches sidebar */}
      <main
        className="pt-header-height min-h-screen transition-[padding-right] duration-150"
        style={{ paddingRight: sidebarWidth }}
      >
        {children}
      </main>

      {/* Global panels */}
      {showSettings && <SettingsPanel />}
      <GlobalToast />
    </>
  );
}
