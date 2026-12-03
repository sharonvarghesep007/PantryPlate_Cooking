import { describe, expect, it } from 'vitest';
import { computeGapList } from './gapList';
import type { Ingredient, Recipe } from '../types';

function ing(id: string, commonness: Ingredient['commonness'] = 'everyday'): Ingredient {
    return { id, name: id, category: 'pantry', commonness, isPantryStaple: false, aliases: [] };
}

function recipe(id: string, required: string[]): Recipe {
    return {
        id,
        slug: id,
        title: id,
        summary: '',
        prepMinutes: 5,
        cookMinutes: 5,
        difficulty: 'Easy',
        defaultServings: 2,
        illustrationTheme: 'bowl',
        imageAlt: '',
        dietaryTags: [],
        storageTip: '',
        steps: [],
        ingredients: required.map((ingredientId) => ({
            ingredientId,
            ingredientName: ingredientId,
            quantity: 1,
            unit: '',
            isOptional: false,
            substitutionIngredientIds: [],
        })),
    };
}

const base = {
    includePantryStaples: false,
    kitchenItems: [{ ingredientId: 'egg', useUpFirst: false }],
};

describe('computeGapList', () => {
    it('picks the item that unlocks the most recipes first', () => {
        const plan = computeGapList({
            ...base,
            allIngredients: [ing('egg'), ing('cheese'), ing('onion')],
            recipes: [recipe('a', ['egg', 'cheese']), recipe('b', ['egg', 'cheese']), recipe('c', ['egg', 'onion'])],
            maxItems: 1,
        });
        expect(plan.steps).toHaveLength(1);
        expect(plan.steps[0].ingredient.id).toBe('cheese');
        expect(plan.steps[0].newlyUnlocked.map((r) => r.id).sort()).toEqual(['a', 'b']);
        expect(plan.totalUnlocked).toBe(2);
    });

    it('never suggests occasional ingredients', () => {
        const plan = computeGapList({
            ...base,
            allIngredients: [ing('egg'), ing('tofu', 'occasional')],
            recipes: [recipe('d', ['egg', 'tofu'])],
        });
        expect(plan.steps).toHaveLength(0);
    });

    it('combines two items when no single item unlocks a recipe', () => {
        const plan = computeGapList({
            ...base,
            allIngredients: [ing('egg'), ing('x'), ing('y')],
            recipes: [recipe('e', ['egg', 'x', 'y']), recipe('f', ['egg', 'x', 'y'])],
            maxItems: 2,
        });
        expect(plan.steps.map((s) => s.ingredient.id).sort()).toEqual(['x', 'y']);
        expect(plan.totalUnlocked).toBe(2);
    });

    it('counts recipes that are already cookable and does not list them as unlocked', () => {
        const plan = computeGapList({
            ...base,
            allIngredients: [ing('egg'), ing('cheese')],
            recipes: [recipe('g', ['egg']), recipe('h', ['egg', 'cheese'])],
        });
        expect(plan.alreadyReadyCount).toBe(1);
        expect(plan.totalUnlocked).toBe(1);
    });

    it('returns nothing when the kitchen is empty', () => {
        const plan = computeGapList({
            recipes: [recipe('i', ['egg'])],
            allIngredients: [ing('egg')],
            kitchenItems: [],
            includePantryStaples: true,
        });
        expect(plan.steps).toHaveLength(0);
    });
});