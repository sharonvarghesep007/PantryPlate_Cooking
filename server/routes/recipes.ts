import { Router } from 'express';
import { db } from '../db';
import type {
  DietaryTag,
  Difficulty,
  Ingredient,
  IngredientCategory,
  IngredientCommonness,
  Recipe,
  RecipeIngredient,
  RecipeStep,
} from '../../src/types';

export const recipesRouter = Router();

export function loadAllIngredients(): Ingredient[] {
  const rows = db
    .prepare(
      'SELECT id, name, category, commonness, is_pantry_staple, aliases FROM ingredients ORDER BY name ASC'
    )
    .all() as Array<{
    id: string;
    name: string;
    category: IngredientCategory;
    commonness: IngredientCommonness;
    is_pantry_staple: number;
    aliases: string;
  }>;

  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    category: r.category,
    commonness: r.commonness,
    isPantryStaple: Boolean(r.is_pantry_staple),
    aliases: JSON.parse(r.aliases) as string[],
  }));
}

export function loadAllRecipes(includeUnapproved = false): Recipe[] {
  const recipeRows = db
    .prepare(
      `SELECT r.id, r.slug, r.title, r.summary, r.prep_minutes, r.cook_minutes, r.difficulty,
              r.default_servings, r.illustration_theme, r.image_alt, r.dietary_tags, r.steps, r.storage_tip,
              r.author_id, u.display_name as author_name, r.status, r.is_community, r.photo_data, r.moderation_note
       FROM recipes r
       LEFT JOIN users u ON u.id = r.author_id
       ${includeUnapproved ? '' : "WHERE r.status = 'approved'"}`
    )
    .all() as Array<{
    id: string;
    slug: string;
    title: string;
    summary: string;
    prep_minutes: number;
    cook_minutes: number;
    difficulty: Difficulty;
    default_servings: number;
    illustration_theme: string;
    image_alt: string;
    dietary_tags: string;
    steps: string;
    storage_tip: string;
    author_id: string | null;
    author_name: string | null;
    status: 'approved' | 'pending' | 'rejected';
    is_community: number;
    photo_data: string | null;
    moderation_note: string | null;
  }>;

  const riRows = db
    .prepare(
      `SELECT ri.recipe_id, ri.ingredient_id, i.name as ingredient_name,
              ri.quantity, ri.unit, ri.prep_note, ri.is_optional,
              ri.substitution_ingredient_ids, ri.substitution_note
       FROM recipe_ingredients ri
       JOIN ingredients i ON i.id = ri.ingredient_id
       ORDER BY ri.id ASC`
    )
    .all() as Array<{
    recipe_id: string;
    ingredient_id: string;
    ingredient_name: string;
    quantity: number;
    unit: string;
    prep_note: string | null;
    is_optional: number;
    substitution_ingredient_ids: string;
    substitution_note: string | null;
  }>;

  const byRecipe = new Map<string, RecipeIngredient[]>();
  for (const row of riRows) {
    const list = byRecipe.get(row.recipe_id) ?? [];
    list.push({
      ingredientId: row.ingredient_id,
      ingredientName: row.ingredient_name,
      quantity: row.quantity,
      unit: row.unit,
      prepNote: row.prep_note ?? undefined,
      isOptional: Boolean(row.is_optional),
      substitutionIngredientIds: JSON.parse(row.substitution_ingredient_ids) as string[],
      substitutionNote: row.substitution_note ?? undefined,
    });
    byRecipe.set(row.recipe_id, list);
  }

  return recipeRows.map((r) => ({
    id: r.id,
    slug: r.slug,
    title: r.title,
    summary: r.summary,
    prepMinutes: r.prep_minutes,
    cookMinutes: r.cook_minutes,
    difficulty: r.difficulty,
    defaultServings: r.default_servings,
    illustrationTheme: r.illustration_theme,
    imageAlt: r.image_alt,
    dietaryTags: JSON.parse(r.dietary_tags) as DietaryTag[],
    steps: JSON.parse(r.steps) as RecipeStep[],
    storageTip: r.storage_tip,
    authorId: r.author_id,
    authorName: r.author_name,
    status: r.status,
    isCommunity: Boolean(r.is_community),
    photoData: r.photo_data,
    moderationNote: r.moderation_note,
    ingredients: byRecipe.get(r.id) ?? [],
  }));
}

recipesRouter.get('/ingredients', (_req, res) => {
  res.json({ ingredients: loadAllIngredients() });
});

recipesRouter.get('/recipes', (_req, res) => {
  res.json({ recipes: loadAllRecipes() });
});

recipesRouter.get('/recipes/:slug', (req, res) => {
  const all = loadAllRecipes();
  const recipe = all.find((r) => r.slug === req.params.slug);
  if (!recipe) {
    res.status(404).json({ error: 'Recipe not found.' });
    return;
  }
  res.json({ recipe });
});
