/**
 * Self-test: runs every invented sample message through both triage modes, then the recipe tool
 * with approval answered automatically, and records what happened. Used to check a device or
 * simulator without tapping through the UI (open `familyzap://self-test`). The report is also
 * written to `<documents>/self-test-report.json` so it can be read from the app's data folder.
 */
import { Directory, File, Paths } from 'expo-file-system';

import { describeModelError } from '@/ai/errors';
import { deleteRecipe } from '@/ai/recipes';
import { SAMPLE_MESSAGES } from '@/ai/sample-messages';
import { extractAndSaveRecipe } from '@/ai/save-recipe-tool';
import { triageMessage, type TriageMode } from '@/ai/triage';

/**
 * Extra invented messages, only for the self-test: short and off-category inputs that show
 * whether replies really follow the message instead of repeating one pattern.
 */
const EXTRA_TEST_MESSAGES: { label: string; text: string }[] = [
  { label: 'ok', text: 'ok' },
  { label: 'pergunta', text: 'Alguém sabe se a farmácia da praça abre no domingo?' },
  { label: 'piada', text: 'kkkkkkk o tio Zé dormiu no sofá de novo e o gato deitou em cima dele' },
];

export type SelfTestEntry = {
  sample: string;
  task: TriageMode | 'save-recipe';
  ok: boolean;
  /** Short human summary of the outcome. */
  detail: string;
  elapsedMs: number;
  raw?: unknown;
};

/**
 * Runs the whole self-test. Calls `onEntry` after each step so the screen can show progress.
 * Never throws: each failure becomes an entry with `ok: false`.
 */
export async function runSelfTest(
  signal: AbortSignal,
  onEntry: (entry: SelfTestEntry) => void
): Promise<SelfTestEntry[]> {
  const entries: SelfTestEntry[] = [];
  const record = (entry: SelfTestEntry) => {
    entries.push(entry);
    onEntry(entry);
    // Logged too because a release build's data folder can't be read over adb; logcat can.
    console.log(`[self-test] ${JSON.stringify({ ...entry, raw: undefined })}`);
    writeReport(entries);
  };

  for (const sample of [...SAMPLE_MESSAGES, ...EXTRA_TEST_MESSAGES]) {
    for (const mode of ['step-by-step', 'single-call'] as const) {
      if (signal.aborted) return entries;
      const startedAt = Date.now();
      try {
        const result = await triageMessage(sample.text, {
          mode,
          signal,
          onStage: () => {},
          onSummaryPreview: () => {},
        });
        record({
          sample: sample.label,
          task: mode,
          ok: true,
          detail: `${result.category} · resposta: ${result.reply || '(vazia)'} · ${result.summary}`,
          elapsedMs: Date.now() - startedAt,
          raw: result,
        });
      } catch (error) {
        record({
          sample: sample.label,
          task: mode,
          ok: false,
          detail: describeFailure(error),
          elapsedMs: Date.now() - startedAt,
        });
      }
    }
  }

  const recipeSample = SAMPLE_MESSAGES.find((sample) => sample.label.includes('Receita'));
  if (recipeSample && !signal.aborted) {
    const startedAt = Date.now();
    try {
      let approvedDraft: unknown = null;
      let recipePath = 'nenhum';
      const saved = await extractAndSaveRecipe(recipeSample.text, {
        signal,
        approve: async (draft) => {
          approvedDraft = draft;
          return true;
        },
        onPath: (path) => {
          recipePath = path;
        },
      });
      // The self-test must not leave a recipe behind in the user's book.
      if (saved) deleteRecipe(saved.id);
      record({
        sample: recipeSample.label,
        task: 'save-recipe',
        ok: saved !== null,
        detail: saved
          ? `salva e apagada (via ${recipePath}): ${saved.title} (${saved.ingredients.length} ingredientes, ${saved.steps.length} passos)`
          : 'nenhuma receita encontrada',
        elapsedMs: Date.now() - startedAt,
        raw: approvedDraft,
      });
    } catch (error) {
      record({
        sample: recipeSample.label,
        task: 'save-recipe',
        ok: false,
        detail: describeFailure(error),
        elapsedMs: Date.now() - startedAt,
      });
    }
  }

  return entries;
}

function describeFailure(error: unknown): string {
  const code = describeModelError(error).code ?? 'ERROR';
  return `${code}: ${error instanceof Error ? error.message : String(error)}`;
}

function writeReport(entries: SelfTestEntry[]): void {
  try {
    new Directory(Paths.document).create({ idempotent: true, intermediates: true });
    const file = new File(Paths.document, 'self-test-report.json');
    if (!file.exists) file.create();
    file.write(JSON.stringify({ finishedSteps: entries.length, entries }, null, 2));
  } catch {
    // The report file is a convenience; the screen still shows every entry.
  }
}
