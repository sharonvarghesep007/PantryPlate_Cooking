import { describe, expect, it } from 'vitest';
import {
  evaluateRecipeMatch,
  matchRecipes,
  suggestUnlockingIngredients,
} from './matching';
import type { Ingredient, Recipe } from '../types';

const SAMPLE_INGREDIENTS: Ingredient[] = [
  { id: 'egg', name: 'Eggs', category: 'proteins', commonness: 'everyday', isPantryStaple: false, aliases: [] },
  { id: 'spinach', name: 'Spinach', category: 'vegetables', commonness: 'everyday', isPantryStaple: false, aliases: [] },
  { id: 'white-rice', name: 'White Rice', category: 'grains', commonness: 'everyday', isPantryStaple: false, aliases: [] },
  { id: 'cheddar-cheese', name: 'Cheddar Cheese', category: 'dairy', commonness: 'everyday', isPantryStaple: false, aliases: [] },
  { id: 'milk', name: 'Milk', category: 'dairy', commonness: 'everyday', isPantryStaple: false, aliases: [] },
  { id: 'onion', name: 'Onion', category: 'vegetables', commonness: 'everyday', isPantryStaple: false, aliases: [] },
  { id: 'salt', name: 'Salt', category: 'pantry', commonness: 'staple', isPantryStaple: true, aliases: [] },
  { id: 'cooking-oil', name: 'Cooking Oil', category: 'pantry', commonness: 'staple', isPantryStaple: true, aliases: [] },
];

const SAMPLE_RECIPES: Recipe[] = [
  {
    id: 'r1',
    slug: 'egg-fried-rice',
    title: 'Simple Egg Fried Rice',
    summary: 'Quick fried rice with eggs.',
    prepMinutes: 5,
    cookMinutes: 10,
    difficulty: 'Easy',
    defaultServings: 2,
    illustrationTheme: 'bowl',
    imageAlt: 'Bowl of egg fried rice',
    dietaryTags: ['vegetarian', 'gluten-free', 'nut-free', 'halal', 'kosher'],
    storageTip: 'Store in fridge up to 2 days.',
    steps: [{ stepNumber: 1, text: 'Cook rice and scramble eggs.' }],
    ingredients: [
      { ingredientId: 'white-rice', ingredientName: 'White Rice', quantity: 2, unit: 'cups', isOptional: false, substitutionIngredientIds: [] },
      { ingredientId: 'egg', ingredientName: 'Eggs', quantity: 2, unit: 'whole', isOptional: false, substitutionIngredientIds: [] },
      { ingredientId: 'cooking-oil', ingredientName: 'Cooking Oil', quantity: 1, unit: 'tbsp', isOptional: false, substitutionIngredientIds: [] },
      { ingredientId: 'salt', ingredientName: 'Salt', quantity: 0.5, unit: 'tsp', isOptional: false, substitutionIngredientIds: [] },
    ],
  },
  {
    id: 'r2',
    slug: 'cheesy-spinach-eggs',
    title: 'Cheesy Spinach Scramble',
    summary: 'Warm scrambled eggs with spinach.',
    prepMinutes: 3,
    cookMinutes: 6,
    difficulty: 'Easy',
    defaultServings: 1,
    illustrationTheme: 'skillet',
    imageAlt: 'Skillet of spinach eggs',
    dietaryTags: ['vegetarian', 'gluten-free', 'nut-free', 'halal', 'kosher'],
    storageTip: 'Eat fresh for best texture.',
    steps: [{ stepNumber: 1, text: 'Scramble eggs with spinach and cheese.' }],
    ingredients: [
      { ingredientId: 'egg', ingredientName: 'Eggs', quantity: 2, unit: 'whole', isOptional: false, substitutionIngredientIds: [] },
      { ingredientId: 'spinach', ingredientName: 'Spinach', quantity: 1, unit: 'cup', isOptional: false, substitutionIngredientIds: [] },
      {
        ingredientId: 'cheddar-cheese',
        ingredientName: 'Cheddar Cheese',
        quantity: 0.25,
        unit: 'cup',
        isOptional: false,
        substitutionIngredientIds: ['milk'],
        substitutionNote: 'Splash in a tablespoon of milk for creamy eggs instead.',
      },
      { ingredientId: 'cooking-oil', ingredientName: 'Cooking Oil', quantity: 1, unit: 'tsp', isOptional: false, substitutionIngredientIds: [] },
    ],
  },
  {
    id: 'r3',
    slug: 'onion-omelet',
    title: 'Savory Onion Omelet',
    summary: 'Fluffy onion omelet.',
    prepMinutes: 5,
    cookMinutes: 5,
    difficulty: 'Easy',
    defaultServings: 1,
    illustrationTheme: 'skillet',
    imageAlt: 'Onion omelet',
    dietaryTags: ['vegetarian', 'dairy-free', 'gluten-free', 'nut-free', 'halal', 'kosher'],
    storageTip: 'Best eaten warm.',
    steps: [{ stepNumber: 1, text: 'Cook onions and fold into beaten eggs.' }],
    ingredients: [
      { ingredientId: 'egg', ingredientName: 'Eggs', quantity: 2, unit: 'whole', isOptional: false, substitutionIngredientIds: [] },
      { ingredientId: 'onion', ingredientName: 'Onion', quantity: 0.5, unit: 'whole', isOptional: false, substitutionIngredientIds: [] },
      { ingredientId: 'cooking-oil', ingredientName: 'Cooking Oil', quantity: 1, unit: 'tsp', isOptional: false, substitutionIngredientIds: [] },
    ],
  },
];

