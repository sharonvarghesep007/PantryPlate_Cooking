import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Clock, Heart } from 'lucide-react';
import { useKitchen } from '../context/KitchenContext';
import { useFavorites } from '../context/FavoritesContext';
import { FavoriteButton } from '../components/FavoriteButton';
import { RecipeIllustration } from '../components/RecipeIllustration';
import type { Recipe } from '../types';

export function FavoritesPage() {
    const { recipes, loading } = useKitchen();
    const { favorites, storageOk } = useFavorites();

    const saved = useMemo(
        () =>
            favorites
                .map((slug) => recipes.find((r) => r.slug === slug))
                .filter((r): r is Recipe => Boolean(r)),
        [favorites, recipes]
    );

    if (loading) {
        return <p className="py-12 text-center text-base text-[var(--text-secondary)]">Loading favorites...</p>;
    }

    return (
        <div className="mx-auto flex max-w-5xl flex-col gap-6">
            <header>
                <h1 className="m-0 text-3xl font-bold text-[var(--text-primary)]">Favorite Recipes</h1>
                <p className="mt-2 mb-0 text-base text-[var(--text-secondary)]">
                    Your saved meals in one tidy spot.
                </p>
            </header>

            {!storageOk && (
                <p role="status" className="m-0 rounded-xl bg-[var(--accent-warm-soft)] p-3 text-sm text-[var(--accent-warm-text)]">
                    Your browser is blocking storage, so favorites will be forgotten when you close this tab.
                </p>
            )}

            {saved.length === 0 ? (
                <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 text-center">
                    <Heart className="mx-auto h-8 w-8 text-[var(--text-secondary)]" aria-hidden="true" />
                    <h2 className="mt-3 mb-1 text-xl font-bold text-[var(--text-primary)]">No favorites yet</h2>
                    <p className="m-0 text-base text-[var(--text-secondary)]">
                        Tap the heart on any recipe to keep it here.
                    </p>
                    <Link
                        to="/recipes"
                        className="mt-4 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[var(--accent-primary)] px-5 py-2 text-sm font-bold text-[var(--accent-primary-text)] no-underline"
                    >
                        Browse recipes
                    </Link>
                </section>
            ) : (
                <ul className="m-0 grid list-none grid-cols-1 gap-5 p-0 sm:grid-cols-2 lg:grid-cols-3">
                    {saved.map((recipe) => (
                        <li
                            key={recipe.id}
                            className="flex flex-col overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]"
                        >
                            <RecipeIllustration
                                theme={recipe.illustrationTheme}
                                alt={recipe.imageAlt}
                                className="h-36 w-full border-b border-[var(--border-subtle)]"
                            />
                            <div className="flex flex-1 flex-col gap-3 p-4">
                                <div className="flex items-start justify-between gap-2">
                                    <h2 className="m-0 text-lg font-bold text-[var(--text-primary)]">
                                        <Link to={`/recipes/${recipe.slug}`} className="text-inherit no-underline hover:underline">
                                            {recipe.title}
                                        </Link>
                                    </h2>
                                    <FavoriteButton slug={recipe.slug} title={recipe.title} />
                                </div>
                                <p className="m-0 inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--text-secondary)]">
                                    <Clock className="h-4 w-4" aria-hidden="true" />
                                    {recipe.prepMinutes + recipe.cookMinutes} min &bull; {recipe.difficulty}
                                </p>
                            </div>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}