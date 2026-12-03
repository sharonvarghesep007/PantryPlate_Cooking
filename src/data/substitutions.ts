import type { SubstitutionEntry, SubstitutionOption } from '../types';

function opt(
    substituteName: string,
    substituteIngredientIds: string[],
    ratio: string,
    bestUseCase: string,
    dietaryNotes: string[] = [],
    note = ''
): SubstitutionOption {
    return { substituteName, substituteIngredientIds, ratio, bestUseCase, dietaryNotes, note };
}

// substituteIngredientIds must be ids from the ingredient list. An option counts as
// "you have this" only when EVERY id is in the user's kitchen (pantry staples included).
export const SUBSTITUTIONS: SubstitutionEntry[] = [
    {
        id: 'egg', ingredientId: 'egg', ingredientName: 'Eggs', aliases: ['egg'],
        options: [
            opt('Mashed banana', ['banana'], '½ banana per egg', 'Pancakes, muffins, quick breads', ['vegan', 'dairy-free'], 'Adds a light banana flavor.'),
            opt('Plain yogurt', ['plain-yogurt'], '¼ cup per egg', 'Cakes and muffins', ['vegetarian'], 'Not vegan.'),
            opt('Flaxseed + water', [], '1 tbsp ground flaxseed + 3 tbsp water per egg', 'Baking and binding', ['vegan'], 'Needs ground flaxseed. Let it sit 5 minutes.'),
        ],
    },
    {
        id: 'butter', ingredientId: 'butter', ingredientName: 'Butter', aliases: ['margarine'],
        options: [
            opt('Cooking oil', ['cooking-oil'], '¾ cup oil per 1 cup butter', 'Sautéing, muffins, brownies', ['vegan', 'dairy-free'], 'Baked goods can be a little softer.'),
            opt('Plain yogurt', ['plain-yogurt'], 'Replace up to half the butter, 1:1', 'Cakes and muffins', ['vegetarian'], 'Keep the other half as oil or butter.'),
        ],
    },
    {
        id: 'milk', ingredientId: 'milk', ingredientName: 'Milk', aliases: ['whole milk'],
        options: [
            opt('Water + a little oil', ['water', 'cooking-oil'], '1 cup water + 1 tbsp oil per 1 cup milk', 'Baking, soups, pancakes', ['vegan', 'dairy-free'], 'Less creamy.'),
            opt('Thinned yogurt', ['plain-yogurt', 'water'], '¾ cup yogurt + ¼ cup water per 1 cup', 'Baking and sauces', ['vegetarian']),
        ],
    },
    {
        id: 'buttermilk', ingredientId: 'buttermilk', ingredientName: 'Buttermilk', aliases: ['sour milk'],
        options: [
            opt('Milk + lemon juice', ['milk', 'lemon-juice'], '1 cup milk + 1 tbsp lemon juice', 'Pancakes, biscuits, cakes', ['vegetarian'], 'Rest 5 minutes until slightly thick.'),
            opt('Milk + vinegar', ['milk', 'vinegar'], '1 cup milk + 1 tbsp vinegar', 'Pancakes, biscuits, cakes', ['vegetarian'], 'Rest 5 minutes.'),
            opt('Thinned yogurt', ['plain-yogurt', 'water'], '¾ cup yogurt + ¼ cup water', 'Baking and marinades', ['vegetarian']),
        ],
    },
    {
        id: 'sour-cream', ingredientId: 'sour-cream', ingredientName: 'Sour Cream', aliases: ['crema'],
        options: [opt('Plain yogurt', ['plain-yogurt'], '1:1', 'Toppings, dips, baking', ['vegetarian'], 'Thicker yogurt works best.')],
    },
    {
        id: 'cream-cheese', ingredientId: 'cream-cheese', ingredientName: 'Cream Cheese', aliases: ['soft cheese'],
        options: [opt('Strained yogurt', ['plain-yogurt'], '1:1', 'Spreads and dips', ['vegetarian'], 'Strain in a clean cloth for a few hours first.')],
    },
    {
        id: 'baking-powder', ingredientId: 'baking-powder', ingredientName: 'Baking Powder', aliases: ['raising agent'],
        options: [
            opt('Baking soda + lemon juice', ['lemon-juice'], '¼ tsp baking soda + ½ tsp lemon juice per 1 tsp', 'Pancakes and quick breads', ['vegan'], 'Needs baking soda too.'),
            opt('Baking soda + vinegar', ['vinegar'], '¼ tsp baking soda + ½ tsp vinegar per 1 tsp', 'Cakes and muffins', ['vegan'], 'Needs baking soda too.'),
        ],
    },
    {
        id: 'breadcrumbs', ingredientId: 'breadcrumbs', ingredientName: 'Breadcrumbs', aliases: ['panko', 'crumbs'],
        options: [
            opt('Toasted bread, crushed', ['bread'], '1:1', 'Coating, toppings, meatballs', ['vegetarian'], 'Toast, then crush with a rolling pin.'),
            opt('Rolled oats', ['rolled-oats'], '1:1', 'Binding in patties and meatballs', ['vegan']),
        ],
    },
    {
        id: 'sugar', ingredientId: 'sugar', ingredientName: 'Sugar', aliases: ['white sugar'],
        options: [opt('Honey', ['honey'], '¾ cup honey per 1 cup sugar', 'Baking and drinks', ['vegetarian'], 'Reduce other liquid slightly. Not vegan.')],
    },
    {
        id: 'honey', ingredientId: 'honey', ingredientName: 'Honey', aliases: ['maple syrup'],
        options: [opt('Sugar + water', ['sugar', 'water'], '1¼ cups sugar + ¼ cup water per 1 cup', 'Baking and sauces', ['vegan'])],
    },
    {
        id: 'lemon-juice', ingredientId: 'lemon-juice', ingredientName: 'Lemon Juice', aliases: ['lemon'],
        options: [opt('Vinegar', ['vinegar'], 'Use half as much', 'Dressings and marinades', ['vegan'], 'Taste first, then add more.')],
    },
    {
        id: 'vegetable-broth', ingredientId: 'vegetable-broth', ingredientName: 'Broth or Stock', aliases: ['broth', 'stock', 'chicken broth', 'vegetable broth'],
        options: [opt('Water + soy sauce', ['water', 'soy-sauce'], '1 cup water + 1 tsp soy sauce', 'Soups, rice, sauces', ['vegan'], 'Add extra herbs for flavor.')],
    },
    {
        id: 'tomato-paste', ingredientId: 'tomato-paste', ingredientName: 'Tomato Paste', aliases: ['tomato puree'],
        options: [opt('Canned tomatoes, simmered down', ['canned-tomatoes'], '3 tbsp canned tomatoes per 1 tbsp paste', 'Sauces and stews', ['vegan'], 'Cook until thick.')],
    },
    {
        id: 'mayonnaise', ingredientId: 'mayonnaise', ingredientName: 'Mayonnaise', aliases: ['mayo'],
        options: [opt('Plain yogurt', ['plain-yogurt'], '1:1', 'Dressings and cold salads', ['vegetarian'])],
    },
    {
        id: 'cornstarch', ingredientId: 'cornstarch', ingredientName: 'Cornstarch', aliases: ['corn flour', 'thickener'],
        options: [opt('All-purpose flour', ['flour'], '2 tbsp flour per 1 tbsp cornstarch', 'Thickening soups and sauces', ['vegan'], 'Cook 2 minutes to remove the raw taste. Not gluten-free.')],
    },
    {
        id: 'garlic', ingredientId: 'garlic', ingredientName: 'Garlic', aliases: ['garlic cloves'],
        options: [opt('Garlic powder', ['garlic-powder'], '⅛ tsp per clove', 'Almost any cooked dish', ['vegan'])],
    },
    {
        id: 'garlic-powder', ingredientId: 'garlic-powder', ingredientName: 'Garlic Powder', aliases: ['granulated garlic'],
        options: [opt('Fresh garlic', ['garlic'], '1 clove per ⅛ tsp', 'Cooked dishes', ['vegan'])],
    },
];