describe('matching engine', () => {
  it('gives 100% match when pantry staples are included and all main items are present', () => {
    const res = evaluateRecipeMatch(
      SAMPLE_RECIPES[0],
      [
        { ingredientId: 'white-rice', useUpFirst: false },
        { ingredientId: 'egg', useUpFirst: false },
      ],
      true
    );

    expect(res).not.toBeNull();
    expect(res!.matchPercent).toBe(100);
    expect(res!.missingRequired).toHaveLength(0);
    expect(res!.usesCountOfUserTotal).toEqual({ used: 2, total: 2 });
  });

  it('excludes staples when includePantryStaples is false', () => {
    const res = evaluateRecipeMatch(
      SAMPLE_RECIPES[0],
      [
        { ingredientId: 'white-rice', useUpFirst: false },
        { ingredientId: 'egg', useUpFirst: false },
      ],
      false
    );

    expect(res).not.toBeNull();
    expect(res!.matchPercent).toBe(50);
    expect(res!.missingRequired.map((m) => m.ingredientId)).toEqual(['cooking-oil', 'salt']);
  });

  it('boosts recipes that use a "use up first" ingredient', () => {
    const ranked = matchRecipes({
      recipes: SAMPLE_RECIPES,
      kitchenItems: [
        { ingredientId: 'white-rice', useUpFirst: false },
        { ingredientId: 'egg', useUpFirst: false },
        { ingredientId: 'spinach', useUpFirst: true },
        { ingredientId: 'cheddar-cheese', useUpFirst: false },
      ],
      includePantryStaples: true,
    });

    expect(ranked[0].recipe.slug).toBe('cheesy-spinach-eggs');
    expect(ranked[0].useUpFirstMatchedIds).toEqual(['spinach']);
  });

  it('finds an in-kitchen substitution when an ingredient is missing', () => {
    const res = evaluateRecipeMatch(
      SAMPLE_RECIPES[1],
      [
        { ingredientId: 'egg', useUpFirst: false },
        { ingredientId: 'spinach', useUpFirst: false },
        { ingredientId: 'milk', useUpFirst: false },
      ],
      true
    );

    expect(res).not.toBeNull();
    expect(res!.missingRequired).toHaveLength(1);
    expect(res!.substitutions).toHaveLength(1);
    expect(res!.substitutions[0].availableSubstituteId).toBe('milk');
  });

  it('applies dietary filters cleanly', () => {
    const dairyFree = matchRecipes({
      recipes: SAMPLE_RECIPES,
      kitchenItems: [
        { ingredientId: 'egg', useUpFirst: false },
        { ingredientId: 'onion', useUpFirst: false },
        { ingredientId: 'spinach', useUpFirst: false },
        { ingredientId: 'cheddar-cheese', useUpFirst: false },
      ],
      includePantryStaples: true,
      dietaryFilters: ['dairy-free'],
    });

    expect(dairyFree.map((r) => r.recipe.slug)).toEqual(['onion-omelet']);
  });

  it('suggests the single best unlocking ingredient when zero recipes match', () => {
    const suggestions = suggestUnlockingIngredients({
      recipes: SAMPLE_RECIPES,
      allIngredients: SAMPLE_INGREDIENTS,
      kitchenItems: [{ ingredientId: 'white-rice', useUpFirst: false }],
      includePantryStaples: true,
    });

    // Adding 'egg' unlocks egg-fried-rice (100% match) and onion-omelet (1 missing)
    expect(suggestions[0].ingredient.id).toBe('egg');
    expect(suggestions[0].unlockedCount).toBeGreaterThanOrEqual(2);
  });
});
