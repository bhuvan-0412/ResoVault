'use client';

import React, { useEffect, useRef, useState } from 'react';
import { User, AppTab } from '@/lib/types';
import {
  Search,
  X,
  Bookmark,
  LogOut,
  Newspaper,
  CalendarClock,
  Clapperboard,
  HardDriveDownload,
  Keyboard,
  MoreHorizontal,
} from 'lucide-react';
import { ThemeToggle } from '@/components/ThemeToggle';

interface AppShellProps {
  activeTab: AppTab;
  setActiveTab: (tab: AppTab) => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  onOpenBackupModal: () => void;
  onOpenShortcutsModal?: () => void;
  totalResources: number;
  user: User | null;
  onOpenAuthModal: (mode?: 'login' | 'signup') => void;
  onLogout: () => void;
  children: React.ReactNode;
}

const NAV: { tab: AppTab; label: string; short: string; Icon: typeof Bookmark }[] = [
  { tab: 'vault', label: 'Vault', short: 'Vault', Icon: Bookmark },
  { tab: 'news', label: 'Daily Digest', short: 'Digest', Icon: Newspaper },
  { tab: 'schedule', label: 'Schedule', short: 'Schedule', Icon: CalendarClock },
  { tab: 'scripts', label: 'Scripts', short: 'Scripts', Icon: Clapperboard },
];

const SEARCH_PLACEHOLDER: Partial<Record<AppTab, string>> = {
  vault: 'Search links',
  news: 'Search articles',
  scripts: 'Search scripts',
};

const GoogleMark = () => (
  <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
  </svg>
);

const Avatar: React.FC<{ user: User; size?: string }> = ({ user, size = 'w-8 h-8' }) => {
  const initial = (user.name || user.email || '?').charAt(0).toUpperCase();
  return user.avatarUrl ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={user.avatarUrl} alt="" className={`${size} rounded-full object-cover shrink-0`} />
  ) : (
    <span className={`${size} rounded-full bg-indigo-600 text-white text-xs font-semibold flex items-center justify-center shrink-0`}>
      {initial}
    </span>
  );
};

const Logo: React.FC = () => (
  <span className="flex items-center gap-2.5">
    <span className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center shrink-0">
      <Bookmark className="w-4 h-4" color="#fff" />
    </span>
    <span className="text-[15px] font-semibold tracking-tight text-zinc-50">ResoVault</span>
  </span>
);

/** Utility rows shared by the desktop sidebar and the phone menu. */
const UtilityItems: React.FC<{
  onOpenBackupModal: () => void;
  onOpenShortcutsModal?: () => void;
  onDone?: () => void;
  showShortcuts: boolean;
}> = ({ onOpenBackupModal, onOpenShortcutsModal, onDone, showShortcuts }) => {
  const row =
    'w-full flex items-center gap-2.5 h-9 px-2.5 rounded-lg text-sm text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/60 transition-colors cursor-pointer';
  return (
    <>
      <button
        type="button"
        className={row}
        onClick={() => {
          onDone?.();
          onOpenBackupModal();
        }}
      >
        <HardDriveDownload className="w-4 h-4" />
        Backup &amp; export
      </button>
      {showShortcuts && onOpenShortcutsModal && (
        <button
          type="button"
          className={row}
          onClick={() => {
            onDone?.();
            onOpenShortcutsModal();
          }}
        >
          <Keyboard className="w-4 h-4" />
          Keyboard shortcuts
          <kbd className="ml-auto text-[11px] font-mono text-zinc-500">?</kbd>
        </button>
      )}
    </>
  );
};

