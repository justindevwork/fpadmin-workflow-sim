import { useEffect, useMemo, useState } from 'react';
import { BookOpen, Search, X } from 'lucide-react';
import { AU_FP_GLOSSARY_GROUPS, TOTAL_GLOSSARY_COUNT } from '../data/auTerms';

interface AuTermsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

export function AuTermsDrawer({ isOpen, onClose }: AuTermsDrawerProps) {
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const filteredGroups = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return AU_FP_GLOSSARY_GROUPS;
    return AU_FP_GLOSSARY_GROUPS.map((group) => ({
      heading: group.heading,
      entries: group.entries.filter(
        (item) =>
          item.term.toLowerCase().includes(q) ||
          item.definition.toLowerCase().includes(q) ||
          group.heading.toLowerCase().includes(q),
      ),
    })).filter((group) => group.entries.length > 0);
  }, [query]);

  const filteredCount = useMemo(
    () => filteredGroups.reduce((sum, group) => sum + group.entries.length, 0),
    [filteredGroups],
  );

  if (!isOpen) return null;

  return (
    <div
      className="wb-backdrop fixed inset-0 z-50 flex justify-end"
      onClick={onClose}
      role="presentation"
    >
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="au-terms-drawer-title"
        onClick={(e) => e.stopPropagation()}
        className="wb-drawer-panel w-full max-w-md h-full flex flex-col"
      >
        {/* Header */}
        <div className="wb-header px-5 py-4 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <BookOpen
              className="w-4 h-4 wb-text-highlight-on-dark shrink-0"
              aria-hidden="true"
            />
            <h2
              id="au-terms-drawer-title"
              className="text-sm font-bold tracking-tight text-[var(--text-on-dark)] whitespace-nowrap"
            >
              Glossary (AU Terms)
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close glossary"
            className="wb-btn-header inline-flex items-center justify-center w-8 h-8 rounded-[var(--radius-sm)] shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Search & Context Bar */}
        <div className="px-5 py-3 border-b border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)] space-y-2 shrink-0">
          <p className="text-xs text-[var(--text-muted)] leading-snug">
            Plain-English reference for common Australian financial planning administration terms.
          </p>
          <div className="relative flex items-center">
            <Search
              className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter terms (e.g. NDB, ATOI, OMT, s26AH)..."
              aria-label="Filter glossary terms"
              className="wb-input-number w-full pl-8 pr-3 py-1.5 text-xs"
            />
          </div>
        </div>

        {/* Scrollable Grouped Definitions */}
        <div className="wb-scroll flex-1 overflow-y-auto px-5 py-4 space-y-5">
          {filteredGroups.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)] py-6 text-center">
              No matching terms found for &ldquo;{query}&rdquo;.
            </p>
          ) : (
            filteredGroups.map((group) => (
              <section key={group.heading} className="space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--brand-secondary)] border-b border-[var(--border-subtle)] pb-1">
                  {group.heading}
                </h3>
                <div className="divide-y divide-[var(--border-subtle)]">
                  {group.entries.map((entry) => (
                    <div key={entry.term} className="py-2.5 first:pt-1 last:pb-0 space-y-1">
                      <h4 className="text-[13px] font-semibold text-[var(--brand-primary)]">
                        {entry.term}
                      </h4>
                      <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                        {entry.definition}
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)] flex items-center justify-between gap-2 shrink-0">
          <span className="wb-tabular text-xs text-[var(--text-muted)]">
            {filteredCount} of {TOTAL_GLOSSARY_COUNT} terms
          </span>
          <button
            type="button"
            onClick={onClose}
            className="wb-btn-secondary rounded-[var(--radius-sm)] px-3 py-1.5 text-xs font-semibold whitespace-nowrap cursor-pointer"
          >
            Close
          </button>
        </div>
      </aside>
    </div>
  );
}
