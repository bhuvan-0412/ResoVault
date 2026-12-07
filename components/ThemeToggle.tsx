'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Monitor, Moon, Sun } from 'lucide-react';

export type ThemePreference = 'system' | 'light' | 'dark';

const STORAGE_KEY = 'resovault-theme';
const SYNC_EVENT = 'resovault-theme-change';

function readPreference(): ThemePreference {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved === 'light' || saved === 'dark' ? saved : 'system';
  } catch {
    return 'system';
  }
}

function applyTheme(pref: ThemePreference) {
  const dark =
    pref === 'dark' || (pref === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
}

/** Theme preference (system / light / dark), persisted per browser. System follows the OS live. */
export function useTheme() {
  const [preference, setPreferenceState] = useState<ThemePreference>('system');

  useEffect(() => {
    // Read after mount: localStorage is not available during server rendering
    const pref = readPreference();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPreferenceState(pref);
    // Keep every mounted toggle (sidebar and phone menu) in sync
    const onSync = (e: Event) => setPreferenceState((e as CustomEvent<ThemePreference>).detail);
    window.addEventListener(SYNC_EVENT, onSync);
    return () => window.removeEventListener(SYNC_EVENT, onSync);
  }, []);

  useEffect(() => {
    applyTheme(preference);
    if (preference !== 'system') return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => applyTheme('system');
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [preference]);

  const setPreference = useCallback((pref: ThemePreference) => {
    try {
      if (pref === 'system') localStorage.removeItem(STORAGE_KEY);
      else localStorage.setItem(STORAGE_KEY, pref);
    } catch {
      // Private mode: the choice still applies for this visit
    }
    window.dispatchEvent(new CustomEvent<ThemePreference>(SYNC_EVENT, { detail: pref }));
  }, []);

  return { preference, setPreference };
}

const OPTIONS: { value: ThemePreference; label: string; Icon: typeof Sun }[] = [
  { value: 'system', label: 'System', Icon: Monitor },
  { value: 'light', label: 'Light', Icon: Sun },
  { value: 'dark', label: 'Dark', Icon: Moon },
];

/** Three-way segmented control: System / Light / Dark. */
export const ThemeToggle: React.FC<{ className?: string }> = ({ className = '' }) => {
  const { preference, setPreference } = useTheme();

  return (
    <div
      role="radiogroup"
      aria-label="Theme"
      className={`flex items-center gap-0.5 p-0.5 rounded-lg bg-zinc-950 border border-zinc-800 ${className}`}
    >
      {OPTIONS.map(({ value, label, Icon }) => {
        const active = preference === value;
        return (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={label}
            title={label}
            onClick={() => setPreference(value)}
            className={`flex-1 flex items-center justify-center gap-1.5 h-7 px-2 rounded-md text-xs font-medium transition-colors cursor-pointer ${
              active ? 'bg-zinc-800 text-zinc-50' : 'text-zinc-500 hover:text-zinc-200'
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            <span className="sr-only sm:not-sr-only">{label}</span>
          </button>
        );
      })}
    </div>
  );
};
