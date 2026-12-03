import { useMemo, useState } from 'react';
import { Check } from 'lucide-react';
import { useKitchen } from '../context/KitchenContext';
import { buildEffectiveKitchenSet } from '../lib/matching';
import { SUBSTITUTIONS } from '../data/substitutions';

export function SubstitutionsPage() {
    const { kitchenItems, includePantryStaples } = useKitchen();
    const [query, setQuery] = useState('');

    const available = useMemo(
        () => buildEffectiveKitchenSet(kitchenItems, includePantryStaples),
        [kitchenItems, includePantryStaples]
    );

    const q = query.trim().toLowerCase();

    const results = useMemo(() => {
        if (!q) return [];
        return SUBSTITUTIONS.filter(
            (e) =>
                e.ingredientName.toLowerCase().includes(q) ||
                e.aliases.some((a) => a.toLowerCase().includes(q))
        ).map((entry) => {
            const options = entry.options
                .map((o) => ({
                    ...o,
                    have: o.substituteIngredientIds.length > 0 && o.substituteIngredientIds.every((id) => available.has(id)),
                }))
                .sort((a, b) => Number(b.have) - Number(a.have));
            return { entry, options };
        });
    }, [q, available]);

    return (
        <div className="mx-auto flex max-w-3xl flex-col gap-6">
            <header>
                <h1 className="m-0 text-3xl font-bold text-[var(--text-primary)]">Ingredient Substitution Finder</h1>
                <p className="mt-2 mb-0 text-base text-[var(--text-secondary)]">
                    Missing something? Find a swap, starting with things you already have.
                </p>
            </header>

            <div>
                <label htmlFor="sub-search" className="mb-2 block text-base font-bold text-[var(--text-primary)]">
                    I don&apos;t have&hellip;
                </label>
                <input
                    id="sub-search"
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="eggs, butter, buttermilk..."
                    className="min-h-[48px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-4 text-base text-[var(--text-primary)]"
                />
            </div>

            {!q && (
                <div>
                    <p className="mt-0 mb-2 text-sm font-semibold text-[var(--text-secondary)]">Try one of these:</p>
                    <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
                        {SUBSTITUTIONS.map((e) => (
                            <li key={e.id}>
                                <button
                                    type="button"
                                    onClick={() => setQuery(e.ingredientName)}
                                    className="min-h-[44px] rounded-full border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-4 text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
                                >
                                    {e.ingredientName}
                                </button>
                            </li>
                        ))}
                    </ul>
                </div>
            )}

            <div aria-live="polite">
                {q && results.length === 0 && (
                    <p className="m-0 rounded-xl bg-[var(--bg-subtle)] p-4 text-base text-[var(--text-secondary)]">
                        No swaps listed for &ldquo;{query}&rdquo; yet. Try a simpler word like egg or milk.
                    </p>
                )}
            </div>

            <div className="flex flex-col gap-5">
                {results.map(({ entry, options }) => (
                    <section
                        key={entry.id}
                        aria-labelledby={`sub-${entry.id}`}
                        className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5"
                    >
                        <h2 id={`sub-${entry.id}`} className="mt-0 mb-3 text-xl font-bold text-[var(--text-primary)]">
                            No {entry.ingredientName.toLowerCase()}? Try:
                        </h2>
                        <ul className="m-0 flex list-none flex-col gap-3 p-0">
                            {options.map((o) => (
                                <li
                                    key={o.substituteName}
                                    className={`rounded-xl border p-4 ${o.have
                                            ? 'border-[var(--border-subtle)] bg-[var(--accent-soft)]'
                                            : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)]'
                                        }`}
                                >
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <p className="m-0 text-base font-bold text-[var(--text-primary)]">{o.substituteName}</p>
                                        {o.have && (
                                            <span className="inline-flex items-center gap-1 text-xs font-bold text-[var(--accent-soft-text)]">
                                                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                                                You have this
                                            </span>
                                        )}
                                    </div>
                                    <p className="mt-1 mb-0 text-sm text-[var(--text-primary)]">
                                        <strong>How much:</strong> {o.ratio}
                                    </p>
                                    <p className="mt-1 mb-0 text-sm text-[var(--text-secondary)]">
                                        <strong>Best for:</strong> {o.bestUseCase}
                                    </p>
                                    {o.note && <p className="mt-1 mb-0 text-sm text-[var(--text-secondary)]">{o.note}</p>}
                                    {o.dietaryNotes.length > 0 && (
                                        <ul className="mt-2 mb-0 flex list-none flex-wrap gap-1.5 p-0">
                                            {o.dietaryNotes.map((d) => (
                                                <li key={d} className="rounded-full bg-[var(--bg-subtle)] px-2.5 py-0.5 text-xs font-bold text-[var(--text-primary)]">
                                                    {d}
                                                </li>
                                            ))}
                                        </ul>
                                    )}
                                </li>
                            ))}
                        </ul>
                    </section>
                ))}
            </div>
        </div>
    );
}