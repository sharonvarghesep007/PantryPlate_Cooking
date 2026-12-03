import type {
  DietaryTag,
  Ingredient,
  KitchenItem,
  Recipe,
  RecipeIngredient,
  RecipeMatchResult,
  SubstitutionMatch,
  UnlockSuggestion,
} from '../types';

/**
 * Basic kitchen staples toggled on by default so home cooks do not have to
 * manually type salt, pepper, oil, or water every session.
 */
export const PANTRY_STAPLE_IDS = [
  'salt',
  'black-pepper',
  'cooking-oil',
  'water',
] as const;

export interface MatchOptions {
  recipes: Recipe[];
  kitchenItems: KitchenItem[];
  includePantryStaples: boolean;
  dietaryFilters?: DietaryTag[];
  maxTimeMinutes?: number | null;
  /** Maximum missing required ingredients allowed (default 2 for "almost there" suggestions). */
  maxMissing?: number;
}

/**
 * Checks whether a recipe satisfies all selected dietary filters and optional max cook time.
 */
export function passesDietaryAndTimeFilters(
  recipe: Recipe,
  dietaryFilters: DietaryTag[] = [],
  maxTimeMinutes: number | null = null
): boolean {
  if (
    maxTimeMinutes !== null &&
    recipe.prepMinutes + recipe.cookMinutes > maxTimeMinutes
  ) {
    return false;
  }

  for (const tag of dietaryFilters) {
    if (!recipe.dietaryTags.includes(tag)) {
      return false;
    }
  }
  return true;
}

/**
 * Builds the effective set of ingredient IDs available in the user's kitchen,
 * adding pantry staples when `includePantryStaples` is enabled.
 */
export function buildEffectiveKitchenSet(
  kitchenItems: KitchenItem[],
  includePantryStaples: boolean
): Set<string> {
  const available = new Set<string>(kitchenItems.map((item) => item.ingredientId));
  if (includePantryStaples) {
    for (const stapleId of PANTRY_STAPLE_IDS) {
      available.add(stapleId);
    }
  }
  return available;
}

/**
 * Evaluates a single recipe against the user's kitchen items and returns
 * match percentage, ranking score, missing items, and in-kitchen substitutions.
 * Returns null when the recipe requires more than `maxMissing` items or uses zero
 * of the user's entered non-staple ingredients (when the user entered at least one).
 */
export function evaluateRecipeMatch(
  recipe: Recipe,
  kitchenItems: KitchenItem[],
  includePantryStaples: boolean,
  maxMissing = 2
): RecipeMatchResult | null {
  const availableSet = buildEffectiveKitchenSet(kitchenItems, includePantryStaples);
  const stapleSet = new Set<string>(PANTRY_STAPLE_IDS);
  const useUpFirstSet = new Set<string>(
    kitchenItems.filter((item) => item.useUpFirst).map((item) => item.ingredientId)
  );
  const userEnteredSet = new Set<string>(
    kitchenItems.map((item) => item.ingredientId)
  );

  const requiredIngredients = recipe.ingredients.filter((ing) => !ing.isOptional);
  if (requiredIngredients.length === 0) return null;

  const matchedRequiredIds: string[] = [];
  const useUpFirstMatchedIds: string[] = [];
  const missingRequired: RecipeIngredient[] = [];
  let matchedNonStapleCount = 0;

  for (const ing of requiredIngredients) {
    if (availableSet.has(ing.ingredientId)) {
      matchedRequiredIds.push(ing.ingredientId);
      if (useUpFirstSet.has(ing.ingredientId)) {
        useUpFirstMatchedIds.push(ing.ingredientId);
      }
      if (!stapleSet.has(ing.ingredientId) || userEnteredSet.has(ing.ingredientId)) {
        matchedNonStapleCount++;
      }
    } else {
      missingRequired.push(ing);
    }
  }

  // Require at least 1 matched non-staple ingredient if the user entered any non-staple items,
  // so salt + water alone never flood results when the user specifically entered "eggs".
  const userNonStapleCount = kitchenItems.filter(
    (item) => !stapleSet.has(item.ingredientId)
  ).length;

  if (userNonStapleCount > 0 && matchedNonStapleCount === 0) {
    return null;
  }

  if (kitchenItems.length === 0 && !includePantryStaples) {
    return null;
  }

  if (missingRequired.length > maxMissing) {
    return null;
  }

  // Check if any missing item can be swapped with something the user ALREADY has.
  const substitutions: SubstitutionMatch[] = [];
  const ingredientNameMap = new Map<string, string>();
  for (const ing of recipe.ingredients) {
    ingredientNameMap.set(ing.ingredientId, ing.ingredientName);
  }

  for (const missing of missingRequired) {
    const foundSubId = missing.substitutionIngredientIds.find((subId) =>
      availableSet.has(subId)
    );
    if (foundSubId) {
      substitutions.push({
        missingIngredientId: missing.ingredientId,
        missingIngredientName: missing.ingredientName,
        availableSubstituteId: foundSubId,
        availableSubstituteName:
          ingredientNameMap.get(foundSubId) || foundSubId.replaceAll('-', ' '),
        note:
          missing.substitutionNote ||
          `You can swap ${missing.ingredientName.toLowerCase()} for ${foundSubId.replaceAll('-', ' ')}.`,
      });
    }
  }

  const matchPercent = Math.round(
    (matchedRequiredIds.length / requiredIngredients.length) * 100
  );

  // Scoring formula:
  // - Base score: matchPercent (0 to 100)
  // - Missing penalty: -18 per missing item, reduced to -9 if an in-kitchen swap is available
  // - Use-up-first boost: +22 per expiring ingredient used
  // - User-coverage tie-breaker: up to +10 based on share of user's entered ingredients used
  let missingPenalty = 0;
  for (const missing of missingRequired) {
    const hasSwap = substitutions.some(
      (s) => s.missingIngredientId === missing.ingredientId
    );
    missingPenalty += hasSwap ? 9 : 18;
  }

  const useUpFirstBoost = useUpFirstMatchedIds.length * 22;
  const userCoverageBonus =
    kitchenItems.length > 0
      ? Math.round((matchedNonStapleCount / Math.max(1, userNonStapleCount)) * 10)
      : 0;

  const rankScore =
    matchPercent - missingPenalty + useUpFirstBoost + userCoverageBonus;

  return {
    recipe,
    matchPercent,
    rankScore,
    matchedRequiredIds,
    matchedNonStapleCount,
    totalUserNonStapleCount: userNonStapleCount,
    useUpFirstMatchedIds,
    missingRequired,
    substitutions,
    usesCountOfUserTotal: {
      used: kitchenItems.filter((item) =>
        recipe.ingredients.some((ri) => ri.ingredientId === item.ingredientId)
      ).length,
      total: kitchenItems.length,
    },
  };
}

