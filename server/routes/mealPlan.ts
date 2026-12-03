import { Router } from 'express';
import { z } from 'zod';
import { db } from '../db';
import { requireAuth, type AuthedRequest } from '../auth';

export const mealPlanRouter = Router();

const SLOTS = ['breakfast', 'lunch', 'dinner'] as const;

const putSchema = z.object({
    dayIndex: z.number().int().min(0).max(6),
    slot: z.enum(SLOTS),
    recipeSlug: z.string().min(1).max(200),
    servings: z.number().int().min(1).max(12).optional(),
});

mealPlanRouter.get('/plan', requireAuth, (req: AuthedRequest, res) => {
    const rows = db
        .prepare(
            `SELECT mp.day_index, mp.slot, mp.servings, r.slug
       FROM meal_plans mp
       JOIN recipes r ON r.id = mp.recipe_id
       WHERE mp.user_id = ?`
        )
        .all(req.user!.id) as Array<{
            day_index: number;
            slot: string;
            servings: number;
            slug: string;
        }>;

    res.json({
        plan: rows.map((r) => ({
            dayIndex: r.day_index,
            slot: r.slot,
            servings: r.servings,
            recipeSlug: r.slug,
        })),
    });
});

mealPlanRouter.put('/plan', requireAuth, (req: AuthedRequest, res) => {
    const parsed = putSchema.safeParse(req.body);
    if (!parsed.success) {
        res.status(400).json({ error: 'Invalid meal plan entry.' });
        return;
    }
    const { dayIndex, slot, recipeSlug, servings } = parsed.data;

    const recipe = db.prepare('SELECT id FROM recipes WHERE slug = ?').get(recipeSlug) as
        | { id: string }
        | undefined;
    if (!recipe) {
        res.status(404).json({ error: 'Recipe not found.' });
        return;
    }

    db.prepare(
        `INSERT INTO meal_plans (user_id, day_index, slot, recipe_id, servings)
     VALUES (?, ?, ?, ?, ?)
     ON CONFLICT (user_id, day_index, slot)
     DO UPDATE SET recipe_id = excluded.recipe_id, servings = excluded.servings`
    ).run(req.user!.id, dayIndex, slot, recipe.id, servings ?? 2);

    res.json({ ok: true });
});

mealPlanRouter.delete('/plan/:dayIndex/:slot', requireAuth, (req: AuthedRequest, res) => {
    db.prepare('DELETE FROM meal_plans WHERE user_id = ? AND day_index = ? AND slot = ?').run(
        req.user!.id,
        Number(req.params.dayIndex),
        String(req.params.slot)
    );
    res.json({ ok: true });
});