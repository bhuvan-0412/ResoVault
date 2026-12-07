'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Tag as TagIcon, X, Check, ChevronDown, LayoutGrid, List, CheckSquare, ArrowUpDown } from 'lucide-react';
import { SortOption, ViewMode } from '@/lib/types';

interface StatsBarProps {
  totalResources: number;
  filteredResourcesCount: number;
  allTags: string[];
  selectedTags: string[];
  onToggleTag: (tag: string) => void;
  onClearTags: () => void;
  tagFilterMode: 'AND' | 'OR';
  setTagFilterMode: (mode: 'AND' | 'OR') => void;
  sortOption: SortOption;
  setSortOption: (sort: SortOption) => void;
  viewMode: ViewMode;
  setViewMode: (mode: ViewMode) => void;
  isSelectMode: boolean;
  onToggleSelectMode: () => void;
  /** Set only while a search, folder or tag filter is active. */
  onClearFilters?: () => void;
}

const SORT_LABELS: Record<SortOption, string> = {
  newest: 'Newest',
  oldest: 'Oldest',
  'title-asc': 'Title A–Z',
  'title-desc': 'Title Z–A',
  mru: 'Recently opened',
  'most-used': 'Most opened',
  'least-used': 'Least opened',
};

const control =
  'h-9 flex items-center gap-1.5 px-3 rounded-lg border text-[13px] font-medium transition-colors cursor-pointer';
const controlIdle = 'border-zinc-800 text-zinc-300 hover:border-zinc-700 hover:text-zinc-100';

