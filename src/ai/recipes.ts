/**
 * Saved recipes: one JSON file per recipe in the app's own documents folder
 * (`<documents>/recipes/<id>.json`). Local only, never synced (AGENTS.md, rule 1).
 * Reads are lenient: a file that doesn't parse is skipped, not thrown.
 */
import { Directory, File, Paths } from 'expo-file-system';

/** The part of a recipe the model extracts. */
export type RecipeDraft = {
  title: string;
  ingredients: string[];
  steps: string[];
};

export type Recipe = RecipeDraft & {
  id: string;
  /** ISO 8601. */
  savedAt: string;
};

function recipesDirectory(): Directory {
  return new Directory(Paths.document, 'recipes');
}

function recipeFile(id: string): File {
  return new File(recipesDirectory(), `${id}.json`);
}

/** Writes a new recipe file and returns what was saved. Throws if the file system refuses. */
export function saveRecipe(draft: RecipeDraft): Recipe {
  const directory = recipesDirectory();
  directory.create({ idempotent: true, intermediates: true });

  const recipe: Recipe = {
    id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
    savedAt: new Date().toISOString(),
    title: draft.title.trim(),
    ingredients: draft.ingredients.map((item) => item.trim()).filter(Boolean),
    steps: draft.steps.map((item) => item.trim()).filter(Boolean),
  };
  const file = recipeFile(recipe.id);
  file.create();
  file.write(JSON.stringify(recipe, null, 2));
  return recipe;
}

/** All saved recipes, newest first. Empty when none were saved or storage is unavailable. */
export function listRecipes(): Recipe[] {
  const directory = recipesDirectory();
  if (!directory.exists) return [];
  return directory
    .list()
    .filter((entry): entry is File => entry instanceof File && entry.name.endsWith('.json'))
    .map(readRecipeFile)
    .filter((recipe): recipe is Recipe => recipe !== null)
    .sort((a, b) => b.savedAt.localeCompare(a.savedAt));
}

/** One recipe by id, or `null` if it doesn't exist or can't be read. */
export function getRecipe(id: string): Recipe | null {
  const file = recipeFile(id);
  return file.exists ? readRecipeFile(file) : null;
}

export function deleteRecipe(id: string): void {
  const file = recipeFile(id);
  if (file.exists) file.delete();
}

function readRecipeFile(file: File): Recipe | null {
  try {
    const value: unknown = JSON.parse(file.textSync());
    const draft = parseRecipeDraft(value);
    if (!draft || typeof value !== 'object' || value === null) return null;
    const { id, savedAt } = value as Record<string, unknown>;
    if (typeof id !== 'string' || typeof savedAt !== 'string') return null;
    return { ...draft, id, savedAt };
  } catch {
    return null;
  }
}

/**
 * Checks that an unknown value (a parsed file, or a tool call's arguments) has a recipe's shape.
 * Returns a clean copy, or `null`.
 */
export function parseRecipeDraft(value: unknown): RecipeDraft | null {
  if (typeof value !== 'object' || value === null) return null;
  const { title, ingredients, steps } = value as Record<string, unknown>;
  if (typeof title !== 'string' || !isStringArray(ingredients) || !isStringArray(steps)) {
    return null;
  }
  return { title, ingredients: [...ingredients], steps: [...steps] };
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string');
}
