import { db, initSchema } from './db';
import { INGREDIENTS_SEED } from './seed-ingredients';
import { RECIPES_SEED } from './seed-recipes';
import { hashPassword } from './auth';

export function seedDatabase() {
  initSchema();

  const ingCount = (
    db.prepare('SELECT COUNT(*) as c FROM ingredients').get() as { c: number }
  ).c;

  if (ingCount === 0) {
    const insertIng = db.prepare(
      `INSERT INTO ingredients (id, name, category, commonness, is_pantry_staple, aliases)
       VALUES (?, ?, ?, ?, ?, ?)`
    );
    db.exec('BEGIN');
    try {
      for (const ing of INGREDIENTS_SEED) {
        insertIng.run(
          ing.id,
          ing.name,
          ing.category,
          ing.commonness,
          ing.isPantryStaple ? 1 : 0,
          JSON.stringify(ing.aliases)
        );
      }
      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }
  }

  const recipeCount = (
    db.prepare('SELECT COUNT(*) as c FROM recipes').get() as { c: number }
  ).c;

  if (recipeCount === 0) {
    const insertRecipe = db.prepare(
      `INSERT INTO recipes (
        id, slug, title, summary, prep_minutes, cook_minutes, difficulty,
        default_servings, illustration_theme, image_alt, dietary_tags, steps, storage_tip
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    const insertRecIng = db.prepare(
      `INSERT INTO recipe_ingredients (
        recipe_id, ingredient_id, quantity, unit, prep_note, is_optional,
        substitution_ingredient_ids, substitution_note
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    );

    db.exec('BEGIN');
    try {
      for (const r of RECIPES_SEED) {
        insertRecipe.run(
          r.id,
          r.slug,
          r.title,
          r.summary,
          r.prepMinutes,
          r.cookMinutes,
          r.difficulty,
          r.defaultServings,
          r.illustrationTheme,
          r.imageAlt,
          JSON.stringify(r.dietaryTags),
          JSON.stringify(r.steps),
          r.storageTip
        );
        for (const ri of r.ingredients) {
          insertRecIng.run(
            r.id,
            ri.ingredientId,
            ri.quantity,
            ri.unit,
            ri.prepNote ?? null,
            ri.isOptional ? 1 : 0,
            JSON.stringify(ri.substitutionIngredientIds),
            ri.substitutionNote ?? null
          );
        }
      }
      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }
  }

  // Seed friendly starter community accounts and posts if none exist
  const userCount = (
    db.prepare('SELECT COUNT(*) as c FROM users').get() as { c: number }
  ).c;

  if (userCount === 0) {
    const insertUser = db.prepare(
      `INSERT INTO users (id, email, display_name, password_hash, role, saved_dietary_tags)
       VALUES (?, ?, ?, ?, ?, ?)`
    );

    insertUser.run(
      'user-maya',
      'maya@pantryplate.local',
      'Maya K.',
      hashPassword('pantrydemo123'),
      'member',
      JSON.stringify(['vegetarian'])
    );
    insertUser.run(
      'user-sam',
      'sam@pantryplate.local',
      'Sam R.',
      hashPassword('pantrydemo123'),
      'member',
      JSON.stringify([])
    );
    insertUser.run(
      'user-mod',
      'mod@pantryplate.local',
      'Chef Jordan (Mod)',
      hashPassword('modpantry123'),
      'moderator',
      JSON.stringify([])
    );

    const insertPost = db.prepare(
      `INSERT INTO community_posts (id, author_id, post_type, title, body, rescued_ingredient, helpful_count, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'visible')`
    );
    const insertComment = db.prepare(
      `INSERT INTO community_comments (id, post_id, author_id, body, status)
       VALUES (?, ?, ?, ?, 'visible')`
    );

    insertPost.run(
      'post-1',
      'user-maya',
      'rescue',
      'Turned 3 spotty bananas and half a jar of oats into breakfast for 3 days',
      'I almost tossed three black bananas on Sunday night. Made the 3-Ingredient Banana Oat Pancakes and froze the extras between wax paper. My kids toasted them before school all week!',
      'Bananas',
      14
    );
    insertPost.run(
      'post-2',
      'user-sam',
      'tip',
      'Freeze wilting spinach flat in a zip bag for instant soups and rice bowls',
      'Whenever baby spinach starts looking sad in the crisper, wash it, pat it dry, and freeze it flat. You can crush handfuls straight into hot fried rice or lentil soup with zero chopping.',
      'Spinach',
      19
    );
    insertPost.run(
      'post-3',
      'user-maya',
      'remix',
      'Added a spoon of peanut butter to the Tomato Chickpea Skillet',
      'Ran out of cumin halfway through cooking, so I stirred in a spoonful of peanut butter and a dash of chili flakes. Made a rich, creamy stew over plain rice!',
      'Chickpeas',
      9
    );
    insertPost.run(
      'post-4',
      'user-sam',
      'question',
      'What is your favorite fast meal for leftover half-used cans of tomato paste?',
      'I always end up with two tablespoons left in a can after making toast pizza. Any quick ideas before it molds in the fridge?',
      'Tomato Paste',
      6
    );

    insertComment.run(
      'comment-1',
      'post-4',
      'user-maya',
      'Drop spoonfuls onto a small plate or wax paper, freeze solid, then toss the frozen dollops into a freezer bag! Next time you make soup or pasta, just drop one cube in.'
    );
    insertComment.run(
      'comment-2',
      'post-1',
      'user-mod',
      'Love this! Freezing extras flat keeps them from sticking together in the morning rush.'
    );
  }
}
