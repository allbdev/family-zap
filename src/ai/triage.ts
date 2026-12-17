/**
 * Message triage: what kind of message it is, a one-line summary, and whether (and how) to reply.
 * Two modes on purpose, so the app can compare expo-ai's task helpers with one structured call:
 *
 * - `step-by-step`: categorizeAsync → summarizeAsync (streamed) → a small structured reply call.
 * - `single-call`: one generateAsync with a schema that returns everything.
 *
 * Pure orchestration: no React, no storage. Nothing here leaves the device.
 */
import { categorizeAsync, generateAsync, schema, summarizeAsync, type GenerationResult } from 'expo-ai';

import { CATEGORY_GUIDE, MESSAGE_CATEGORIES, type MessageCategory } from '@/ai/categories';

export type TriageMode = 'step-by-step' | 'single-call';

/** Which part of the work is running, for the progress line. */
export type TriageStage = 'categorizing' | 'summarizing' | 'replying' | 'thinking';

/** One model call, measured. Shown under the result so modes can be compared. */
export type TriageCall = {
  task: 'categorize' | 'summarize' | 'reply' | 'verdict';
  format: GenerationResult<unknown>['format'];
  elapsedMs: number;
};

export type TriageResult = {
  category: MessageCategory;
  summary: string;
  needsReply: boolean;
  /** Empty when `needsReply` is false. */
  reply: string;
  provider: string;
  model: string | null;
  mode: TriageMode;
  calls: TriageCall[];
  totalMs: number;
};

export type TriageOptions = {
  mode: TriageMode;
  signal: AbortSignal;
  onStage: (stage: TriageStage) => void;
  /** Full text so far of the streamed summary (step-by-step only). Replace, don't append. */
  onSummaryPreview: (text: string) => void;
};

/** Per-call deadline. On-device models are slow on long messages; past this, give up. */
const CALL_TIMEOUT_MS = 90_000;

const CONTEXT = `You help someone read messages from their Brazilian family WhatsApp group.
Messages are in Brazilian Portuguese. Always write in Brazilian Portuguese.`;

const REPLY_GUIDE = `A reply is needed when someone asks a question, shares personal news, or would
feel ignored without one (a grandchild photo, an important notice). Chains, generic good mornings
and suspicious forwards don't need one. A reply is short, warm and natural, like "Amém 🙏",
"Que lindo! ❤️" or "Pode deixar, estarei lá". Never forward or endorse a chain or a fake.`;

const verdictSchema = schema.object({
  category: schema.enum(MESSAGE_CATEGORIES, { description: 'The category id.' }),
  summary: schema.string({ description: 'One short sentence in Brazilian Portuguese.' }),
  needsReply: schema.boolean({ description: 'Whether the user should reply.' }),
  reply: schema.string({
    description: 'A short suggested reply in Brazilian Portuguese, or an empty string.',
  }),
});

const replySchema = schema.object({
  needsReply: schema.boolean({ description: 'Whether the user should reply.' }),
  reply: schema.string({
    description: 'A short suggested reply in Brazilian Portuguese, or an empty string.',
  }),
});

/**
 * Runs triage in the chosen mode. Rejects with expo-ai's `LanguageModelError` on any failure,
 * including `ERR_ABORTED` when `signal` fires: callers describe it with `describeModelError`.
 */
export async function triageMessage(message: string, options: TriageOptions): Promise<TriageResult> {
  const startedAt = Date.now();
  const partial =
    options.mode === 'single-call'
      ? await runSingleCall(message, options)
      : await runStepByStep(message, options);
  return { ...partial, mode: options.mode, totalMs: Date.now() - startedAt };
}

type PartialResult = Omit<TriageResult, 'mode' | 'totalMs'>;

async function runSingleCall(message: string, options: TriageOptions): Promise<PartialResult> {
  options.onStage('thinking');
  const timed = await measure(() =>
    generateAsync(message, {
      instructions: `${CONTEXT}\n\n${CATEGORY_GUIDE}\n\n${REPLY_GUIDE}`,
      schema: verdictSchema,
      maximumRetries: 2,
      signal: options.signal,
      timeoutMs: CALL_TIMEOUT_MS,
    })
  );
  const verdict = timed.result.value;
  return {
    category: verdict.category,
    summary: verdict.summary.trim(),
    needsReply: verdict.needsReply,
    reply: verdict.needsReply ? verdict.reply.trim() : '',
    provider: timed.result.provider,
    model: timed.result.model,
    calls: [{ task: 'verdict', format: timed.result.format, elapsedMs: timed.elapsedMs }],
  };
}

async function runStepByStep(message: string, options: TriageOptions): Promise<PartialResult> {
  const { signal } = options;

  options.onStage('categorizing');
  const category = await measure(() =>
    categorizeAsync(message, {
      categories: MESSAGE_CATEGORIES,
      instructions: `${CONTEXT}\n\n${CATEGORY_GUIDE}`,
      signal,
      timeoutMs: CALL_TIMEOUT_MS,
    })
  );

  options.onStage('summarizing');
  const summary = await measure(() =>
    summarizeAsync(message, {
      length: 'short',
      instructions: `${CONTEXT}\nSummarize in one sentence.`,
      onUpdate: ({ text }) => options.onSummaryPreview(text),
      signal,
      timeoutMs: CALL_TIMEOUT_MS,
    })
  );

  options.onStage('replying');
  const reply = await measure(() =>
    generateAsync(
      `Message type: ${category.result.value}.\n\nMessage:\n${message}`,
      {
        instructions: `${CONTEXT}\n\n${REPLY_GUIDE}`,
        schema: replySchema,
        maximumRetries: 2,
        signal,
        timeoutMs: CALL_TIMEOUT_MS,
      }
    )
  );

  return {
    category: category.result.value,
    summary: summary.result.value.trim(),
    needsReply: reply.result.value.needsReply,
    reply: reply.result.value.needsReply ? reply.result.value.reply.trim() : '',
    provider: reply.result.provider,
    model: reply.result.model,
    calls: [
      { task: 'categorize', format: category.result.format, elapsedMs: category.elapsedMs },
      { task: 'summarize', format: summary.result.format, elapsedMs: summary.elapsedMs },
      { task: 'reply', format: reply.result.format, elapsedMs: reply.elapsedMs },
    ],
  };
}

async function measure<T>(run: () => Promise<T>): Promise<{ result: T; elapsedMs: number }> {
  const startedAt = Date.now();
  const result = await run();
  return { result, elapsedMs: Date.now() - startedAt };
}
