/**
 * The kinds of family-group message the app recognizes. The ids go to the model (as categorize
 * labels and as a schema enum); the labels and emoji are what the user sees.
 */

/** Category ids, in the order they are offered to the model. `outro` is the catch-all. */
export const MESSAGE_CATEGORIES = [
  'bom-dia',
  'corrente',
  'sera-fake',
  'receita',
  'aviso-importante',
  'foto-do-neto',
  'outro',
] as const;

export type MessageCategory = (typeof MESSAGE_CATEGORIES)[number];

/** How each category is shown in the UI. */
export const CATEGORY_DISPLAY: Record<MessageCategory, { emoji: string; label: string }> = {
  'bom-dia': { emoji: '🌻', label: 'Bom dia com imagem' },
  corrente: { emoji: '🔗', label: 'Corrente' },
  'sera-fake': { emoji: '🤔', label: 'Será que é fake?' },
  receita: { emoji: '🍰', label: 'Receita' },
  'aviso-importante': { emoji: '📣', label: 'Aviso importante' },
  'foto-do-neto': { emoji: '👶', label: 'Foto do neto' },
  outro: { emoji: '💬', label: 'Outro' },
};

/**
 * What each id means, for the model. Small on-device models pick much better when every label is
 * explained, so this goes into the instructions of every call that chooses a category.
 */
export const CATEGORY_GUIDE = `Categories (use the id exactly):
- bom-dia: a greeting such as "bom dia", "boa noite" or a blessing, usually with flowers or an image.
- corrente: a chain message asking to forward it ("repasse", "envie para 10 pessoas").
- sera-fake: a news item, health claim, alert or offer that may be false or a scam.
- receita: a cooking recipe with ingredients or steps.
- aviso-importante: practical family news: a date, a meeting, someone ill, a bill, a change of plan.
- foto-do-neto: a photo or news about a child or grandchild, often asking for compliments.
- outro: anything else.`;
