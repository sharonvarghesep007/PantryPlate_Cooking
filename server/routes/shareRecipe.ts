import crypto from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import { db } from '../db';
import { requireAuth, type AuthedRequest } from '../auth';
import { sanitizePlainText } from '../validation';

export const shareRecipeRouter = Router();

const schema = z.object({
    title: z.string().trim().min(3).max(100),
    summary: z.string().trim().min(5).max(300),
    prepMinutes: z.number().int().min(0).max(600),
    cookMinutes: z.number().int().min(0).max(600),
    servings: z.number().int().min(1).max(12),
    storageTip: z.string().trim().max(300).default(''),
    steps: z.array(z.string().trim().min(1).max(500)).min(1).max(30),
    ingredients: z
        .array(
            z.object({
                name: z.string().trim().min(1).max(80),
                quantity: z.number().min(0).max(10000),
                unit: z.string().trim().max(20),
            })
        )
        .min(1)
        .max(40),
});

function slugify(s: string) {
    return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'recipe';
}

shareRecipeRouter.post('/recipes/community', requireAuth, (req: AuthedRequest, res) => {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
        res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid recipe.' });
        return;
    }
    const d = parsed.data;
    const id = `recipe-${crypto.randomUUID()}`;
    const slug = `${slugify(d.title)}-${crypto.randomBytes(3).toString('hex')}`;

    const steps = d.steps.map((text, i) => ({
        stepNumber: i + 1,
        text: sanitizePlainText(text),
    }));

    try {
        db.exec('BEGIN');

        db.prepare(
            `INSERT INTO recipes
        (id, slug, title, summary, prep_minutes, cook_minutes, difficulty, default_servings,
         illustration_theme, image_alt, dietary_tags, steps, storage_tip,
         author_id, status, is_community)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '[]', ?, ?, ?, 'approved', 1)`
        ).run(
            id,
            slug,
            sanitizePlainText(d.title),
            sanitizePlainText(d.summary),
            d.prepMinutes,
            d.cookMinutes,
            'Easy', // ADAPT: use a difficulty value your seed recipes use
            d.servings,
            'bowl', // ADAPT: use a valid illustration theme from seed-recipes.ts
            sanitizePlainText(d.title),
            JSON.stringify(steps),
            sanitizePlainText(d.storageTip),
            req.user!.id
        );

        for (const ing of d.ingredients) {
            const name = sanitizePlainText(ing.name);
            let row = db
                .prepare('SELECT id FROM ingredients WHERE lower(name) = lower(?)')
                .get(name) as { id: string } | undefined;

            if (!row) {
                const newId = `ing-${slugify(name)}-${crypto.randomBytes(2).toString('hex')}`;
                db.prepare(
                    `INSERT INTO ingredients (id, name, category, commonness, is_pantry_staple, aliases)
           VALUES (?, ?, 'other', 'common', 0, '[]')`
                ).run(newId, name); // ADAPT: category/commonness values your seed uses
                row = { id: newId };
            }

            db.prepare(
                `INSERT INTO recipe_ingredients (recipe_id, ingredient_id, quantity, unit)
         VALUES (?, ?, ?, ?)`
            ).run(id, row.id, ing.quantity, sanitizePlainText(ing.unit));
        }

        db.exec('COMMIT');
    } catch (e) {
        db.exec('ROLLBACK');
        console.error(e);
        res.status(500).json({ error: 'Could not save the recipe.' });
        return;
    }

    res.status(201).json({ slug });
});