import { Heart } from 'lucide-react';
import { useFavorites } from '../context/FavoritesContext';

interface FavoriteButtonProps {
    slug: string;
    title: string;
    showLabel?: boolean;
}

export function FavoriteButton({ slug, title, showLabel = false }: FavoriteButtonProps) {
    const { isFavorite, toggleFavorite } = useFavorites();
    const saved = isFavorite(slug);

    return (
        <button
            type="button"
            aria-pressed={saved}
            aria-label={saved ? `Remove ${title} from favorites` : `Save ${title} to favorites`}
            onClick={() => toggleFavorite(slug)}
            className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 text-sm font-bold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
        >
            <Heart
                className={`h-5 w-5 ${saved ? 'fill-current text-[var(--accent-warm-text)]' : ''}`}
                aria-hidden="true"
            />
            {showLabel && <span>{saved ? 'Saved' : 'Save'}</span>}
        </button>
    );
}