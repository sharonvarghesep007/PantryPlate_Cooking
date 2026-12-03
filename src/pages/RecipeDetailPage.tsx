import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { FavoriteButton } from '../components/FavoriteButton';

import {
  ArrowLeft,
  Check,
  Clock,
  Leaf,
  Minus,
  Play,
  Plus,
  Star,
} from 'lucide-react';
import { useKitchen } from '../context/KitchenContext';
import { buildEffectiveKitchenSet, PANTRY_STAPLE_IDS } from '../lib/matching';
import { RecipeIllustration } from '../components/RecipeIllustration';
import { CookingModeModal } from '../components/CookingModeModal';

function formatQuantity(qty: number): string {
  if (qty <= 0) return '';
  const rounded = Math.round(qty * 100) / 100;
  const whole = Math.floor(rounded);
  const frac = Math.round((rounded - whole) * 100) / 100;

  const fractionMap: Array<[number, string]> = [
    [0.25, '¼'],
    [0.33, '⅓'],
    [0.5, '½'],
    [0.67, '⅔'],
    [0.75, '¾'],
  ];

  for (const [val, symbol] of fractionMap) {
    if (Math.abs(frac - val) < 0.08) {
      return whole > 0 ? `${whole} ${symbol}` : symbol;
    }
  }
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1).replace(/\.0$/, '');
}

