/**
 * The "save recipe" flow: the model reads the message, extracts a recipe and calls the
 * `saveRecipe` tool. The tool only runs after the user approves the exact recipe in
 * `beforeTool` (AGENTS.md, rule 1: a tool that writes goes through approval first).
 */
import { generateAsync, schema, type ToolDefinition } from 'expo-ai';

import { parseRecipeDraft, saveRecipe, type Recipe, type RecipeDraft } from '@/ai/recipes';

const recipeInput = schema.object({
  title: schema.string({ description: 'The dish name, in Brazilian Portuguese.' }),
  ingredients: schema.array(schema.string({ description: 'One ingredient with its amount.' }), {
    minItems: 1,
    maxItems: 40,
  }),
  steps: schema.array(schema.string({ description: 'One preparation step.' }), {
    minItems: 1,
    maxItems: 40,
  }),
});

export type SaveRecipeOptions = {
  signal: AbortSignal;
  /**
   * Shows the recipe the model wants to save and resolves to the user's answer. Must resolve to
   * `false` (and close its UI) when `signal` aborts, which also happens on Android when the app
   * leaves the foreground.
   */
  approve: (draft: RecipeDraft, signal: AbortSignal) => Promise<boolean>;
};

/**
 * Extracts the recipe from `message` and saves it after approval.
 *
 * @returns the saved recipe, or `null` if the model found no recipe and never called the tool.
 * Rejects with `ERR_TOOL_DENIED` when the user says no, and with other `LanguageModelError`
 * codes on model failures.
 */
export async function extractAndSaveRecipe(
  message: string,
  options: SaveRecipeOptions
): Promise<Recipe | null> {
  let saved: Recipe | null = null;

  const saveRecipeTool: ToolDefinition<typeof recipeInput> = {
    name: 'saveRecipe',
    description: 'Save a recipe to the user’s recipe book on this phone.',
    inputSchema: recipeInput,
    execute: (input, { signal }) => {
      if (signal.aborted) throw new Error('Cancelled before saving.');
      saved = saveRecipe(input);
      return { saved: true, title: saved.title };
    },
  };

  await generateAsync(message, {
    instructions: `The message comes from a Brazilian family WhatsApp group. If it contains a
cooking recipe, call saveRecipe exactly once with its title, ingredients and steps, in Brazilian
Portuguese, copied faithfully from the message. Do not invent ingredients. If it has no recipe,
don't call any tool and answer "sem receita".`,
    tools: [saveRecipeTool],
    // One save per request: a second call with a new id would save a duplicate.
    maximumToolCalls: 1,
    beforeTool: async (call) => {
      const draft = parseRecipeDraft(call.arguments);
      return draft !== null && (await options.approve(draft, call.signal));
    },
    signal: options.signal,
    timeoutMs: 180_000,
  });

  return saved;
}