/**
 * Matches and ranks all recipes for the user's kitchen and active filters.
 */
export function matchRecipes({
  recipes,
  kitchenItems,
  includePantryStaples,
  dietaryFilters = [],
  maxTimeMinutes = null,
  maxMissing = 2,
}: MatchOptions): RecipeMatchResult[] {
  const filteredRecipes = recipes.filter((r) =>
    passesDietaryAndTimeFilters(r, dietaryFilters, maxTimeMinutes)
  );

  // When the user hasn't entered any ingredients yet, return all filtered recipes
  // sorted alphabetically/by quickness so they can still browse cleanly.
  if (kitchenItems.length === 0) {
    return filteredRecipes
      .map((recipe) => ({
        recipe,
        matchPercent: 0,
        rankScore: 0,
        matchedRequiredIds: [],
        matchedNonStapleCount: 0,
        totalUserNonStapleCount: 0,
        useUpFirstMatchedIds: [],
        missingRequired: recipe.ingredients.filter(
          (i) =>
            !i.isOptional &&
            !(
              includePantryStaples &&
              (PANTRY_STAPLE_IDS as readonly string[]).includes(i.ingredientId)
            )
        ),
        substitutions: [],
        usesCountOfUserTotal: { used: 0, total: 0 },
      }))
      .sort(
        (a, b) =>
          a.recipe.prepMinutes +
          a.recipe.cookMinutes -
          (b.recipe.prepMinutes + b.recipe.cookMinutes)
      );
  }

  const matches: RecipeMatchResult[] = [];
  for (const recipe of filteredRecipes) {
    const result = evaluateRecipeMatch(
      recipe,
      kitchenItems,
      includePantryStaples,
      maxMissing
    );
    if (result) {
      matches.push(result);
    }
  }

  return matches.sort((a, b) => {
    if (b.rankScore !== a.rankScore) return b.rankScore - a.rankScore;
    if (b.matchPercent !== a.matchPercent) return b.matchPercent - a.matchPercent;
    return a.missingRequired.length - b.missingRequired.length;
  });
}

/**
 * When zero recipes match, determines which single common everyday ingredient
 * would unlock the highest number of recipes if added to the user's kitchen.
 */
export function suggestUnlockingIngredients({
  recipes,
  allIngredients,
  kitchenItems,
  includePantryStaples,
  dietaryFilters = [],
  maxTimeMinutes = null,
  limit = 3,
}: {
  recipes: Recipe[];
  allIngredients: Ingredient[];
  kitchenItems: KitchenItem[];
  includePantryStaples: boolean;
  dietaryFilters?: DietaryTag[];
  maxTimeMinutes?: number | null;
  limit?: number;
}): UnlockSuggestion[] {
  const existingIds = buildEffectiveKitchenSet(kitchenItems, includePantryStaples);
  const filteredRecipes = recipes.filter((r) =>
    passesDietaryAndTimeFilters(r, dietaryFilters, maxTimeMinutes)
  );

  const candidates = allIngredients.filter(
    (ing) => !existingIds.has(ing.id) && ing.commonness !== 'occasional'
  );

  const countForMissingLimit = (missingLimit: number): UnlockSuggestion[] => {
    const out: UnlockSuggestion[] = [];
    for (const candidate of candidates) {
      const simulatedKitchen: KitchenItem[] = [
        ...kitchenItems,
        { ingredientId: candidate.id, useUpFirst: false },
      ];
      let unlockedCount = 0;
      for (const recipe of filteredRecipes) {
        const res = evaluateRecipeMatch(
          recipe,
          simulatedKitchen,
          includePantryStaples,
          missingLimit
        );
        if (res) unlockedCount++;
      }
      if (unlockedCount > 0) {
        out.push({ ingredient: candidate, unlockedCount });
      }
    }
    return out;
  };

  let suggestions = countForMissingLimit(1);
  if (suggestions.length === 0) {
    suggestions = countForMissingLimit(2);
  }

  return suggestions
    .sort((a, b) => b.unlockedCount - a.unlockedCount)
    .slice(0, limit);
}
