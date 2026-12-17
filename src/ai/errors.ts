/**
 * Turns expo-ai failures into one Portuguese sentence for the user. Switches on the stable
 * `LanguageModelError.code`, never on the message text (AGENTS.md, rule 3).
 */
import { LanguageModelError, type LanguageModelErrorCode } from 'expo-ai';

export type ModelErrorDescription = {
  /** What the user reads. */
  message: string;
  /** The expo-ai code, shown small under the message: this app is a test bed. */
  code: LanguageModelErrorCode | null;
  /** Cancellation is the user's own action, so screens show it quietly, not as an error. */
  isCancellation: boolean;
};

const MESSAGES: Partial<Record<LanguageModelErrorCode, string>> = {
  ERR_ABORTED: 'Análise cancelada.',
  ERR_TIMEOUT: 'O modelo demorou demais. Tente uma mensagem mais curta.',
  ERR_APP_BACKGROUND:
    'O Android pausou a análise porque o app saiu da tela. Toque em Analisar de novo.',
  ERR_MODEL_NOT_READY: 'O modelo ainda não está pronto neste aparelho.',
  ERR_MODEL_UNAVAILABLE: 'Não há modelo de IA disponível neste aparelho.',
  ERR_TOOL_DENIED: 'Você recusou. Nada foi salvo.',
  ERR_TOOL_FAILED: 'Não foi possível salvar a receita neste aparelho.',
  ERR_MODEL_REFUSAL: 'O modelo se recusou a responder essa mensagem.',
  ERR_CONTEXT_WINDOW_EXCEEDED: 'A mensagem é longa demais para o modelo do aparelho.',
  ERR_VALIDATION_RETRIES_EXHAUSTED: 'O modelo respondeu num formato inválido. Tente de novo.',
  ERR_RESPONSE_INVALID: 'O modelo respondeu num formato inválido. Tente de novo.',
  ERR_COMPLETION_INVALID: 'O modelo respondeu num formato inválido. Tente de novo.',
  ERR_UNSUPPORTED_FEATURE: 'Este aparelho não suporta esse recurso.',
  ERR_UNSUPPORTED_LANGUAGE: 'O modelo do aparelho não suporta esse idioma.',
  ERR_RATE_LIMITED: 'O modelo está ocupado. Espere um pouco e tente de novo.',
  ERR_SESSION_BUSY: 'O modelo está ocupado. Espere um pouco e tente de novo.',
  ERR_TOOL_CALL_LIMIT: 'O modelo tentou salvar mais de uma vez. Nada além da primeira foi salvo.',
};

/** Describes any thrown value from an expo-ai call. Unknown errors keep their own message. */
export function describeModelError(error: unknown): ModelErrorDescription {
  if (error instanceof LanguageModelError) {
    return {
      message: MESSAGES[error.code] ?? `Algo deu errado com o modelo (${error.code}).`,
      code: error.code,
      isCancellation: error.code === 'ERR_ABORTED',
    };
  }
  return {
    message: error instanceof Error ? error.message : String(error),
    code: null,
    isCancellation: false,
  };
}
