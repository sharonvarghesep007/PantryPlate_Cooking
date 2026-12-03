import type { DietaryTag, Ingredient, KitchenItem, Recipe } from '../types';
import {
    buildEffectiveKitchenSet,
    passesDietaryAndTimeFilters,
    PANTRY_STAPLE_IDS,
} from './matching';

export interface GapStep {
    ingredient: Ingredient;
    /** Recipes that become fully cookable once this item (and earlier steps) are bought. */
    newlyUnlocked: Recipe[];
}

export interface GapPlan {
    steps: GapStep[];
    alreadyReadyCount: number;
    totalUnlocked: number;
}

export interface GapListOptions {
    recipes: Recipe[];
    allIngredients: Ingredient[];
    kitchenItems: KitchenItem[];
    includePantryStaples: boolean;
    dietaryFilters?: DietaryTag[];
    maxTimeMinutes?: number | null;
    /** Maximum number of extra items to suggest (default 3). */
    maxItems?: number;
}

/**
 * Greedy set-cover: repeatedly pick the common ingredient that unlocks the most
 * additional recipes. Ties (and cases where nothing unlocks yet) are broken by
 * "progress": how close the item brings recipes to being fully cookable.
 *
 * Only recipes that use at least one ingredient the user entered are considered,
 * and "occasional" ingredients are never suggested, so the list stays cheap and common.
 */
export function computeGapList({
    recipes,
    allIngredients,
    kitchenItems,
    includePantryStaples,
    dietaryFilters = [],
    maxTimeMinutes = null,
    maxItems = 3,
}: GapListOptions): GapPlan {
    const empty: GapPlan = { steps: [], alreadyReadyCount: 0, totalUnlocked: 0 };

    const stapleIds = new Set<string>(PANTRY_STAPLE_IDS);
    const userNonStaple = new Set(
        kitchenItems.map((k) => k.ingredientId).filter((id) => !stapleIds.has(id))
    );
    if (userNonStaple.size === 0) return empty;

    const available = buildEffectiveKitchenSet(kitchenItems, includePantryStaples);
    const candidates = allIngredients.filter(
        (i) => i.commonness !== 'occasional' && !available.has(i.id)
    );
    const candidateIds = new Set(candidates.map((c) => c.id));

    let alreadyReadyCount = 0;
    let pending: Array<{ recipe: Recipe; missing: Set<string> }> = [];

    for (const recipe of recipes) {
        if (!passesDietaryAndTimeFilters(recipe, dietaryFilters, maxTimeMinutes)) continue;
        if (!recipe.ingredients.some((i) => userNonStaple.has(i.ingredientId))) continue;

        const required = [
            ...new Set(recipe.ingredients.filter((i) => !i.isOptional).map((i) => i.ingredientId)),
        ];
        if (required.length === 0) continue;

        const missing = required.filter((id) => !available.has(id));
        if (missing.length === 0) {
            alreadyReadyCount++;
        } else if (missing.length <= maxItems && missing.every((id) => candidateIds.has(id))) {
            pending.push({ recipe, missing: new Set(missing) });
        }
    }

    const steps: GapStep[] = [];
    const picked = new Set<string>();

    for (let n = 0; n < maxItems && pending.length > 0; n++) {
        let best: { ingredient: Ingredient; unlocked: number; progress: number } | null = null;

        for (const candidate of candidates) {
            if (picked.has(candidate.id)) continue;
            let unlocked = 0;
            let progress = 0;
            for (const p of pending) {
                if (!p.missing.has(candidate.id)) continue;
                progress += 1 / p.missing.size;
                if (p.missing.size === 1) unlocked++;
            }
            if (progress === 0) continue;
            if (
                !best ||
                unlocked > best.unlocked ||
                (unlocked === best.unlocked && progress > best.progress)
            ) {
                best = { ingredient: candidate, unlocked, progress };
            }
        }

        if (!best) break;
        picked.add(best.ingredient.id);

        const newlyUnlocked: Recipe[] = [];
        const stillPending: typeof pending = [];
        for (const p of pending) {
            const removed = p.missing.delete(best.ingredient.id);
            if (removed && p.missing.size === 0) newlyUnlocked.push(p.recipe);
            else stillPending.push(p);
        }
        pending = stillPending;
        steps.push({ ingredient: best.ingredient, newlyUnlocked });
    }

    // Drop trailing items that unlock nothing on their own.
    while (steps.length > 0 && steps[steps.length - 1].newlyUnlocked.length === 0) {
        steps.pop();
    }

    const totalUnlocked = steps.reduce((sum, s) => sum + s.newlyUnlocked.length, 0);
    return { steps, alreadyReadyCount, totalUnlocked };
}