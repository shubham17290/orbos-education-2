import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  ChevronsUpDown,
  Command,
  Orbit,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import * as Dialog from '@radix-ui/react-dialog';
import { demoProfile, navigation } from '../../data/dashboard';
import type { FeatureNotice } from '../ui/primitives';

interface SidebarProps {
  collapsed: boolean;
  onCollapse: () => void;
  mobileOpen: boolean;
  onMobileChange: (open: boolean) => void;
  onNotice: (notice: FeatureNotice) => void;
}
export function Sidebar({
  collapsed,
  onCollapse,
  mobileOpen,
  onMobileChange,
  onNotice,
}: SidebarProps) {
  const pathname = usePathname();
  const isActive = (path: string) => pathname === path || pathname.startsWith(`${path}/`);
  const content = (
    <>
      <Link
        href="/dashboard"
        className="brand"
        onClick={() => onMobileChange(false)}
        aria-label="Orb Education overview"
      >
        <span className="brand-mark">
          <Orbit size={27} strokeWidth={1.8} />
        </span>
        <span className="sidebar-label">
          orb <span className="brand-subtitle">EDUCATION</span>
        </span>
        <span className="brand-dot sidebar-label" />
      </Link>
      <div className="workspace-picker">
        <span className="workspace-icon">
          <Command size={17} />
        </span>
        <span className="sidebar-label">
          <strong>My workspace</strong>
          <small>Make room for growth</small>
        </span>
        <ChevronsUpDown className="sidebar-label" size={14} />
      </div>
      <nav aria-label="Main navigation">
        {(['workspace', 'tools'] as const).map((group) => (
          <div className="nav-group" key={group}>
            <p className="nav-label sidebar-label">
              {group === 'workspace' ? 'WORKSPACE' : 'TOOLS & PREFERENCES'}
            </p>
            {navigation
              .filter((item) => item.group === group)
              .map(({ label, path, icon: Icon }) => (
                <Link
                  key={path}
                  href={path}
                  title={collapsed ? label : undefined}
                  onClick={() => onMobileChange(false)}
                  className={`nav-item ${isActive(path) ? 'active' : ''}`}
                  aria-current={isActive(path) ? 'page' : undefined}
                >
                  <Icon size={19} strokeWidth={1.75} />
                  <span className="sidebar-label">{label}</span>
                  {path === '/assistant' && <span className="ai-badge sidebar-label">AI</span>}
                </Link>
              ))}
          </div>
        ))}
      </nav>
      <div className="sidebar-bottom">
        <div className="sidebar-tip">
          <span className="tip-icon">✦</span>
          <h3>Small steps. Big futures.</h3>
          <p>Your next chapter starts with what you learn today.</p>
          <button
            onClick={() =>
              onNotice({
                title: 'Your learning journey',
                description:
                  'Personalized goals and learning insights are planned for a future phase. For now, explore the illustrative dashboard.',
              })
            }
          >
            Keep exploring <ArrowUpRight size={14} />
          </button>
        </div>
        <div className="sidebar-profile">
          <span className="avatar">{demoProfile.initials}</span>
          <div className="sidebar-label">
            <strong>{demoProfile.name}</strong>
            <small>{demoProfile.role}</small>
          </div>
          <span className="profile-status sidebar-label" />
        </div>
      </div>
    </>
  );
  return (
    <>
      <aside className={`sidebar desktop-sidebar ${collapsed ? 'collapsed' : ''}`}>
        {content}
        <button
          className="collapse-button"
          onClick={onCollapse}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-expanded={!collapsed}
        >
          {collapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
        </button>
      </aside>
      <Dialog.Root open={mobileOpen} onOpenChange={onMobileChange}>
        <Dialog.Portal>
          <Dialog.Overlay className="dialog-overlay mobile-overlay" />
          <Dialog.Content
            className="sidebar mobile-sidebar"
            onCloseAutoFocus={(event) => {
              event.preventDefault();
              document.querySelector<HTMLButtonElement>('.mobile-menu')?.focus();
            }}
          >
            <Dialog.Title className="sr-only">Navigation</Dialog.Title>
            <Dialog.Description className="sr-only">
              Navigate your Orb Education workspace.
            </Dialog.Description>
            {content}
            <Dialog.Close className="mobile-close icon-button" aria-label="Close navigation">
              <ChevronLeft size={20} />
            </Dialog.Close>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}
