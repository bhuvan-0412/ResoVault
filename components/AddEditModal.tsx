'use client';

import React, { useState, useEffect } from 'react';
import { X, Plus, Tag as TagIcon, Folder, Link as LinkIcon, FileText, Check, AlertCircle, Sparkles, Loader2 } from 'lucide-react';
import { Resource } from '@/lib/types';
import { normalizeUrl, getDomain } from '@/lib/utils';
import { fetchUrlMetadata } from '@/lib/storage';
import {
  FOLDER_NAMES,
  NEEDS_REVIEW_TAG,
  TOPIC_TAGS,
  TYPE_TAGS,
  isGenericTitle,
  normalizeTag,
} from '@/lib/link-taxonomy';

interface AddEditModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (resourceData: Omit<Resource, 'id' | 'createdAt' | 'updatedAt'> | Resource) => void;
  existingCategories: string[];
  existingTags: string[];
  existingResources?: Resource[];
  editingResource?: Resource | null;
}

export const AddEditModal: React.FC<AddEditModalProps> = ({
  isOpen,
  onClose,
  onSave,
  existingCategories,
  existingTags,
  existingResources = [],
  editingResource,
}) => {
  const [url, setUrl] = useState('');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('');
  const [isCreatingNewCategory, setIsCreatingNewCategory] = useState(false);
  const [newCategoryInput, setNewCategoryInput] = useState('');
  const [tagInput, setTagInput] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState<{ url?: string; title?: string }>({});
  const [isFetchingMeta, setIsFetchingMeta] = useState(false);
  const [targetUpdateId, setTargetUpdateId] = useState<string | null>(null);
  const [forceAllowDuplicate, setForceAllowDuplicate] = useState(false);

  // The user's own folders in their saved order. A standard folder the user deleted or renamed is
  // not offered, so saving a link cannot recreate it. The 11 standard ones are only a fallback.
  const folderOptions = React.useMemo(
    () => (existingCategories.length > 0 ? existingCategories : [...FOLDER_NAMES]),
    [existingCategories]
  );
  // Read when the dialog opens, without resetting the form whenever the folder list refreshes
  const defaultFolderRef = React.useRef(folderOptions[0]);
  useEffect(() => {
    defaultFolderRef.current = folderOptions[0];
  }, [folderOptions]);

  // Detect duplicate URL
  const duplicateMatch = React.useMemo(() => {
    if (!url.trim() || forceAllowDuplicate) return null;
    const norm = normalizeUrl(url);
    if (!norm) return null;
    return (
      existingResources.find(
        (r) =>
          r.id !== editingResource?.id &&
          r.id !== targetUpdateId &&
          normalizeUrl(r.url) === norm
      ) || null
    );
  }, [url, existingResources, editingResource, targetUpdateId, forceAllowDuplicate]);

  // Populate form when editing or resetting
  useEffect(() => {
    setTargetUpdateId(null);
    setForceAllowDuplicate(false);
    if (editingResource) {
      setUrl(editingResource.url);
      setTitle(editingResource.title);
      setCategory(editingResource.category);
      setIsCreatingNewCategory(false);
      setNewCategoryInput('');
      setTags(editingResource.tags || []);
      setNotes(editingResource.notes || '');
    } else {
      setUrl('');
      setTitle('');
      // Default to the user's first folder
      setCategory(defaultFolderRef.current);
      setIsCreatingNewCategory(false);
      setNewCategoryInput('');
      setTags([]);
      setNotes('');
    }
    setErrors({});
  }, [editingResource, isOpen]);

  if (!isOpen) return null;

  // Auto fetch metadata (Open Graph / YouTube oEmbed)
  const handleAutoFetch = async (targetUrl?: string) => {
    const raw = targetUrl || url;
    const normalized = normalizeUrl(raw);
    if (!normalized || !normalized.includes('.')) return;

    setIsFetchingMeta(true);
    try {
      const meta = await fetchUrlMetadata(normalized);
      if (meta) {
        const appliedFromMeta = Boolean(meta.title) && (!title.trim() || Boolean(targetUrl));
        if (appliedFromMeta) {
          setTitle(meta.title);
        }
        if (meta.description && (!notes.trim() || targetUrl)) {
          setNotes(meta.description);
        }
        // needs-review only when the resulting title is generic or empty
        const resultingTitle = appliedFromMeta ? meta.title : title;
        const needsReview = appliedFromMeta
          ? !meta.isSpecificTitle || isGenericTitle(resultingTitle, normalized)
          : !resultingTitle.trim() || isGenericTitle(resultingTitle, normalized);
        setTags((prev) => {
          const without = prev.filter((t) => t !== NEEDS_REVIEW_TAG);
          return needsReview ? [...without, NEEDS_REVIEW_TAG] : without;
        });
      } else if (!title.trim()) {
        const domain = getDomain(raw);
        if (domain) {
          const cleanDomain = domain.split('.')[0];
          setTitle(cleanDomain.charAt(0).toUpperCase() + cleanDomain.slice(1));
          setTags((prev) => (prev.includes(NEEDS_REVIEW_TAG) ? prev : [...prev, NEEDS_REVIEW_TAG]));
        }
      }
    } catch {
      if (!title.trim()) {
        const domain = getDomain(raw);
        if (domain) {
          const cleanDomain = domain.split('.')[0];
          setTitle(cleanDomain.charAt(0).toUpperCase() + cleanDomain.slice(1));
          setTags((prev) => (prev.includes(NEEDS_REVIEW_TAG) ? prev : [...prev, NEEDS_REVIEW_TAG]));
        }
      }
    } finally {
      setIsFetchingMeta(false);
    }
  };

  // Auto suggest title from URL on blur
  const handleUrlBlur = () => {
    if (url.trim() && !title.trim()) {
      handleAutoFetch();
    }
  };

  // Add tag chip
  const handleAddTag = (tagToAdd: string) => {
    const trimmed = normalizeTag(tagToAdd);
    if (trimmed && !tags.includes(trimmed)) {
      setTags([...tags, trimmed]);
    }
    setTagInput('');
  };

  // Suggestion chips toggle: click adds, click again removes
  const handleToggleSuggestedTag = (tag: string) => {
    setTags((prev) => (prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]));
  };

  // Editing the title clears needs-review once the title is no longer generic
  const handleTitleChange = (value: string) => {
    setTitle(value);
    if (value.trim() && !isGenericTitle(value, url)) {
      setTags((prev) => (prev.includes(NEEDS_REVIEW_TAG) ? prev.filter((t) => t !== NEEDS_REVIEW_TAG) : prev));
    }
  };

  const handleTagKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      handleAddTag(tagInput);
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setTags(tags.filter((t) => t !== tagToRemove));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const newErrors: { url?: string; title?: string } = {};

    const normalized = normalizeUrl(url);
    if (!normalized) {
      newErrors.url = 'URL is required';
      setErrors(newErrors);
      return;
    }

    let finalTitle = title.trim();
    let currentTags = [...tags];

    // A title the user supplied decides needs-review on its own. The site-name fallback
    // ("Docs", "Photos", ...) still counts as generic, so those links stay flagged.
    if (finalTitle) {
      currentTags = currentTags.filter((t) => t !== NEEDS_REVIEW_TAG);
      if (isGenericTitle(finalTitle, normalized)) currentTags.push(NEEDS_REVIEW_TAG);
    }

    // If title is missing, automatically extract it instead of requiring manual entry
    if (!finalTitle) {
      setIsFetchingMeta(true);
      try {
        const meta = await fetchUrlMetadata(normalized);
        if (meta && meta.title) {
          finalTitle = meta.title.trim();
          if (!meta.isSpecificTitle) {
            if (!currentTags.includes(NEEDS_REVIEW_TAG)) currentTags.push(NEEDS_REVIEW_TAG);
          } else {
            currentTags = currentTags.filter((t) => t !== NEEDS_REVIEW_TAG);
          }
        }
      } catch {
        // ignore
      } finally {
        setIsFetchingMeta(false);
      }

      if (!finalTitle) {
        const domain = getDomain(normalized);
        const cleanDomain = domain.split('.')[0] || 'Resource';
        finalTitle = cleanDomain.charAt(0).toUpperCase() + cleanDomain.slice(1);
        if (!currentTags.includes(NEEDS_REVIEW_TAG)) currentTags.push(NEEDS_REVIEW_TAG);
      }
    }

    const finalCategory = isCreatingNewCategory
      ? (newCategoryInput.trim() || 'General')
      : (category.trim() || 'General');

    const updateBase = editingResource || (targetUpdateId ? existingResources.find((r) => r.id === targetUpdateId) : null);

    const resourcePayload = updateBase
      ? {
          ...updateBase,
          url: normalized,
          title: finalTitle,
          category: finalCategory,
          tags: currentTags,
          notes: notes.trim(),
        }
      : {
          url: normalized,
          title: finalTitle,
          category: finalCategory,
          tags: currentTags,
          notes: notes.trim(),
        };

    onSave(resourcePayload);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden flex flex-col max-h-[92vh] sm:max-h-[90vh]">
        
        {/* Modal Header */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-3.5 sm:py-4 border-b border-zinc-800 bg-zinc-950/50">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
              <LinkIcon className="w-4 h-4" />
            </div>
            <h2 className="text-base sm:text-lg font-bold text-zinc-100">
              {editingResource || targetUpdateId ? 'Edit Resource' : 'Add New Resource'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[36px] min-h-[36px] p-2 rounded-lg text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800 transition-colors flex items-center justify-center cursor-pointer"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Form Body */}
        <form onSubmit={handleSubmit} className="p-4 sm:p-6 overflow-y-auto space-y-4 flex-1">
          
          {/* Duplicate Warning Banner */}
          {duplicateMatch && (
            <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs space-y-2.5 animate-in fade-in duration-150">
              <div className="flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-amber-200">
                    Duplicate Link Found in Vault!
                  </p>
                  <p className="text-zinc-300 mt-0.5 leading-relaxed">
                    This URL matches <strong className="text-zinc-50">&quot;{duplicateMatch.title}&quot;</strong> in folder <strong className="text-indigo-300">&quot;{duplicateMatch.category}&quot;</strong>.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 pt-1 flex-wrap">
                <button
                  type="button"
                  onClick={() => {
                    setTargetUpdateId(duplicateMatch.id);
                    setTitle(duplicateMatch.title);
                    setCategory(duplicateMatch.category);
                    setTags(duplicateMatch.tags || []);
                    setNotes(duplicateMatch.notes || '');
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-medium cursor-pointer shadow-sm active:scale-95"
                >
                  Update Existing Entry
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-2.5 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-medium cursor-pointer"
                >
                  Skip &amp; Close
                </button>
                <button
                  type="button"
                  onClick={() => setForceAllowDuplicate(true)}
                  className="text-zinc-400 hover:text-zinc-200 text-[11px] underline ml-auto cursor-pointer"
                >
                  Add duplicate anyway
                </button>
              </div>
            </div>
          )}

          {/* URL Field (Required) */}
          <div>
            <div className="flex items-center justify-between mb-1.5 flex-wrap gap-1">
              <label className="block text-xs font-semibold text-zinc-300 uppercase tracking-wider">
                URL / Link <span className="text-rose-400">*</span>
              </label>
              {url.trim() && (
                <button
                  type="button"
                  onClick={() => handleAutoFetch()}
                  disabled={isFetchingMeta}
                  className="text-xs font-medium text-indigo-400 hover:text-indigo-300 flex items-center gap-1 transition-colors disabled:opacity-60 cursor-pointer"
                  title="Auto-fetch Title & Notes using Open Graph or YouTube oEmbed"
                >
                  {isFetchingMeta ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Fetching info...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Auto-fetch info</span>
                    </>
                  )}
                </button>
              )}
            </div>
            <div className="relative">
              <input
                type="text"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                onPaste={(e) => {
                  const pastedText = e.clipboardData.getData('text');
                  if (pastedText && (!title.trim() || !notes.trim())) {
                    setTimeout(() => handleAutoFetch(pastedText), 50);
                  }
                }}
                onBlur={handleUrlBlur}
                placeholder="e.g. https://youtube.com/watch?v=... or github.com/user/repo"
                className={`w-full px-3.5 py-2.5 bg-zinc-950 text-zinc-100 placeholder-zinc-500 text-base sm:text-sm rounded-xl border ${
                  errors.url ? 'border-rose-500/80 focus:ring-rose-500/20' : 'border-zinc-800 focus:border-indigo-500/80 focus:ring-indigo-500/20'
                } focus:outline-none focus:ring-2 transition-all`}
                autoFocus
              />
              {isFetchingMeta && (
                <div className="absolute right-3 top-1/2 -translate-y-1/2">
                  <Loader2 className="w-4 h-4 animate-spin text-indigo-400" />
                </div>
              )}
            </div>
            {errors.url && (
              <p className="mt-1 text-xs text-rose-400 flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5" />
                {errors.url}
              </p>
            )}
          </div>

          {/* Title Field (Auto-extracted or custom) */}
          <div>
            <div className="flex items-center justify-between mb-1.5 flex-wrap gap-1">
              <label className="block text-xs font-semibold text-zinc-300 uppercase tracking-wider">
                Title <span className="text-zinc-500 font-normal lowercase">(auto-extracted if left blank)</span>
              </label>
              {isFetchingMeta && (
                <span className="text-xs text-indigo-400 flex items-center gap-1">
                  <Loader2 className="w-3 h-3 animate-spin" />
                  Auto-extracting...
                </span>
              )}
            </div>
            <input
              type="text"
              value={title}
              onChange={(e) => handleTitleChange(e.target.value)}
              placeholder="Leave blank to auto-fetch, or enter custom title"
              className="w-full px-3.5 py-2.5 bg-zinc-950 text-zinc-100 placeholder-zinc-500 text-base sm:text-sm rounded-xl border border-zinc-800 focus:border-indigo-500/80 focus:ring-indigo-500/20 focus:outline-none focus:ring-2 transition-all"
            />
          </div>

          {/* Category Selector (Existing Dropdown OR Dynamic Custom Category on the fly) */}
          <div>
            <div className="flex items-center justify-between mb-1.5 flex-wrap gap-1">
              <label className="block text-xs font-semibold text-zinc-300 uppercase tracking-wider">
                Category
              </label>
              <button
                type="button"
                onClick={() => {
                  setIsCreatingNewCategory(!isCreatingNewCategory);
                  setNewCategoryInput('');
                }}
                className="text-xs text-indigo-400 hover:text-indigo-300 font-medium flex items-center gap-1 transition-colors cursor-pointer"
              >
                {isCreatingNewCategory ? (
                  'Pick from existing list'
                ) : (
                  <>
                    <Plus className="w-3.5 h-3.5" /> Type new category
                  </>
                )}
              </button>
            </div>

            {isCreatingNewCategory ? (
              <div className="relative">
                <input
                  type="text"
                  value={newCategoryInput}
                  onChange={(e) => setNewCategoryInput(e.target.value)}
                  placeholder="Enter new category name (e.g. Research, Finance, Books)"
                  className="w-full px-3.5 py-2.5 bg-zinc-950 text-zinc-100 placeholder-zinc-500 text-base sm:text-sm rounded-xl border border-indigo-500/60 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none transition-all"
                  autoFocus
                />
              </div>
            ) : (
              <select
                value={category}
                onChange={(e) => {
                  if (e.target.value === '__CREATE_NEW__') {
                    setIsCreatingNewCategory(true);
                    setNewCategoryInput('');
                  } else {
                    setCategory(e.target.value);
                  }
                }}
                className="w-full px-3.5 py-2.5 bg-zinc-950 text-zinc-100 text-base sm:text-sm rounded-xl border border-zinc-800 focus:border-indigo-500/80 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none transition-all cursor-pointer"
              >
                {folderOptions.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
                <option value="__CREATE_NEW__">+ Create a new category...</option>
              </select>
            )}
          </div>

          {/* Tags Field (Optional, Multi Free-text) */}
          <div>
            <label className="block text-xs font-semibold text-zinc-300 uppercase tracking-wider mb-1.5">
              Tags <span className="text-zinc-500 font-normal lowercase">(optional, press Enter to add)</span>
            </label>
            
            {/* Tag Chips Container */}
            <div className="flex flex-wrap gap-1.5 mb-2">
              {tags.map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium bg-zinc-800 text-zinc-200 border border-zinc-700/60"
                >
                  #{tag}
                  <button
                    type="button"
                    onClick={() => handleRemoveTag(tag)}
                    className="hover:text-rose-400 transition-colors cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>

            <div className="relative">
              <input
                type="text"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={handleTagKeyDown}
                placeholder="Type a tag and press Enter, or tap a suggestion below"
                className="w-full px-3.5 py-2.5 bg-zinc-950 text-zinc-100 placeholder-zinc-500 text-base sm:text-sm rounded-xl border border-zinc-800 focus:border-indigo-500/80 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none transition-all"
              />
            </div>

            {/* Taxonomy suggestions: 1 type tag + 1-3 topic tags */}
            <div className="mt-2.5 space-y-2 max-h-40 overflow-y-auto rounded-xl border border-zinc-800/70 bg-zinc-950/60 p-2.5">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">
                  Type <span className="normal-case font-normal">(pick 1)</span>
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {TYPE_TAGS.map((tag) => {
                    const on = tags.includes(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => handleToggleSuggestedTag(tag)}
                        aria-pressed={on}
                        className={`text-[11px] px-2 py-1 rounded-md border transition-colors cursor-pointer ${
                          on
                            ? 'bg-indigo-500/20 text-indigo-200 border-indigo-500/50'
                            : 'text-zinc-400 hover:text-indigo-300 bg-zinc-950/80 hover:bg-zinc-800 border-zinc-800'
                        }`}
                      >
                        {on ? '' : '+'}{tag}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">
                  Topic <span className="normal-case font-normal">(pick 1-3)</span>
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {TOPIC_TAGS.map((tag) => {
                    const on = tags.includes(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => handleToggleSuggestedTag(tag)}
                        aria-pressed={on}
                        className={`text-[11px] px-2 py-1 rounded-md border transition-colors cursor-pointer ${
                          on
                            ? 'bg-emerald-500/20 text-emerald-200 border-emerald-500/50'
                            : 'text-zinc-400 hover:text-emerald-300 bg-zinc-950/80 hover:bg-zinc-800 border-zinc-800'
                        }`}
                      >
                        {on ? '' : '+'}{tag}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Notes Field (Optional) */}
          <div>
            <label className="block text-xs font-semibold text-zinc-300 uppercase tracking-wider mb-1.5">
              Notes <span className="text-zinc-500 font-normal lowercase">(optional description)</span>
            </label>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Short note or summary of what this link contains..."
              className="w-full px-3.5 py-2.5 bg-zinc-950 text-zinc-100 placeholder-zinc-500 text-base sm:text-sm rounded-xl border border-zinc-800 focus:border-indigo-500/80 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none transition-all resize-none"
            />
          </div>

          {/* Footer Actions */}
          <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5 pt-4 border-t border-zinc-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 sm:py-2 text-sm font-medium text-zinc-400 hover:text-zinc-200 transition-colors text-center cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 sm:py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white text-sm font-semibold shadow-lg shadow-indigo-600/25 active:scale-95 transition-all text-center cursor-pointer"
            >
              {editingResource ? 'Save Changes' : 'Add Resource'}
            </button>
          </div>

        </form>
      </div>
    </div>
  );
};
