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
  /** The model's suggested reply. Every message gets one; empty only if the model returned none. */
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

/**
 * How to write the reply. Guidelines only, on purpose: no example phrases and no canned answers,
 * because the app exists to see what the model writes (a small model copies any example given).
 */
const REPLY_GUIDE = `Always write a reply to the message, whatever it is, even a one-word "ok".
Write it as the user, a family member, posting in the group. Rules:
- React to what this specific message says: mention a concrete detail from it.
- Match its tone: warm for good news and greetings, helpful for questions and notices, playful for
  jokes.
- If it may be false or a scam, kindly warn the family about the specific risk it carries.
- If it is a chain, say there is no need to forward it, without being rude.
- Never forward, endorse or repeat a false claim as true.
- One or two short sentences, informal Brazilian Portuguese, at most one emoji.`;

/** Summaries must attribute claims to the message instead of stating them as facts. */
const SUMMARY_GUIDE = `Summarize in one sentence. Attribute every claim to the message itself; never
state its claims as facts.`;

const verdictSchema = schema.object({
  category: schema.enum(MESSAGE_CATEGORIES, { description: 'The category id.' }),
  summary: schema.string({ description: 'One short sentence in Brazilian Portuguese.' }),
  reply: schema.string({
    description: 'The reply the user could post, in Brazilian Portuguese. Never empty.',
  }),
});

const replySchema = schema.object({
  reply: schema.string({
    description: 'The reply the user could post, in Brazilian Portuguese. Never empty.',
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
      instructions: `${CONTEXT}\n\n${CATEGORY_GUIDE}\n\n${REPLY_GUIDE}\n\nThe summary: ${SUMMARY_GUIDE}`,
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
    reply: verdict.reply.trim(),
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
      instructions: `${CONTEXT}\n${SUMMARY_GUIDE}`,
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
    reply: reply.result.value.reply.trim(),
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
