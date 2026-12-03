import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type {
  DietaryTag,
  Ingredient,
  KitchenItem,
  Recipe,
  RecipeMatchResult,
  UnlockSuggestion,
} from '../types';
import { matchRecipes, suggestUnlockingIngredients } from '../lib/matching';

interface KitchenContextValue {
  ingredients: Ingredient[];
  recipes: Recipe[];
  loading: boolean;
  error: string | null;
  kitchenItems: KitchenItem[];
  includePantryStaples: boolean;
  dietaryFilters: DietaryTag[];
  maxTimeMinutes: number | null;
  matchResults: RecipeMatchResult[];
  unlockSuggestions: UnlockSuggestion[];
  addIngredient: (ingredientId: string) => void;
  removeIngredient: (ingredientId: string) => void;
  toggleUseUpFirst: (ingredientId: string) => void;
  clearKitchen: () => void;
  setIncludePantryStaples: (val: boolean) => void;
  toggleDietaryFilter: (tag: DietaryTag) => void;
  setDietaryFilters: (tags: DietaryTag[]) => void;
  setMaxTimeMinutes: (mins: number | null) => void;
}

const KitchenContext = createContext<KitchenContextValue | undefined>(undefined);

const KITCHEN_KEY = 'pantryplate_kitchen_v1';
const STAPLES_KEY = 'pantryplate_staples_v1';
const DIET_KEY = 'pantryplate_diet_v1';

export function KitchenProvider({ children }: { children: React.ReactNode }) {
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [kitchenItems, setKitchenItems] = useState<KitchenItem[]>(() => {
    try {
      const raw = window.localStorage.getItem(KITCHEN_KEY);
      return raw ? (JSON.parse(raw) as KitchenItem[]) : [];
    } catch {
      return [];
    }
  });

  const [includePantryStaples, setIncludePantryStaples] = useState<boolean>(() => {
    try {
      const raw = window.localStorage.getItem(STAPLES_KEY);
      return raw === null ? true : raw === 'true';
    } catch {
      return true;
    }
  });

  const [dietaryFilters, setDietaryFilters] = useState<DietaryTag[]>(() => {
    try {
      const raw = window.localStorage.getItem(DIET_KEY);
      return raw ? (JSON.parse(raw) as DietaryTag[]) : [];
    } catch {
      return [];
    }
  });

  const [maxTimeMinutes, setMaxTimeMinutes] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [ingRes, recRes] = await Promise.all([
          fetch('/api/ingredients'),
          fetch('/api/recipes'),
        ]);
        if (!ingRes.ok || !recRes.ok) {
          throw new Error('Could not load kitchen ingredients and recipes.');
        }
        const ingData = (await ingRes.json()) as { ingredients: Ingredient[] };
        const recData = (await recRes.json()) as { recipes: Recipe[] };
        if (active) {
          setIngredients(ingData.ingredients);
          setRecipes(recData.recipes);
          setError(null);
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Something went wrong.');
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    window.localStorage.setItem(KITCHEN_KEY, JSON.stringify(kitchenItems));
  }, [kitchenItems]);

  useEffect(() => {
    window.localStorage.setItem(STAPLES_KEY, String(includePantryStaples));
  }, [includePantryStaples]);

  useEffect(() => {
    window.localStorage.setItem(DIET_KEY, JSON.stringify(dietaryFilters));
  }, [dietaryFilters]);

  const addIngredient = (ingredientId: string) => {
    setKitchenItems((prev) => {
      if (prev.some((i) => i.ingredientId === ingredientId)) return prev;
      return [...prev, { ingredientId, useUpFirst: false }];
    });
  };

  const removeIngredient = (ingredientId: string) => {
    setKitchenItems((prev) => prev.filter((i) => i.ingredientId !== ingredientId));
  };

  const toggleUseUpFirst = (ingredientId: string) => {
    setKitchenItems((prev) =>
      prev.map((item) =>
        item.ingredientId === ingredientId
          ? { ...item, useUpFirst: !item.useUpFirst }
          : item
      )
    );
  };

  const clearKitchen = () => setKitchenItems([]);

  const toggleDietaryFilter = (tag: DietaryTag) => {
    setDietaryFilters((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const matchResults = useMemo(
    () =>
      matchRecipes({
        recipes,
        kitchenItems,
        includePantryStaples,
        dietaryFilters,
        maxTimeMinutes,
      }),
    [recipes, kitchenItems, includePantryStaples, dietaryFilters, maxTimeMinutes]
  );

  const unlockSuggestions = useMemo(() => {
    if (matchResults.length > 0 || recipes.length === 0) return [];
    return suggestUnlockingIngredients({
      recipes,
      allIngredients: ingredients,
      kitchenItems,
      includePantryStaples,
      dietaryFilters,
      maxTimeMinutes,
    });
  }, [
    matchResults.length,
    recipes,
    ingredients,
    kitchenItems,
    includePantryStaples,
    dietaryFilters,
    maxTimeMinutes,
  ]);

  return (
    <KitchenContext.Provider
      value={{
        ingredients,
        recipes,
        loading,
        error,
        kitchenItems,
        includePantryStaples,
        dietaryFilters,
        maxTimeMinutes,
        matchResults,
        unlockSuggestions,
        addIngredient,
        removeIngredient,
        toggleUseUpFirst,
        clearKitchen,
        setIncludePantryStaples,
        toggleDietaryFilter,
        setDietaryFilters,
        setMaxTimeMinutes,
      }}
    >
      {children}
    </KitchenContext.Provider>
  );
}

export function useKitchen() {
  const ctx = useContext(KitchenContext);
  if (!ctx) throw new Error('useKitchen must be used inside KitchenProvider');
  return ctx;
}
