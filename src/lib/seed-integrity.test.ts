import { describe, expect, it } from 'vitest';
import { INGREDIENTS_SEED } from '../../server/seed-ingredients';
import { RECIPES_SEED } from '../../server/seed-recipes';

describe('seed data integrity', () => {
  const validIngredientIds = new Set(INGREDIENTS_SEED.map((i) => i.id));

  it('seeds at least 50 unique recipes', () => {
    expect(RECIPES_SEED.length).toBe(50);
    const slugs = new Set(RECIPES_SEED.map((r) => r.slug));
    expect(slugs.size).toBe(50);
  });

  it('references only valid everyday ingredients and substitutions', () => {
    for (const recipe of RECIPES_SEED) {
      expect(recipe.steps.length).toBeGreaterThanOrEqual(2);
      expect(recipe.storageTip.length).toBeGreaterThan(10);
      for (const ing of recipe.ingredients) {
        expect(validIngredientIds.has(ing.ingredientId)).toBe(true);
        for (const subId of ing.substitutionIngredientIds) {
          expect(validIngredientIds.has(subId)).toBe(true);
        }
      }
    }
  });

  it('keeps dietary tags consistent with required ingredients', () => {
    const meatIds = new Set(['chicken-breast', 'ground-beef', 'tuna-canned', 'bacon', 'sausage']);
    const porkIds = new Set(['bacon', 'sausage']);
    const dairyIds = new Set(['cheddar-cheese', 'mozzarella', 'milk', 'butter', 'plain-yogurt', 'cream-cheese', 'parmesan', 'sour-cream']);
    const glutenIds = new Set(['pasta', 'bread', 'flour', 'tortilla', 'couscous', 'breadcrumbs', 'soy-sauce']);

    for (const r of RECIPES_SEED) {
      const reqIds = r.ingredients.filter((i) => !i.isOptional).map((i) => i.ingredientId);
      if (r.dietaryTags.includes('vegan')) {
        expect(reqIds.some((id) => meatIds.has(id) || dairyIds.has(id) || id === 'egg')).toBe(false);
      }
      if (r.dietaryTags.includes('vegetarian')) {
        expect(reqIds.some((id) => meatIds.has(id))).toBe(false);
      }
      if (r.dietaryTags.includes('dairy-free')) {
        expect(reqIds.some((id) => dairyIds.has(id))).toBe(false);
      }
      if (r.dietaryTags.includes('gluten-free')) {
        expect(reqIds.some((id) => glutenIds.has(id))).toBe(false);
      }
      if (r.dietaryTags.includes('nut-free')) {
        expect(reqIds.includes('peanut-butter')).toBe(false);
      }
      if (r.dietaryTags.includes('halal') || r.dietaryTags.includes('kosher')) {
        expect(reqIds.some((id) => porkIds.has(id))).toBe(false);
      }
    }
  });
});
