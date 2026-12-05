'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { useTheme } from '../../lib/theme';
import { DashboardNoticeContext } from './dashboard-context';
import { FlaskConical, Heart, Orbit } from 'lucide-react';
import { navigation } from '../../data/dashboard';
import { FeatureDialog, type FeatureNotice } from '../ui/primitives';
import { Sidebar } from './sidebar';
import { Header } from './header';

export function DashboardShell({ children }: { children: ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { theme, toggleTheme } = useTheme();
  const returnFocus = useRef<HTMLElement | null>(null);
  const openNotice = (next: FeatureNotice) => {
    returnFocus.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setNotice(next);
  };
  const [notice, setNotice] = useState<FeatureNotice | null>(null);
  const pathname = usePathname();
  const title =
    navigation.find((item) => item.path === pathname)?.label ??
    (pathname.startsWith('/courses/')
      ? 'My Courses'
      : pathname.startsWith('/examinations/')
        ? 'Examinations'
        : pathname.startsWith('/planner/')
          ? 'Study Planner'
          : pathname.startsWith('/assignments/')
            ? 'Assignments'
            : pathname.startsWith('/projects')
              ? 'Projects'
              : 'Page not found');
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);
  useEffect(() => {
    document.title = `${title} · Orb Education`;
  }, [title]);
  return (
    <DashboardNoticeContext.Provider value={openNotice}>
      <div className={`app-shell ${collapsed ? 'is-collapsed' : ''}`}>
        <a className="skip-link" href="#main-content">
          Skip to main content
        </a>
        <Sidebar
          collapsed={collapsed}
          onCollapse={() => setCollapsed(!collapsed)}
          mobileOpen={mobileOpen}
          onMobileChange={setMobileOpen}
          onNotice={openNotice}
        />
        <div className="app-main">
          <Header
            title={title}
            onMenu={() => setMobileOpen(true)}
            theme={theme}
            onTheme={toggleTheme}
            onNotice={openNotice}
          />
          <main className="dashboard-main-content" id="main-content" tabIndex={-1}>
            <div className="demo-banner">
              <span>
                <FlaskConical size={13} />
                <strong>A glimpse of what’s possible.</strong>
                <span> You’re exploring an illustrative student workspace.</span>
              </span>
              <span className="demo-tag">DEMO DATA</span>
            </div>
            {children}

            <footer className="footer">
              <span>
                <Orbit size={14} /> A little more clarity. A lot more possibility.
              </span>
              <span>
                Made for your next chapter <Heart size={12} />
              </span>
            </footer>
          </main>
        </div>
        <FeatureDialog
          notice={notice}
          onClose={() => setNotice(null)}
          onAfterClose={() => {
            if (returnFocus.current?.isConnected) returnFocus.current.focus();
            else document.getElementById('main-content')?.focus();
          }}
        />
      </div>
    </DashboardNoticeContext.Provider>
  );
}
