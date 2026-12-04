import * as Dropdown from '@radix-ui/react-dropdown-menu';
import {
  Bell,
  Check,
  ChevronDown,
  ChevronRight,
  HelpCircle,
  Menu,
  Monitor,
  Moon,
  Search,
  Settings,
  Sun,
  UserRound,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { demoProfile } from '../../data/dashboard';
import type { FeatureNotice } from '../ui/primitives';

export function Header({
  title,
  onMenu,
  theme,
  onTheme,
  onNotice,
}: {
  title: string;
  onMenu: () => void;
  theme: 'light' | 'dark';
  onTheme: () => void;
  onNotice: (notice: FeatureNotice) => void;
}) {
  const navigate = useNavigate();
  return (
    <header className="header">
      <div className="header-left">
        <button className="icon-button mobile-menu" onClick={onMenu} aria-label="Open navigation">
          <Menu size={21} />
        </button>
        <div className="breadcrumb">
          <span>Workspace</span>
          <ChevronRight size={13} />
          <strong>{title}</strong>
        </div>
      </div>
      <div className="header-actions">
        <button
          className="search-button"
          aria-label="Search anything..."
          onClick={() =>
            onNotice({
              kind: 'search',
              title: 'A little less searching',
              description:
                'Workspace search is coming in a future phase. You will be able to find courses, topics, assignments, and study plans here.',
            })
          }
        >
          <Search size={16} />
          <span>Search anything...</span>
          <kbd>⌘ K</kbd>
        </button>
        <button
          className="icon-button theme-toggle"
          onClick={onTheme}
          aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}
        >
          {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
        </button>
        <Dropdown.Root>
          <Dropdown.Trigger asChild>
            <button className="icon-button notification-button" aria-label="Open notifications">
              <Bell size={19} />
              <span className="notification-dot" />
            </button>
          </Dropdown.Trigger>
          <Dropdown.Portal>
            <Dropdown.Content className="dropdown notification-menu" align="end" sideOffset={12}>
              <div className="dropdown-heading">
                <strong>Notifications</strong>
                <span className="badge green">Preview</span>
              </div>
              <div className="notification-empty">
                <Check size={22} />
                <strong>You’re all caught up</strong>
                <p>Live reminders will appear here when notifications are available.</p>
              </div>
            </Dropdown.Content>
          </Dropdown.Portal>
        </Dropdown.Root>
        <span className="header-divider" />
        <Dropdown.Root>
          <Dropdown.Trigger asChild>
            <button
              className="profile-trigger"
              aria-label={`${demoProfile.initials} — Open profile menu`}
            >
              <span className="avatar small">{demoProfile.initials}</span>
              <ChevronDown size={13} />
            </button>
          </Dropdown.Trigger>
          <Dropdown.Portal>
            <Dropdown.Content className="dropdown" align="end" sideOffset={12}>
              <div className="dropdown-heading profile-heading">
                <strong>{demoProfile.name}</strong>
                <small>Illustrative student profile</small>
              </div>
              <Dropdown.Item
                className="dropdown-item"
                onSelect={() =>
                  onNotice({
                    title: 'Your student profile',
                    description:
                      'Profile editing and account management are not available in this preview. Alex Morgan is an illustrative student, not a signed-in account.',
                  })
                }
              >
                <UserRound size={16} />
                My profile
              </Dropdown.Item>
              <Dropdown.Item className="dropdown-item" onSelect={() => navigate('/settings')}>
                <Settings size={16} />
                Settings
              </Dropdown.Item>
              <Dropdown.Item className="dropdown-item" onSelect={onTheme}>
                {theme === 'light' ? <Moon size={16} /> : <Sun size={16} />}
                {theme === 'light' ? 'Dark' : 'Light'} appearance
              </Dropdown.Item>
              <Dropdown.Separator className="dropdown-separator" />
              <Dropdown.Item
                className="dropdown-item"
                onSelect={() =>
                  onNotice({
                    title: 'Here to help you grow',
                    description:
                      'Orb Education brings your learning, academic plans, exam preparation, and assignments into one workspace. This Phase 01 preview demonstrates the interface only.',
                  })
                }
              >
                <HelpCircle size={16} />
                About this preview
              </Dropdown.Item>
              <div className="dropdown-foot">
                <Monitor size={12} /> Frontend preview · Phase 01
              </div>
            </Dropdown.Content>
          </Dropdown.Portal>
        </Dropdown.Root>
      </div>
    </header>
  );
}