export const AppShell: React.FC<AppShellProps> = ({
  activeTab,
  setActiveTab,
  searchQuery,
  setSearchQuery,
  onOpenBackupModal,
  onOpenShortcutsModal,
  totalResources,
  user,
  onOpenAuthModal,
  onLogout,
  children,
}) => {
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const placeholder = SEARCH_PLACEHOLDER[activeTab];

  // '/' focuses search, Escape clears it
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const tag = document.activeElement?.tagName;
      if (e.key === '/' && tag !== 'INPUT' && tag !== 'TEXTAREA') {
        if (!searchInputRef.current || searchInputRef.current.offsetParent === null) return;
        e.preventDefault();
        searchInputRef.current.focus();
      } else if (e.key === 'Escape' && document.activeElement === searchInputRef.current) {
        setSearchQuery('');
        searchInputRef.current?.blur();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [setSearchQuery]);

  // Close the phone menu on outside click
  useEffect(() => {
    if (!menuOpen) return;
    const onDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [menuOpen]);

  const searchField = (id: string, autoRef: boolean) =>
    placeholder ? (
      <div className="relative w-full">
        <label htmlFor={id} className="sr-only">
          {placeholder}
        </label>
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500 pointer-events-none" />
        <input
          id={id}
          ref={autoRef ? searchInputRef : undefined}
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder={placeholder}
          className="w-full h-10 pl-9 pr-9 bg-zinc-900 text-zinc-100 placeholder-zinc-500 text-base md:text-sm rounded-lg border border-zinc-800 hover:border-zinc-700 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-colors [&::-webkit-search-cancel-button]:hidden"
        />
        {searchQuery ? (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            className="absolute right-1.5 top-1/2 -translate-y-1/2 w-7 h-7 flex items-center justify-center rounded-md text-zinc-500 hover:text-zinc-200 cursor-pointer"
            aria-label="Clear search"
          >
            <X className="w-4 h-4" />
          </button>
        ) : (
          <kbd className="hidden md:flex absolute right-2.5 top-1/2 -translate-y-1/2 h-5 px-1.5 items-center text-[11px] font-mono text-zinc-500 border border-zinc-800 rounded">
            /
          </kbd>
        )}
      </div>
    ) : null;

  return (
    <div className="min-h-screen flex bg-zinc-950 text-zinc-100">
      {/* Desktop sidebar */}
      <aside className="hidden md:flex fixed inset-y-0 left-0 w-60 flex-col border-r border-zinc-800 bg-zinc-900/50 z-30">
        <div className="h-16 px-5 flex items-center">
          <Logo />
        </div>

        <nav aria-label="Sections" className="px-3 pt-2 flex-1 overflow-y-auto">
          {NAV.map(({ tab, label, Icon }, i) => {
            const active = activeTab === tab;
            return (
              <React.Fragment key={tab}>
                {i === 1 && <div className="my-3 mx-2.5 border-t border-zinc-800" />}
                <button
                  type="button"
                  onClick={() => setActiveTab(tab)}
                  aria-current={active ? 'page' : undefined}
                  className={`w-full flex items-center gap-2.5 h-9 px-2.5 mb-0.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-zinc-800 text-zinc-50'
                      : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/60'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${active ? 'text-indigo-400' : ''}`} />
                  {label}
                  {tab === 'vault' && totalResources > 0 && (
                    <span className="ml-auto text-xs tabular-nums text-zinc-500">{totalResources}</span>
                  )}
                </button>
              </React.Fragment>
            );
          })}
        </nav>

        <div className="px-3 pb-4 pt-3 border-t border-zinc-800 space-y-1">
          <UtilityItems
            onOpenBackupModal={onOpenBackupModal}
            onOpenShortcutsModal={onOpenShortcutsModal}
            showShortcuts
          />
          <ThemeToggle className="mt-2" />
          <div className="pt-3">
            {user ? (
              <div className="flex items-center gap-2.5 px-1">
                <Avatar user={user} />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-zinc-100 truncate">{user.name || user.email.split('@')[0]}</p>
                  <p className="text-xs text-zinc-500 truncate">{user.email}</p>
                </div>
                <button
                  type="button"
                  onClick={onLogout}
                  className="w-8 h-8 flex items-center justify-center rounded-lg text-zinc-500 hover:text-rose-400 hover:bg-zinc-800/60 transition-colors cursor-pointer"
                  title="Log out"
                  aria-label="Log out"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => onOpenAuthModal('login')}
                className="w-full h-10 flex items-center justify-center gap-2 rounded-lg bg-zinc-50 hover:bg-zinc-200 text-zinc-950 text-sm font-medium transition-colors cursor-pointer"
              >
                <GoogleMark />
                Sign in with Google
              </button>
            )}
          </div>
        </div>
      </aside>

      {/* Content column */}
      <div className="flex-1 min-w-0 md:pl-60 flex flex-col">
        <header className="sticky top-0 z-20 bg-zinc-950/90 backdrop-blur border-b border-zinc-800">
          <div className="h-14 md:h-16 px-4 md:px-8 flex items-center gap-3 max-w-6xl">
            <div className="md:hidden shrink-0">
              <span className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center">
                <Bookmark className="w-4 h-4" color="#fff" />
              </span>
            </div>
            <div className="flex-1 min-w-0 md:max-w-lg">
              {searchField('app-search', true) ?? (
                <p className="md:hidden text-[15px] font-semibold tracking-tight text-zinc-50">ResoVault</p>
              )}
            </div>

            {/* Phone: account + utilities menu */}
            <div className="md:hidden relative shrink-0" ref={menuRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((o) => !o)}
                aria-expanded={menuOpen}
                aria-label="Account and settings"
                className="w-10 h-10 flex items-center justify-center rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/60 cursor-pointer"
              >
                {user ? <Avatar user={user} size="w-7 h-7" /> : <MoreHorizontal className="w-5 h-5" />}
              </button>
              {menuOpen && (
                <div className="absolute right-0 top-12 w-72 max-w-[calc(100vw-2rem)] bg-zinc-900 border border-zinc-800 rounded-xl shadow-[0_12px_32px_-8px_rgba(0,0,0,0.35)] p-2 z-40">
                  {user ? (
                    <div className="flex items-center gap-2.5 px-2.5 py-2 mb-1">
                      <Avatar user={user} />
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-zinc-100 truncate">{user.name || user.email.split('@')[0]}</p>
                        <p className="text-xs text-zinc-500 truncate">{user.email}</p>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onOpenAuthModal('login');
                      }}
                      className="w-full h-10 mb-2 flex items-center justify-center gap-2 rounded-lg bg-zinc-50 hover:bg-zinc-200 text-zinc-950 text-sm font-medium cursor-pointer"
                    >
                      <GoogleMark />
                      Sign in with Google
                    </button>
                  )}
                  <UtilityItems
                    onOpenBackupModal={onOpenBackupModal}
                    onDone={() => setMenuOpen(false)}
                    showShortcuts={false}
                  />
                  <div className="px-1 py-2">
                    <ThemeToggle />
                  </div>
                  {user && (
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onLogout();
                      }}
                      className="w-full flex items-center gap-2.5 h-9 px-2.5 rounded-lg text-sm text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                    >
                      <LogOut className="w-4 h-4" />
                      Log out
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </header>

        {children}
      </div>

      {/* Phone bottom tab bar */}
      <nav
        aria-label="Sections"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-zinc-900/95 backdrop-blur border-t border-zinc-800 pb-[env(safe-area-inset-bottom)]"
      >
        <div className="grid grid-cols-4 h-16">
          {NAV.map(({ tab, short, Icon }) => {
            const active = activeTab === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                aria-current={active ? 'page' : undefined}
                className={`flex flex-col items-center justify-center gap-1 text-[11px] font-medium cursor-pointer transition-colors ${
                  active ? 'text-indigo-400' : 'text-zinc-500 hover:text-zinc-200'
                }`}
              >
                <Icon className="w-5 h-5" />
                {short}
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
};