export function RecipeDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { recipes, loading, kitchenItems, includePantryStaples } = useKitchen();
  const [servingsOverride, setServingsOverride] = useState<number | null>(null);
  const [cookingOpen, setCookingOpen] = useState(false);

  const recipe = useMemo(
    () => recipes.find((r) => r.slug === slug),
    [recipes, slug]
  );

  const availableSet = useMemo(
    () => buildEffectiveKitchenSet(kitchenItems, includePantryStaples),
    [kitchenItems, includePantryStaples]
  );

  const useUpFirstSet = useMemo(
    () =>
      new Set(
        kitchenItems.filter((k) => k.useUpFirst).map((k) => k.ingredientId)
      ),
    [kitchenItems]
  );

  const userEnteredSet = useMemo(
    () => new Set(kitchenItems.map((k) => k.ingredientId)),
    [kitchenItems]
  );

  if (loading) {
    return (
      <p className="py-12 text-center text-base text-[var(--text-secondary)]">
        Loading recipe...
      </p>
    );
  }

  if (!recipe) {
    return (
      <section className="mx-auto max-w-xl rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 text-center">
        <h1 className="m-0 text-2xl font-bold text-[var(--text-primary)]">
          Recipe not found
        </h1>
        <p className="mt-2 text-base text-[var(--text-secondary)]">
          We couldn&apos;t find that meal. Let&apos;s head back to your recipe list.
        </p>
        <Link
          to="/recipes"
          className="mt-4 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[var(--accent-primary)] px-5 py-2 text-sm font-bold text-[var(--accent-primary-text)] no-underline"
        >
          Back to Recipes
        </Link>
      </section>
    );
  }

  const servings = servingsOverride ?? recipe.defaultServings;
  const scale = servings / recipe.defaultServings;
  const totalMinutes = recipe.prepMinutes + recipe.cookMinutes;
  const stapleSet = new Set<string>(PANTRY_STAPLE_IDS);

  return (
    <article className="mx-auto flex max-w-3xl flex-col gap-8">
      <div>
        <Link
          to="/recipes"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl px-2 text-sm font-bold text-[var(--accent-primary)] no-underline hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Recipes</span>
        </Link>
      </div>

      {/* Hero Card */}
      <header className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-sm">
        <RecipeIllustration
          theme={recipe.illustrationTheme}
          alt={recipe.imageAlt}
          className="h-52 w-full border-b border-[var(--border-subtle)] sm:h-64"
        />

        <div className="flex flex-col gap-4 p-5 sm:p-8">
          <div className="flex flex-wrap items-center gap-2 text-sm font-semibold text-[var(--text-secondary)]">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-4 w-4" aria-hidden="true" />
              {totalMinutes} min total ({recipe.prepMinutes}m prep &bull; {recipe.cookMinutes}m cook)
            </span>
            <span>&bull;</span>
            <span>{recipe.difficulty}</span>
          </div>

          <h1 className="m-0 text-3xl font-bold text-[var(--text-primary)] sm:text-4xl">
            {recipe.title}
          </h1>

          <p className="m-0 text-base text-[var(--text-secondary)] sm:text-lg">
            {recipe.summary}
          </p>

          <div className="flex flex-wrap gap-2">
            {recipe.dietaryTags.map((tag) => (
              <span
                key={tag}
                className="rounded-full bg-[var(--bg-subtle)] px-3 py-1 text-xs font-bold text-[var(--text-primary)]"
              >
                {tag}
              </span>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => setCookingOpen(true)}
              className="inline-flex min-h-[52px] w-full items-center justify-center gap-2.5 rounded-xl bg-[var(--accent-primary)] px-6 py-3 text-base font-bold text-[var(--accent-primary-text)] transition-colors hover:bg-[var(--accent-primary-hover)] sm:w-auto"
            >
              <Play className="h-5 w-5 fill-current" aria-hidden="true" />
              <span>Start Step-by-Step Cooking Mode</span>
            </button>
            <FavoriteButton slug={recipe.slug} title={recipe.title} showLabel />

            <button
              type="button"
              onClick={async () => {
                const url = window.location.href;
                if (navigator.share) {
                  await navigator.share({ title: recipe.title, url }).catch(() => { });
                } else {
                  await navigator.clipboard.writeText(url);
                }
              }}
              className="inline-flex min-h-[52px] items-center justify-center rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-5 text-base font-bold text-[var(--text-primary)]"
            >
              Share link
            </button>
          </div>
        </div>
      </header>

      {/* Ingredients + Servings Adjuster */}
      <section
        aria-labelledby="ingredients-heading"
        className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:p-7"
      >
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <h2 id="ingredients-heading" className="m-0 text-2xl font-bold text-[var(--text-primary)]">
            Ingredients
          </h2>

          <div className="flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-1">
            <button
              type="button"
              aria-label="Decrease servings"
              disabled={servings <= 1}
              onClick={() => setServingsOverride(Math.max(1, servings - 1))}
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] disabled:opacity-40"
            >
              <Minus className="h-4 w-4" aria-hidden="true" />
            </button>
            <span className="min-w-[96px] text-center text-sm font-bold text-[var(--text-primary)]" aria-live="polite">
              {servings} {servings === 1 ? 'serving' : 'servings'}
            </span>
            <button
              type="button"
              aria-label="Increase servings"
              disabled={servings >= 12}
              onClick={() => setServingsOverride(Math.min(12, servings + 1))}
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] disabled:opacity-40"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <ul className="m-0 flex list-none flex-col gap-3 p-0">
          {recipe.ingredients.map((ing) => {
            const hasItem = availableSet.has(ing.ingredientId);
            const isStarred = useUpFirstSet.has(ing.ingredientId);
            const isStaple =
              stapleSet.has(ing.ingredientId) && !userEnteredSet.has(ing.ingredientId);
            const availableSwap = ing.substitutionIngredientIds.find((id) =>
              availableSet.has(id)
            );

            return (
              <li
                key={`${ing.ingredientId}-${ing.unit}`}
                className={`flex flex-col gap-1 rounded-xl border p-3.5 ${isStarred
                  ? 'border-[var(--star-border)] bg-[var(--star-bg)]'
                  : hasItem
                    ? 'border-[var(--border-subtle)] bg-[var(--accent-soft)]/45'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)]'
                  }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-base font-semibold text-[var(--text-primary)]">
                    {formatQuantity(ing.quantity * scale)} {ing.unit} {ing.ingredientName}
                    {ing.prepNote ? (
                      <span className="font-normal text-[var(--text-secondary)]">
                        , {ing.prepNote}
                      </span>
                    ) : null}
                    {ing.isOptional ? (
                      <span className="ml-1.5 text-xs font-semibold text-[var(--text-secondary)]">
                        (optional)
                      </span>
                    ) : null}
                  </span>

                  {isStarred ? (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-[var(--star-text)]">
                      <Star className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                      Use up first!
                    </span>
                  ) : hasItem ? (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-[var(--accent-soft-text)]">
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      {isStaple ? 'Pantry staple' : 'You have this'}
                    </span>
                  ) : (
                    <span className="text-xs font-semibold text-[var(--text-secondary)]">
                      Not in your list
                    </span>
                  )}
                </div>

                {!hasItem && ing.substitutionNote && (
                  <p className="m-0 text-xs text-[var(--accent-warm-text)]">
                    <strong>{availableSwap ? 'In-kitchen swap: ' : 'Easy swap: '}</strong>
                    {ing.substitutionNote}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      {/* Steps */}
      <section
        aria-labelledby="steps-heading"
        className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:p-7"
      >
        <h2 id="steps-heading" className="mb-5 text-2xl font-bold text-[var(--text-primary)]">
          Steps
        </h2>
        <ol className="m-0 flex list-none flex-col gap-5 p-0">
          {recipe.steps.map((step) => (
            <li key={step.stepNumber} className="flex items-start gap-4">
              <span
                aria-hidden="true"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--accent-primary)] text-sm font-bold text-[var(--accent-primary-text)]"
              >
                {step.stepNumber}
              </span>
              <div className="flex-1 pt-0.5">
                <p className="m-0 text-base leading-relaxed text-[var(--text-primary)] sm:text-lg">
                  {step.text}
                </p>
                {step.tip && (
                  <p className="mt-2 mb-0 rounded-xl bg-[var(--bg-elevated)] px-3.5 py-2 text-sm text-[var(--text-secondary)]">
                    <strong className="text-[var(--text-primary)]">Tip:</strong> {step.tip}
                  </p>
                )}
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* Leftover Storage Tip */}
      <aside
        aria-label="Leftover storage tip"
        className="flex items-start gap-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--accent-warm-soft)] p-5"
      >
        <Leaf className="mt-0.5 h-6 w-6 shrink-0 text-[var(--accent-warm-text)]" aria-hidden="true" />
        <div>
          <h2 className="m-0 text-base font-bold text-[var(--accent-warm-text)]">
            Leftover Storage Tip
          </h2>
          <p className="mt-1 mb-0 text-base text-[var(--text-primary)]">
            {recipe.storageTip}
          </p>
        </div>
      </aside>

      {cookingOpen && (
        <CookingModeModal
          title={recipe.title}
          steps={recipe.steps}
          storageKey={recipe.slug}
          onClose={() => setCookingOpen(false)}
        />
      )}
    </article>
  );
}
