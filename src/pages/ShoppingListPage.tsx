import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Copy, ShoppingBasket } from 'lucide-react';
import { useKitchen } from '../context/KitchenContext';
import { computeGapList } from '../lib/gapList';

export function ShoppingListPage() {
    const {
        ingredients,
        recipes,
        loading,
        kitchenItems,
        includePantryStaples,
        dietaryFilters,
        maxTimeMinutes,
        addIngredient,
    } = useKitchen();
    const [copied, setCopied] = useState(false);

    const plan = useMemo(
        () =>
            computeGapList({
                recipes,
                allIngredients: ingredients,
                kitchenItems,
                includePantryStaples,
                dietaryFilters,
                maxTimeMinutes,
                maxItems: 3,
            }),
        [recipes, ingredients, kitchenItems, includePantryStaples, dietaryFilters, maxTimeMinutes]
    );

    if (loading) {
        return <p className="py-12 text-center text-base text-[var(--text-secondary)]">Loading...</p>;
    }

    const itemCount = plan.steps.length;

    const copyList = async () => {
        const text = plan.steps.map((s) => `- ${s.ingredient.name}`).join('\n');
        try {
            await navigator.clipboard.writeText(text);
            setCopied(true);
            window.setTimeout(() => setCopied(false), 2000);
        } catch {
            setCopied(false);
        }
    };

    return (
        <div className="mx-auto flex max-w-3xl flex-col gap-6">
            <header>
                <h1 className="m-0 text-3xl font-bold text-[var(--text-primary)]">Smart Shopping Gap List</h1>
                <p className="mt-2 mb-0 text-base text-[var(--text-secondary)]">
                    The fewest everyday items to pick up so you can cook the most extra meals.
                </p>
            </header>

            {kitchenItems.length === 0 ? (
                <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 text-center">
                    <h2 className="m-0 text-xl font-bold text-[var(--text-primary)]">Add your ingredients first</h2>
                    <p className="mt-2 text-base text-[var(--text-secondary)]">
                        We need to know what you already have before we can suggest what to buy.
                    </p>
                    <Link
                        to="/"
                        className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[var(--accent-primary)] px-5 py-2 text-sm font-bold text-[var(--accent-primary-text)] no-underline"
                    >
                        What&apos;s in my kitchen?
                    </Link>
                </section>
            ) : itemCount === 0 ? (
                <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 text-center">
                    <h2 className="m-0 text-xl font-bold text-[var(--text-primary)]">Nothing to buy</h2>
                    <p className="mt-2 mb-0 text-base text-[var(--text-secondary)]">
                        {plan.alreadyReadyCount > 0
                            ? `You can already cook ${plan.alreadyReadyCount} recipes with what you have.`
                            : 'No small shopping trip unlocks new recipes with your current filters.'}
                    </p>
                </section>
            ) : (
                <>
                    <section
                        aria-live="polite"
                        className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--accent-soft)] p-5"
                    >
                        <p className="m-0 text-xl font-bold text-[var(--accent-soft-text)]">
                            Buy just {itemCount} {itemCount === 1 ? 'thing' : 'things'} to unlock {plan.totalUnlocked} more{' '}
                            {plan.totalUnlocked === 1 ? 'recipe' : 'recipes'}
                        </p>
                        {plan.alreadyReadyCount > 0 && (
                            <p className="mt-1 mb-0 text-sm text-[var(--text-primary)]">
                                You can already cook {plan.alreadyReadyCount} with what you have.
                            </p>
                        )}
                    </section>

                    <ol className="m-0 flex list-none flex-col gap-4 p-0">
                        {plan.steps.map((step) => (
                            <li
                                key={step.ingredient.id}
                                className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5"
                            >
                                <div className="flex flex-wrap items-center justify-between gap-3">
                                    <h2 className="m-0 inline-flex items-center gap-2 text-xl font-bold text-[var(--text-primary)]">
                                        <ShoppingBasket className="h-5 w-5" aria-hidden="true" />
                                        {step.ingredient.name}
                                    </h2>
                                    <button
                                        type="button"
                                        onClick={() => addIngredient(step.ingredient.id)}
                                        className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-4 text-sm font-bold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
                                    >
                                        I have this now
                                    </button>
                                </div>
                                <p className="mt-2 mb-2 text-sm font-semibold text-[var(--text-secondary)]">
                                    Unlocks {step.newlyUnlocked.length} {step.newlyUnlocked.length === 1 ? 'recipe' : 'recipes'}:
                                </p>
                                <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
                                    {step.newlyUnlocked.map((r) => (
                                        <li key={r.id}>
                                            <Link
                                                to={`/recipes/${r.slug}`}
                                                className="inline-flex min-h-[36px] items-center rounded-full bg-[var(--bg-subtle)] px-3 py-1 text-sm font-semibold text-[var(--text-primary)] no-underline hover:underline"
                                            >
                                                {r.title}
                                            </Link>
                                        </li>
                                    ))}
                                </ul>
                            </li>
                        ))}
                    </ol>

                    <div>
                        <button
                            type="button"
                            onClick={copyList}
                            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[var(--accent-primary)] px-5 text-sm font-bold text-[var(--accent-primary-text)] hover:bg-[var(--accent-primary-hover)]"
                        >
                            {copied ? <Check className="h-4 w-4" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
                            <span>{copied ? 'Copied!' : 'Copy shopping list'}</span>
                        </button>
                    </div>
                </>
            )}
        </div>
    );
}