/** The Vault toolbar: result count, tag filter, sort, view and multi-select on one line. */
export const StatsBar: React.FC<StatsBarProps> = ({
  totalResources,
  filteredResourcesCount,
  allTags,
  selectedTags,
  onToggleTag,
  onClearTags,
  tagFilterMode,
  setTagFilterMode,
  sortOption,
  setSortOption,
  viewMode,
  setViewMode,
  isSelectMode,
  onToggleSelectMode,
  onClearFilters,
}) => {
  const [isTagDropdownOpen, setIsTagDropdownOpen] = useState(false);
  const [tagSearch, setTagSearch] = useState('');
  const tagDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isTagDropdownOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (tagDropdownRef.current && !tagDropdownRef.current.contains(e.target as Node)) {
        setIsTagDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isTagDropdownOpen]);

  const filteredTagsList = allTags.filter((t) => t.toLowerCase().includes(tagSearch.toLowerCase().trim()));
  const filtered = filteredResourcesCount !== totalResources;

  const modeSwitch = (
    <div className="flex items-center p-0.5 rounded-md border border-zinc-800">
      {(['AND', 'OR'] as const).map((mode) => (
        <button
          key={mode}
          type="button"
          onClick={() => setTagFilterMode(mode)}
          aria-pressed={tagFilterMode === mode}
          title={mode === 'AND' ? 'Links must have every selected tag' : 'Links can have any selected tag'}
          className={`h-6 px-2 rounded text-[11px] font-semibold cursor-pointer ${
            tagFilterMode === mode ? 'bg-zinc-800 text-zinc-50' : 'text-zinc-500 hover:text-zinc-200'
          }`}
        >
          {mode === 'AND' ? 'All' : 'Any'}
        </button>
      ))}
    </div>
  );

  return (
    <div className="mb-5 space-y-2.5">
      <div className="flex items-center gap-2 flex-wrap">
        <p className="text-[13px] text-zinc-500 mr-auto tabular-nums flex items-center gap-2">
          <span>
            {filtered ? (
              <>
                <span className="text-zinc-200 font-medium">{filteredResourcesCount}</span> of {totalResources} links
              </>
            ) : (
              <>
                <span className="text-zinc-200 font-medium">{totalResources}</span> link{totalResources === 1 ? '' : 's'}
              </>
            )}
          </span>
          {onClearFilters && (
            <button
              type="button"
              onClick={onClearFilters}
              className="text-indigo-400 hover:text-indigo-300 font-medium cursor-pointer"
            >
              Clear filters
            </button>
          )}
        </p>

        {/* Tag filter */}
        <div className="relative" ref={tagDropdownRef}>
          <button
            type="button"
            onClick={() => setIsTagDropdownOpen((o) => !o)}
            aria-expanded={isTagDropdownOpen}
            className={`${control} ${
              selectedTags.length > 0 ? 'border-indigo-500/50 text-indigo-300 bg-indigo-500/10' : controlIdle
            }`}
          >
            <TagIcon className="w-4 h-4" />
            <span className="hidden sm:inline">{selectedTags.length > 0 ? `Tags · ${selectedTags.length}` : 'Tags'}</span>
            <span className="sm:hidden">{selectedTags.length > 0 ? selectedTags.length : ''}</span>
            <ChevronDown className="w-3.5 h-3.5 text-zinc-500" />
          </button>

          {isTagDropdownOpen && (
            <div className="absolute left-0 sm:left-auto sm:right-0 mt-2 w-64 max-w-[calc(100vw-2rem)] bg-zinc-900 border border-zinc-800 rounded-xl shadow-[0_12px_32px_-8px_rgba(0,0,0,0.35)] p-2 z-40">
              <input
                type="text"
                value={tagSearch}
                onChange={(e) => setTagSearch(e.target.value)}
                placeholder="Find a tag"
                aria-label="Find a tag"
                className="w-full h-9 px-2.5 mb-2 bg-zinc-950 text-zinc-100 placeholder-zinc-500 text-base sm:text-sm rounded-lg border border-zinc-800 focus:outline-none focus:border-indigo-500"
                autoFocus
              />
              <div className="flex items-center justify-between px-1 pb-2 mb-1 border-b border-zinc-800 text-xs text-zinc-500">
                <span>Match</span>
                {modeSwitch}
              </div>
              <div className="max-h-56 overflow-y-auto">
                {filteredTagsList.length > 0 ? (
                  filteredTagsList.map((tag) => {
                    const isSelected = selectedTags.includes(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => onToggleTag(tag)}
                        aria-pressed={isSelected}
                        className={`w-full flex items-center justify-between h-8 px-2 rounded-md text-sm cursor-pointer ${
                          isSelected ? 'text-indigo-300 bg-indigo-500/10' : 'text-zinc-300 hover:bg-zinc-800/60'
                        }`}
                      >
                        <span className="truncate">#{tag}</span>
                        {isSelected && <Check className="w-4 h-4" />}
                      </button>
                    );
                  })
                ) : (
                  <p className="py-4 text-center text-zinc-500 text-sm">No tags match</p>
                )}
              </div>
              {selectedTags.length > 0 && (
                <button
                  type="button"
                  onClick={onClearTags}
                  className="w-full mt-1 pt-2 border-t border-zinc-800 text-xs text-zinc-400 hover:text-zinc-100 text-left px-1 cursor-pointer"
                >
                  Clear {selectedTags.length} selected
                </button>
              )}
            </div>
          )}
        </div>

        {/* Sort */}
        <label className={`${control} ${controlIdle} relative`}>
          <ArrowUpDown className="w-4 h-4 text-zinc-500" />
          <span className="sr-only">Sort links</span>
          <span className="hidden sm:inline pointer-events-none">{SORT_LABELS[sortOption]}</span>
          <ChevronDown className="hidden sm:block w-3.5 h-3.5 text-zinc-500 pointer-events-none" />
          <select
            value={sortOption}
            onChange={(e) => setSortOption(e.target.value as SortOption)}
            className="absolute inset-0 opacity-0 cursor-pointer"
          >
            {(Object.keys(SORT_LABELS) as SortOption[]).map((opt) => (
              <option key={opt} value={opt}>
                {SORT_LABELS[opt]}
              </option>
            ))}
          </select>
        </label>

        {/* View */}
        <div className="h-9 flex items-center p-0.5 rounded-lg border border-zinc-800" role="radiogroup" aria-label="Layout">
          {([
            ['grid', LayoutGrid, 'Cards'],
            ['list', List, 'List'],
          ] as const).map(([mode, Icon, label]) => (
            <button
              key={mode}
              type="button"
              role="radio"
              aria-checked={viewMode === mode}
              onClick={() => setViewMode(mode)}
              title={label}
              aria-label={label}
              className={`w-8 h-full flex items-center justify-center rounded-md cursor-pointer transition-colors ${
                viewMode === mode ? 'bg-zinc-800 text-zinc-50' : 'text-zinc-500 hover:text-zinc-200'
              }`}
            >
              <Icon className="w-4 h-4" />
            </button>
          ))}
        </div>

        {/* Multi-select */}
        <button
          type="button"
          onClick={onToggleSelectMode}
          aria-pressed={isSelectMode}
          title="Select several links (s)"
          className={`${control} ${isSelectMode ? 'bg-indigo-600 border-indigo-600 text-white' : controlIdle}`}
        >
          <CheckSquare className="w-4 h-4" />
          <span className="hidden sm:inline">{isSelectMode ? 'Done' : 'Select'}</span>
        </button>
      </div>

      {/* Active tag chips */}
      {selectedTags.length > 0 && (
        <div className="flex items-center gap-1.5 flex-wrap">
          {selectedTags.length > 1 && modeSwitch}
          {selectedTags.map((t) => (
            <span
              key={t}
              className="inline-flex items-center gap-1 h-7 pl-2.5 pr-1 rounded-full text-xs font-medium bg-indigo-500/10 text-indigo-300 border border-indigo-500/30"
            >
              #{t}
              <button
                type="button"
                onClick={() => onToggleTag(t)}
                className="w-5 h-5 flex items-center justify-center rounded-full hover:bg-indigo-500/20 cursor-pointer"
                aria-label={`Remove tag ${t}`}
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          ))}
          <button type="button" onClick={onClearTags} className="text-xs text-zinc-500 hover:text-zinc-200 px-1 cursor-pointer">
            Clear
          </button>
        </div>
      )}
    </div>
  );
};
