export type IngredientCategory =
  | 'vegetables'
  | 'proteins'
  | 'grains'
  | 'dairy'
  | 'pantry';

export type IngredientCommonness = 'staple' | 'everyday' | 'occasional';

export type DietaryTag =
  | 'vegan'
  | 'vegetarian'
  | 'gluten-free'
  | 'dairy-free'
  | 'nut-free'
  | 'halal'
  | 'kosher';

export type Difficulty = 'Easy' | 'Medium';

export type PostType = 'tip' | 'rescue' | 'remix' | 'question';

export type LanguageCode = 'en' | 'es';

export type MealSlot = 'breakfast' | 'lunch' | 'dinner';

export interface Ingredient {
  id: string;
  name: string;
  category: IngredientCategory;
  commonness: IngredientCommonness;
  isPantryStaple: boolean;
  aliases: string[];
}

export interface RecipeIngredient {
  ingredientId: string;
  ingredientName: string;
  quantity: number;
  unit: string;
  prepNote?: string;
  isOptional: boolean;
  substitutionIngredientIds: string[];
  substitutionNote?: string;
}

export interface RecipeStep {
  stepNumber: number;
  text: string;
  tip?: string;
  ingredientIds?: string[];
}

export interface Recipe {
  id: string;
  slug: string;
  title: string;
  summary: string;
  prepMinutes: number;
  cookMinutes: number;
  difficulty: Difficulty;
  defaultServings: number;
  illustrationTheme: string;
  imageAlt: string;
  dietaryTags: DietaryTag[];
  ingredients: RecipeIngredient[];
  steps: RecipeStep[];
  storageTip: string;
  authorId?: string | null;
  authorName?: string | null;
  status?: 'approved' | 'pending' | 'rejected';
  isCommunity?: boolean;
  photoData?: string | null;
  moderationNote?: string | null;
  workedWellPercent?: number | null;
  reviewCount?: number;
}

export interface KitchenItem {
  ingredientId: string;
  useUpFirst: boolean;
}

export interface SubstitutionMatch {
  missingIngredientId: string;
  missingIngredientName: string;
  availableSubstituteId: string;
  availableSubstituteName: string;
  note: string;
}

export interface RecipeMatchResult {
  recipe: Recipe;
  matchPercent: number;
  rankScore: number;
  matchedRequiredIds: string[];
  matchedNonStapleCount: number;
  totalUserNonStapleCount: number;
  useUpFirstMatchedIds: string[];
  missingRequired: RecipeIngredient[];
  substitutions: SubstitutionMatch[];
  usesCountOfUserTotal: {
    used: number;
    total: number;
  };
}

export interface UnlockSuggestion {
  ingredient: Ingredient;
  unlockedCount: number;
}

export interface SubstitutionOption {
  substituteName: string;
  substituteIngredientIds: string[];
  ratio: string;
  bestUseCase: string;
  dietaryNotes: string[];
  note: string;
}

export interface SubstitutionEntry {
  id: string;
  ingredientId: string;
  ingredientName: string;
  aliases: string[];
  options: SubstitutionOption[];
}

export interface RecipeReview {
  id: string;
  recipeId: string;
  userId: string;
  authorName: string;
  workedWell: boolean;
  note: string;
  swappedNote: string;
  helpfulCount: number;
  viewerHasHelpful: boolean;
  createdAt: string;
}

export interface MealPlanEntry {
  dayIndex: number; // 0 = Mon .. 6 = Sun
  slot: MealSlot;
  recipeId: string;
  servings: number;
}

export interface PlannerShoppingItem {
  key: string;
  ingredientId: string;
  ingredientName: string;
  category: IngredientCategory;
  quantity: number;
  unit: string;
  recipeTitles: string[];
}

export interface GapListSuggestion {
  ingredient: Ingredient;
  newlyUnlockedRecipes: Recipe[];
  totalUnlockedCount: number;
}

export interface AppNotification {
  id: string;
  message: string;
  link: string | null;
  isRead: boolean;
  createdAt: string;
}

export interface UserProfile {
  id: string;
  email: string;
  displayName: string;
  role: 'member' | 'moderator';
  savedDietaryTags: DietaryTag[];
  preferredLanguage?: LanguageCode;
}

export interface CommunityPost {
  id: string;
  authorId: string;
  authorName: string;
  postType: PostType;
  title: string;
  body: string;
  rescuedIngredient: string | null;
  helpfulCount: number;
  commentCount: number;
  viewerHasHelpful: boolean;
  viewerHasSaved: boolean;
  status: 'visible' | 'hidden';
  createdAt: string;
}

export interface CommunityComment {
  id: string;
  postId: string;
  authorId: string;
  authorName: string;
  body: string;
  status: 'visible' | 'hidden';
  createdAt: string;
}

export interface PostReportItem {
  id: string;
  postId: string;
  postTitle: string;
  postBody: string;
  postAuthorName: string;
  reason: string;
  status: 'open' | 'resolved' | 'dismissed';
  createdAt: string;
}
