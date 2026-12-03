import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';

const FAVORITES_KEY = 'pantryplate_favorites_v1';

interface FavoritesValue {
    favorites: string[]; // recipe slugs
    storageOk: boolean;
    isFavorite: (slug: string) => boolean;
    toggleFavorite: (slug: string) => void;
}

const FavoritesContext = createContext<FavoritesValue | undefined>(undefined);

function readInitial(): { list: string[]; ok: boolean } {
    try {
        const raw = window.localStorage.getItem(FAVORITES_KEY);
        const parsed: unknown = raw ? JSON.parse(raw) : [];
        const list = Array.isArray(parsed)
            ? parsed.filter((x): x is string => typeof x === 'string')
            : [];
        return { list, ok: true };
    } catch {
        return { list: [], ok: false };
    }
}

export function FavoritesProvider({ children }: { children: ReactNode }) {
    const [initial] = useState(readInitial);
    const [favorites, setFavorites] = useState<string[]>(initial.list);
    const [storageOk, setStorageOk] = useState(initial.ok);

    useEffect(() => {
        try {
            window.localStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites));
        } catch {
            setStorageOk(false);
        }
    }, [favorites]);

    const isFavorite = useCallback((slug: string) => favorites.includes(slug), [favorites]);

    const toggleFavorite = useCallback((slug: string) => {
        setFavorites((prev) =>
            prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug]
        );
    }, []);

    const value = useMemo(
        () => ({ favorites, storageOk, isFavorite, toggleFavorite }),
        [favorites, storageOk, isFavorite, toggleFavorite]
    );

    return <FavoritesContext.Provider value={value}>{children}</FavoritesContext.Provider>;
}

export function useFavorites(): FavoritesValue {
    const ctx = useContext(FavoritesContext);
    if (!ctx) throw new Error('useFavorites must be used inside FavoritesProvider');
    return ctx;
}