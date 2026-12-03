# How PantryPlate's Three Core Values Show Up in the Product

Every feature in PantryPlate was shaped by three non-negotiable values:

---

## 1. Sustainability
- **"Use it up first" star (`★`):** Any ingredient in your kitchen list can be starred. The matching algorithm (`src/lib/matching.ts`) adds a `+22` ranking boost per starred ingredient so meals that rescue wilting spinach or ripe bananas float straight to the top.
- **Zero-buy philosophy:** PantryPlate never links to grocery delivery apps, affiliate links, or "buy missing ingredients" upsells.
- **Smart in-kitchen substitutions:** When a recipe needs 1–2 missing items, the matcher checks whether you *already have* an approved substitute (e.g., milk or mozzarella for cheddar, vinegar for lemon juice) and highlights it directly on the card and recipe page.
- **Leftover storage tip on every recipe:** Every single one of the 50 seeded recipes ends with a practical storage tip to keep leftovers safe and tasty.
- **Daily waste-saving tip:** Calm, non-preachy tip on the homepage.

## 2. Accessibility (WCAG 2.2 AA)
- **Messy-hands mobile ergonomics:** Interactive controls (category chips, ingredient tags, star toggles, dietary filters, Cooking Mode buttons) use `min-h-[44px]` to `min-h-[56px]` tap targets with generous spacing.
- **Step-by-step Cooking Mode:** Full-screen high-contrast modal showing one big step at a time with `ArrowLeft` / `ArrowRight` / `Escape` keyboard shortcuts and a `56px` Next/Previous bar.
- **Semantic HTML & ARIA:** Skip-to-main-content link, landmark regions (`<header>`, `<nav>`, `<main>`, `<footer>`), ARIA combobox for type-ahead ingredient search, `aria-live="polite"` match counts, and `aria-pressed` toggles.
- **Earth-toned Light & Dark themes:** Verified at ≥ 4.5:1 text contrast with `3px` high-visibility focus rings (`:focus-visible`).
- **Plain language (~6th-grade reading level):** Short active cooking sentences (*"Beat the eggs in a bowl"*), zero dense walls of text, `prefers-reduced-motion` support, and 200% zoom resilience.

## 3. Community
- **Warm, non-competitive reactions:** Posts support **"Helpful"** reactions only—no downvotes, karma leaderboards, or negative scoring.
- **Four encouraging post types:** *Tip*, *I rescued this from the bin*, *Recipe remix*, and *Question*.
- **Low-friction access:** Anyone can browse tips and read comments without an account; free registration is required only to post, comment, react, or bookmark.
- **Safety & light moderation:** Server-side Zod validation, honeypot spam fields, rate limiting, user reporting, and a built-in Moderator Queue (`Dismiss` or `Hide`) keep the community kind and safe.
