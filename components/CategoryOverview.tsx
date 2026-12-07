'use client';

import React from 'react';
import { Settings2 } from 'lucide-react';
import { CategoryStat } from '@/lib/types';
import { getCategoryStyle } from '@/lib/utils';

interface CategoryOverviewProps {
  categories: CategoryStat[];
  activeCategory: string | null;
  onSelectCategory: (category: string | null) => void;
  totalCount: number;
  onManageFolders?: () => void;
}

const chip =
  'flex items-center gap-2 h-8 px-3 rounded-full text-[13px] font-medium whitespace-nowrap border transition-colors cursor-pointer shrink-0';
const chipIdle = 'border-zinc-800 text-zinc-400 hover:text-zinc-100 hover:border-zinc-700';
const chipActive = 'bg-zinc-800 border-zinc-700 text-zinc-50';

/** Folder filter: one scrollable row of chips, with folder management at the end. */
export const CategoryOverview: React.FC<CategoryOverviewProps> = ({
  categories,
  activeCategory,
  onSelectCategory,
  totalCount,
  onManageFolders,
}) => {
  return (
    <div className="flex items-center gap-2 mb-4">
      <div
        role="toolbar"
        aria-label="Folders"
        className="flex items-center gap-1.5 overflow-x-auto py-0.5 -mx-4 px-4 md:mx-0 md:px-0 touch-pan-x [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        <button
          type="button"
          onClick={() => onSelectCategory(null)}
          aria-pressed={activeCategory === null}
          className={`${chip} ${activeCategory === null ? chipActive : chipIdle}`}
        >
          All
          <span className="text-xs tabular-nums text-zinc-500">{totalCount}</span>
        </button>

        {categories.map((cat) => {
          const isSelected = activeCategory === cat.name;
          const style = getCategoryStyle(cat.name);
          return (
            <button
              key={cat.name}
              type="button"
              onClick={() => onSelectCategory(isSelected ? null : cat.name)}
              aria-pressed={isSelected}
              className={`${chip} ${isSelected ? chipActive : chipIdle}`}
            >
              <span className={`w-2 h-2 rounded-full shrink-0 ${style.dot}`} />
              {cat.name}
              <span className="text-xs tabular-nums text-zinc-500">{cat.count}</span>
            </button>
          );
        })}
      </div>

      {onManageFolders && (
        <button
          type="button"
          onClick={onManageFolders}
          className="shrink-0 w-8 h-8 flex items-center justify-center rounded-full border border-zinc-800 text-zinc-400 hover:text-zinc-100 hover:border-zinc-700 transition-colors cursor-pointer"
          title="Manage folders"
          aria-label="Manage folders"
        >
          <Settings2 className="w-4 h-4" />
        </button>
      )}
    </div>
  );
};
