import React, { useId, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Star, X, Check, ArrowRight } from 'lucide-react';
import { useKitchen } from '../context/KitchenContext';
import type { IngredientCategory } from '../types';

const CATEGORIES: Array<{ id: IngredientCategory; label: string }> = [
  { id: 'vegetables', label: 'Vegetables' },
  { id: 'proteins', label: 'Proteins' },
  { id: 'grains', label: 'Grains' },
  { id: 'dairy', label: 'Dairy' },
  { id: 'pantry', label: 'Pantry' },
];

export function IngredientWorkbench({
  showCta = true,
  compact = false,
}: {
  showCta?: boolean;
  compact?: boolean;
}) {
  const {
    ingredients,
    loading,
    kitchenItems,
    includePantryStaples,
    matchResults,
    addIngredient,
    removeIngredient,
    toggleUseUpFirst,
    clearKitchen,
    setIncludePantryStaples,
  } = useKitchen();

  const [query, setQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<IngredientCategory>('vegetables');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(0);

  const inputId = useId();
  const listboxId = useId();
  const inputRef = useRef<HTMLInputElement>(null);

  const selectedIds = useMemo(
    () => new Set(kitchenItems.map((i) => i.ingredientId)),
    [kitchenItems]
  );

  const ingredientMap = useMemo(
    () => new Map(ingredients.map((i) => [i.id, i])),
    [ingredients]
  );

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return ingredients
      .filter((ing) => {
        if (selectedIds.has(ing.id)) return false;
        if (ing.name.toLowerCase().includes(q)) return true;
        return ing.aliases.some((a) => a.toLowerCase().includes(q));
      })
      .slice(0, 8);
  }, [ingredients, query, selectedIds]);

  const categoryChips = useMemo(() => {
    const rank = { everyday: 0, staple: 1, occasional: 2 };
    return ingredients
      .filter((i) => i.category === activeCategory && !i.isPantryStaple)
      .sort((a, b) => rank[a.commonness] - rank[b.commonness]);
  }, [ingredients, activeCategory]);

  const handleSelectSuggestion = (ingredientId: string) => {
    addIngredient(ingredientId);
    setQuery('');
    setDropdownOpen(false);
    setHighlightedIndex(0);
    inputRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!dropdownOpen || searchResults.length === 0) {
      if (e.key === 'Escape') {
        setQuery('');
        setDropdownOpen(false);
      }
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIndex((prev) => (prev + 1) % searchResults.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIndex((prev) =>
        prev - 1 < 0 ? searchResults.length - 1 : prev - 1
      );
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const chosen = searchResults[highlightedIndex] ?? searchResults[0];
      if (chosen) handleSelectSuggestion(chosen.id);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setDropdownOpen(false);
    }
  };

  const activeDescendantId =
    dropdownOpen && searchResults[highlightedIndex]
      ? `${listboxId}-opt-${searchResults[highlightedIndex].id}`
      : undefined;

  return (
    <section
      aria-label="Kitchen ingredient selector"
      className={`rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-sm ${
        compact ? 'p-4 sm:p-6' : 'p-5 sm:p-8'
      }`}
    >
      <div className="flex flex-col gap-5">
        {/* Search Combobox */}
        <div className="relative">
          <label
            htmlFor={inputId}
            className="mb-2 block text-base font-bold text-[var(--text-primary)]"
          >
            Add ingredients you have
          </label>
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[var(--text-secondary)]"
              aria-hidden="true"
            />
            <input
              ref={inputRef}
              id={inputId}
              type="text"
              role="combobox"
              aria-autocomplete="list"
              aria-expanded={dropdownOpen && searchResults.length > 0}
              aria-controls={listboxId}
              aria-activedescendant={activeDescendantId}
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setDropdownOpen(true);
                setHighlightedIndex(0);
              }}
              onFocus={() => {
                if (query.trim()) setDropdownOpen(true);
              }}
              onBlur={() => {
                setTimeout(() => setDropdownOpen(false), 160);
              }}
              onKeyDown={handleKeyDown}
              placeholder="e.g. eggs, rice, spinach"
              className="min-h-[48px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] py-3 pl-12 pr-4 text-base text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
            />
          </div>

          {dropdownOpen && searchResults.length > 0 && (
            <ul
              id={listboxId}
              role="listbox"
              aria-label="Matching ingredients"
              className="absolute z-20 mt-1.5 max-h-64 w-full overflow-auto rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-1.5 shadow-lg"
            >
              {searchResults.map((ing, idx) => {
                const isHighlighted = idx === highlightedIndex;
                return (
                  <li
                    key={ing.id}
                    id={`${listboxId}-opt-${ing.id}`}
                    role="option"
                    aria-selected={isHighlighted}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      handleSelectSuggestion(ing.id);
                    }}
                    className={`flex min-h-[44px] cursor-pointer items-center justify-between rounded-lg px-3.5 py-2 text-base font-medium ${
                      isHighlighted
                        ? 'bg-[var(--accent-soft)] text-[var(--accent-soft-text)]'
                        : 'text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]'
                    }`}
                  >
                    <span>{ing.name}</span>
                    <span className="text-xs font-semibold uppercase tracking-wide text-[var(--text-secondary)]">
                      {ing.category}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}

          {dropdownOpen && query.trim().length > 1 && searchResults.length === 0 && (
            <p className="mt-2 mb-0 text-sm text-[var(--text-secondary)]">
              No everyday ingredient matched &ldquo;{query.trim()}&rdquo;. Try one
              of the categories below.
            </p>
          )}
        </div>

        {/* Tappable Category Chips */}
        <div>
          <p className="mb-2 text-sm font-semibold text-[var(--text-secondary)]">
            Or tap common items by group:
          </p>
          <div
            role="tablist"
            aria-label="Ingredient categories"
            className="mb-3 flex flex-wrap gap-2"
          >
            {CATEGORIES.map((cat) => {
              const active = activeCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveCategory(cat.id)}
                  className={`min-h-[44px] rounded-xl px-4 py-2 text-sm font-bold transition-colors ${
                    active
                      ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-text)]'
                      : 'border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

          <div
            role="tabpanel"
            aria-label={`${activeCategory} ingredients`}
            className="flex flex-wrap gap-2"
          >
            {loading && (
              <span className="text-sm text-[var(--text-secondary)]">
                Loading ingredients...
              </span>
            )}
            {categoryChips.map((ing) => {
              const isAdded = selectedIds.has(ing.id);
              return (
                <button
                  key={ing.id}
                  type="button"
                  aria-pressed={isAdded}
                  onClick={() =>
                    isAdded ? removeIngredient(ing.id) : addIngredient(ing.id)
                  }
                  className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-full border px-3.5 py-2 text-sm font-semibold transition-colors ${
                    isAdded
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-soft-text)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]'
                  }`}
                >
                  {isAdded ? (
                    <Check className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <span aria-hidden="true">+</span>
                  )}
                  <span>{ing.name}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Ingredients Tag List with "Use up first" star */}
        {kitchenItems.length > 0 && (
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4">
            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
              <p className="m-0 text-sm font-bold text-[var(--text-primary)]">
                In your kitchen ({kitchenItems.length})
              </p>
              <button
                type="button"
                onClick={clearKitchen}
                className="min-h-[44px] rounded-lg px-3 text-sm font-semibold text-[var(--text-secondary)] underline hover:text-[var(--text-primary)]"
              >
                Clear all
              </button>
            </div>

            <p className="mt-0 mb-3 text-xs text-[var(--text-secondary)]">
              Tap the star on any item you want to use up before it spoils.
            </p>

            <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
              {kitchenItems.map((item) => {
                const ing = ingredientMap.get(item.ingredientId);
                const label = ing ? ing.name : item.ingredientId;
                return (
                  <li
                    key={item.ingredientId}
                    className={`inline-flex items-center overflow-hidden rounded-xl border ${
                      item.useUpFirst
                        ? 'border-[var(--star-border)] bg-[var(--star-bg)] text-[var(--star-text)]'
                        : 'border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => toggleUseUpFirst(item.ingredientId)}
                      aria-pressed={item.useUpFirst}
                      aria-label={
                        item.useUpFirst
                          ? `Remove use up first star from ${label}`
                          : `Mark ${label} to use up first`
                      }
                      title="Use up first"
                      className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-l-xl px-2.5 transition-colors hover:opacity-80 focus-visible:outline-offset-[-3px]"
                    >
                      <Star
                        className={`h-4 w-4 ${
                          item.useUpFirst ? 'fill-current' : ''
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                    <span className="pr-1 text-sm font-bold">{label}</span>
                    <button
                      type="button"
                      onClick={() => removeIngredient(item.ingredientId)}
                      aria-label={`Remove ${label}`}
                      className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-r-xl px-2 transition-colors hover:opacity-75 focus-visible:outline-offset-[-3px]"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        {/* Pantry Staples Toggle & Live Match CTA */}
        <div className="flex flex-col gap-4 border-t border-[var(--border-subtle)] pt-4 sm:flex-row sm:items-center sm:justify-between">
          <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-3 text-sm font-semibold text-[var(--text-primary)]">
            <input
              type="checkbox"
              checked={includePantryStaples}
              onChange={(e) => setIncludePantryStaples(e.target.checked)}
              className="h-5 w-5 accent-[var(--accent-primary)]"
            />
            <span>
              Include pantry staples{' '}
              <span className="font-normal text-[var(--text-secondary)]">
                (salt, pepper, oil, water)
              </span>
            </span>
          </label>

          {showCta && (
            <div className="flex flex-col items-stretch sm:items-end">
              <p className="sr-only" aria-live="polite">
                {kitchenItems.length > 0
                  ? `${matchResults.length} recipes match your kitchen.`
                  : `${matchResults.length} recipes ready to browse.`}
              </p>
              <Link
                to="/recipes"
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[var(--accent-primary)] px-6 py-3 text-base font-bold text-[var(--accent-primary-text)] no-underline transition-colors hover:bg-[var(--accent-primary-hover)]"
              >
                <span>
                  {kitchenItems.length > 0
                    ? `See ${matchResults.length} ${
                        matchResults.length === 1 ? 'recipe' : 'recipes'
                      }`
                    : `Browse all ${matchResults.length} recipes`}
                </span>
                <ArrowRight className="h-5 w-5" aria-hidden="true" />
              </Link>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
