# PantryPlate

**Cook great meals from what is already in your kitchen.**

PantryPlate is an accessible, ad-free web app built with **React JS (Vite + TypeScript + React Router + Tailwind CSS)** and an **Express + SQLite (`node:sqlite`)** backend. It helps home cooks and families turn everyday fridge and cupboard items into simple, tasty meals—reducing food waste without pushing extra grocery trips.

---

## Quick Start

### Prerequisites
- **Node.js 22.13+ or 26+** (uses built-in `node:sqlite`, zero native compilation required)
- **npm 10+**

### Install & Run (Development)
```bash
npm install
npm run dev
```
- **Frontend (React + Vite):** `http://127.0.0.1:5173`
- **Backend API (Express + SQLite):** `http://127.0.0.1:3001`

On first start, `server/seed.ts` automatically creates `data/pantryplate.db` and seeds:
- **68 common everyday & staple ingredients** (`commonness`: `staple`, `everyday`, or `occasional`)
- **50 simple everyday recipes** with plain-language steps, substitutions, and leftover storage tips
- **Starter community posts, comments, and demo accounts**

### Production Build & Start
```bash
npm run build
$env:NODE_ENV="production"; npm start
```
*(On macOS/Linux: `NODE_ENV=production npm start`)*

### Tests & Audits
```bash
# TypeScript check
npm run typecheck

# Matching engine & seed data integrity unit tests
npm test

# Full Playwright + axe-core WCAG 2.2 AA browser audit (desktop, 375px mobile, dark mode, keyboard)
npm run audit:e2e -- phase-e
```

---

## Demo Accounts (Local Testing)
| Role | Email | Password | Notes |
| :--- | :--- | :--- | :--- |
| **Home Cook (Member)** | `maya@pantryplate.local` | `pantrydemo123` | Pre-saved `vegetarian` preference |
| **Community Moderator** | `mod@pantryplate.local` | `modpantry123` | Access to Moderation Queue on `/account` |

*(You can also register any new account from `/account`, or click the one-tap demo buttons.)*

---

## Architecture Overview

- **`src/lib/matching.ts`**: Pure, documented, unit-tested recipe matching engine:
  - Merges user ingredients with optional `PANTRY_STAPLE_IDS` (`salt`, `black-pepper`, `cooking-oil`, `water`).
  - Computes `matchPercent`, applies missing-item penalties (halved when an in-kitchen substitution exists), and boosts recipes containing **`★ Use up first`** items.
  - Calculates single-ingredient unlock suggestions (`suggestUnlockingIngredients`) when 0 recipes match.
- **`src/context/`**: `ThemeContext` (light/dark mode), `KitchenContext` (ingredients, live matches, instant dietary/time filters), `AuthContext` (cookie sessions & saved dietary preferences).
- **`server/`**: Express 5 API with `node:sqlite` (`DatabaseSync`), Zod request validation, scrypt password hashing, `httpOnly` session cookies, honeypot spam fields, and sliding-window rate limiting.

---

## How New Recipes & Ingredients Are Added Later

1. **Ingredients (`server/seed-ingredients.ts`):**
   Add an entry with a unique `id`, `name`, `category`, `commonness` (`staple` | `everyday` | `occasional`), `isPantryStaple`, and `aliases` for search matching. Keep all ingredients everyday supermarket staples—no specialty items.
2. **Recipes (`server/seed-recipes.ts`):**
   Add a `RawRecipe` entry using only valid ingredient IDs, plain-language steps (~6th-grade reading level), verified `dietaryTags`, optional `substitutionIngredientIds`, and a `storageTip`.
3. **Verify Integrity Automatically:**
   Run `npm test` — `src/lib/seed-integrity.test.ts` checks that every ingredient ID, substitution ID, and dietary tag rule (vegan, vegetarian, dairy-free, gluten-free, nut-free, halal, kosher) is valid.
4. **Future CMS / Admin Growth:**
   Because recipes live in SQLite (`recipes` + `recipe_ingredients`), adding a moderator-only recipe submission form or importing JSON batches later only requires an authenticated `POST /api/recipes` route using the same Zod + dietary verification rules.

---

## Related Documentation
- [Core Values in the Product](docs/CORE_VALUES.md)
- [Future Roadmap & Ideas](docs/FUTURE_IDEAS.md)
