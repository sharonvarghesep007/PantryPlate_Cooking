import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { FavoriteButton } from '../components/FavoriteButton';
import { Clock, SlidersHorizontal, Star, Sparkles, Plus, BookmarkCheck } from 'lucide-react';
import { useKitchen } from '../context/KitchenContext';
import { IngredientWorkbench } from '../components/IngredientWorkbench';
import { RecipeIllustration } from '../components/RecipeIllustration';
import type { DietaryTag } from '../types';

const DIETARY_OPTIONS: Array<{ id: DietaryTag; label: string }> = [
  { id: 'vegan', label: 'Vegan' },
  { id: 'vegetarian', label: 'Vegetarian' },
  { id: 'gluten-free', label: 'Gluten-free' },
  { id: 'dairy-free', label: 'Dairy-free' },
  { id: 'nut-free', label: 'Nut-free' },
  { id: 'halal', label: 'Halal' },
  { id: 'kosher', label: 'Kosher' },
];

const TIME_OPTIONS: Array<{ value: number | null; label: string }> = [
  { value: null, label: 'Any time' },
  { value: 15, label: '15 min or less' },
  { value: 30, label: '30 min or less' },
];

export function RecipesPage() {
  const {
    ingredients,
    loading,
    error,
    kitchenItems,
    dietaryFilters,
    maxTimeMinutes,
    matchResults,
    unlockSuggestions,
    addIngredient,
    toggleDietaryFilter,
    setDietaryFilters,
    setMaxTimeMinutes,
  } = useKitchen();

  const [showKitchenEditor, setShowKitchenEditor] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const ingredientMap = useMemo(
    () => new Map(ingredients.map((i) => [i.id, i])),
    [ingredients]
  );

  const handleSaveDietaryPrefs = async () => {
    try {
      const res = await fetch('/api/account/preferences', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ savedDietaryTags: dietaryFilters }),
      });
      if (res.ok) {
        setSavedNotice('Dietary preferences saved to your account.');
      } else {
        setSavedNotice('Saved on this device! Sign in anytime to sync across devices.');
      }
    } catch {
      setSavedNotice('Saved on this device.');
    }
    setTimeout(() => setSavedNotice(null), 4000);
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Header & Kitchen Quick Summary */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="m-0 text-3xl font-bold text-[var(--text-primary)]">
            {kitchenItems.length > 0 ? 'Recipes for your kitchen' : 'All Everyday Recipes'}
          </h1>
          <p className="mt-1 mb-0 text-base text-[var(--text-secondary)]" aria-live="polite">
            {loading
              ? 'Loading recipes...'
              : `Showing ${matchResults.length} ${matchResults.length === 1 ? 'recipe' : 'recipes'
              }${kitchenItems.length > 0
                ? ` using your ${kitchenItems.length} ${kitchenItems.length === 1 ? 'ingredient' : 'ingredients'
                }`
                : ''
              }.`}
          </p>
        </div>

        <button
          type="button"
          aria-expanded={showKitchenEditor}
          onClick={() => setShowKitchenEditor((v) => !v)}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-2 text-sm font-bold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
        >
          <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
          <span>
            {showKitchenEditor
              ? 'Hide kitchen editor'
              : `Edit kitchen ingredients (${kitchenItems.length})`}
          </span>
        </button>
      </div>

      {showKitchenEditor && <IngredientWorkbench showCta={false} compact />}

      {/* Tidy Instant Filter Panel */}
      <section
        aria-label="Recipe filters"
        className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-5"
      >
        <div className="flex flex-col gap-4">
          <fieldset className="m-0 border-0 p-0">
            <legend className="mb-2 text-sm font-bold text-[var(--text-primary)]">
              Dietary preferences (updates instantly)
            </legend>
            <div className="flex flex-wrap gap-2">
              {DIETARY_OPTIONS.map((opt) => {
                const active = dietaryFilters.includes(opt.id);
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleDietaryFilter(opt.id)}
                    className={`min-h-[44px] rounded-full border px-3.5 py-2 text-sm font-semibold transition-colors ${active
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-primary-text)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]'
                      }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </fieldset>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-bold text-[var(--text-secondary)]">
                Total time:
              </span>
              {TIME_OPTIONS.map((t) => {
                const active = maxTimeMinutes === t.value;
                return (
                  <button
                    key={String(t.value)}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setMaxTimeMinutes(t.value)}
                    className={`min-h-[44px] rounded-xl border px-3.5 py-1.5 text-sm font-semibold ${active
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-soft-text)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]'
                      }`}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleSaveDietaryPrefs}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 py-2 text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
              >
                <BookmarkCheck className="h-4 w-4" aria-hidden="true" />
                <span>Save preferences</span>
              </button>
              {(dietaryFilters.length > 0 || maxTimeMinutes !== null) && (
                <button
                  type="button"
                  onClick={() => {
                    setDietaryFilters([]);
                    setMaxTimeMinutes(null);
                  }}
                  className="min-h-[44px] rounded-xl px-3 text-sm font-semibold text-[var(--text-secondary)] underline hover:text-[var(--text-primary)]"
                >
                  Clear filters
                </button>
              )}
            </div>
          </div>

          {savedNotice && (
            <p className="m-0 text-sm font-semibold text-[var(--accent-soft-text)]" role="status">
              {savedNotice}
            </p>
          )}
        </div>
      </section>

      {error && (
        <div
          role="alert"
          className="rounded-2xl border border-[var(--border-strong)] bg-[var(--danger-bg)] p-4 text-sm font-semibold text-[var(--danger-text)]"
        >
          {error}
        </div>
      )}

      {/* No Matches Recovery State */}
      {!loading && matchResults.length === 0 && (
        <section
          aria-label="No matching recipes"
          className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 text-center sm:p-8"
        >
          <Sparkles className="mx-auto mb-3 h-8 w-8 text-[var(--accent-warm)]" aria-hidden="true" />
          <h2 className="m-0 text-2xl font-bold text-[var(--text-primary)]">
            No exact matches yet
          </h2>
          <p className="mx-auto mt-2 max-w-lg text-base text-[var(--text-secondary)]">
            {unlockSuggestions.length > 0
              ? 'Adding just one common item could open up new meals right away:'
              : 'Try clearing a dietary filter or adding one or two more everyday items.'}
          </p>

          {unlockSuggestions.length > 0 && (
            <div className="mx-auto mt-5 flex max-w-xl flex-wrap justify-center gap-3">
              {unlockSuggestions.map((sug) => (
                <button
                  key={sug.ingredient.id}
                  type="button"
                  onClick={() => addIngredient(sug.ingredient.id)}
                  className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[var(--accent-primary)] px-4 py-2.5 text-sm font-bold text-[var(--accent-primary-text)] hover:bg-[var(--accent-primary-hover)]"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>
                    Add {sug.ingredient.name} (unlocks {sug.unlockedCount}{' '}
                    {sug.unlockedCount === 1 ? 'recipe' : 'recipes'})
                  </span>
                </button>
              ))}
            </div>
          )}

          {dietaryFilters.length > 0 && (
            <div className="mt-5">
              <button
                type="button"
                onClick={() => setDietaryFilters([])}
                className="min-h-[44px] rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-5 py-2 text-sm font-bold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
              >
                Clear dietary filters
              </button>
            </div>
          )}
        </section>
      )}

      {/* Recipe Cards Grid */}
      {matchResults.length > 0 && (
        <ul className="m-0 grid list-none gap-5 p-0 sm:grid-cols-2 lg:grid-cols-3">
          {matchResults.map((match) => {
            const { recipe } = match;
            const totalMins = recipe.prepMinutes + recipe.cookMinutes;
            const hasKitchen = kitchenItems.length > 0;
            const missingCount = match.missingRequired.length;

            return (
              <li
                key={recipe.id}
                className="flex flex-col overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-sm transition-shadow hover:shadow-md"
              >
                <RecipeIllustration
                  theme={recipe.illustrationTheme}
                  alt={recipe.imageAlt}
                  className="h-40 w-full border-b border-[var(--border-subtle)]"
                />

                <div className="flex flex-1 flex-col gap-3 p-5">
                  {/* Top Match & Use-Up-First Badges */}
                  {hasKitchen && (
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-bold ${missingCount === 0
                            ? 'bg-[var(--accent-soft)] text-[var(--accent-soft-text)]'
                            : 'bg-[var(--accent-warm-soft)] text-[var(--accent-warm-text)]'
                          }`}
                      >
                        {match.matchPercent}% match
                        {missingCount > 0
                          ? ` • ${missingCount} missing`
                          : ' • Ready to cook'}
                      </span>

                      {match.useUpFirstMatchedIds.map((id) => (
                        <span
                          key={id}
                          className="inline-flex items-center gap-1 rounded-full border border-[var(--star-border)] bg-[var(--star-bg)] px-2.5 py-1 text-xs font-bold text-[var(--star-text)]"
                        >
                          <Star className="h-3 w-3 fill-current" aria-hidden="true" />
                          Uses {ingredientMap.get(id)?.name ?? id}
                        </span>
                      ))}
                    </div>
                  )}

                  <h2 className="m-0 text-xl font-bold text-[var(--text-primary)]">
                    <div className="flex items-start justify-between gap-2">
                      <h2 className="m-0 text-xl font-bold text-[var(--text-primary)]">
                        <Link
                          to={`/recipes/${recipe.slug}`}
                          className="text-inherit no-underline hover:underline"
                        >
                          {recipe.title}
                        </Link>
                      </h2>
                      <FavoriteButton slug={recipe.slug} title={recipe.title} />
                    </div>
                  </h2>

                  <p className="m-0 text-sm text-[var(--text-secondary)]">
                    {recipe.summary}
                  </p>

                  {hasKitchen && (
                    <p className="m-0 text-sm font-semibold text-[var(--text-primary)]">
                      Uses {match.usesCountOfUserTotal.used} of your{' '}
                      {match.usesCountOfUserTotal.total}{' '}
                      {match.usesCountOfUserTotal.total === 1 ? 'ingredient' : 'ingredients'}
                    </p>
                  )}

                  {/* Missing items & smart in-kitchen swap */}
                  {hasKitchen && missingCount > 0 && (
                    <div className="rounded-xl bg-[var(--bg-elevated)] p-3 text-xs text-[var(--text-secondary)]">
                      <p className="m-0 font-bold text-[var(--text-primary)]">
                        Missing:{' '}
                        {match.missingRequired.map((m) => m.ingredientName).join(', ')}
                      </p>
                      {match.substitutions.map((sub) => (
                        <p key={sub.missingIngredientId} className="mt-1 mb-0 text-[var(--accent-soft-text)]">
                          <strong>Kitchen swap:</strong> {sub.note}
                        </p>
                      ))}
                    </div>
                  )}

                  <div className="mt-auto flex flex-col gap-3 pt-2">
                    <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-[var(--text-secondary)]">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                        {totalMins} min
                      </span>
                      <span>&bull;</span>
                      <span>{recipe.difficulty}</span>
                      {recipe.dietaryTags.slice(0, 3).map((tag) => (
                        <span
                          key={tag}
                          className="rounded-md bg-[var(--bg-subtle)] px-2 py-0.5 text-[var(--text-primary)]"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>

                    <Link
                      to={`/recipes/${recipe.slug}`}
                      className="inline-flex min-h-[44px] w-full items-center justify-center rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-sm font-bold text-[var(--accent-primary-text)] no-underline transition-colors hover:bg-[var(--accent-primary-hover)]"
                    >
                      View Recipe
                    </Link>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
