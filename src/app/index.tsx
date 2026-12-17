/**
 * Home screen ("Analisar"): paste a family-group message, pick a mode, and get the category,
 * a one-line summary and a suggested reply from the on-device model. A recipe can then be saved
 * through the `saveRecipe` tool, after the user approves it.
 */
import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { describeModelError, type ModelErrorDescription } from '@/ai/errors';
import type { RecipeDraft } from '@/ai/recipes';
import { SAMPLE_MESSAGES } from '@/ai/sample-messages';
import { extractAndSaveRecipe } from '@/ai/save-recipe-tool';
import { triageMessage, type TriageMode, type TriageResult, type TriageStage } from '@/ai/triage';
import { useModelAvailability } from '@/ai/use-model-availability';
import { Button } from '@/components/button';
import { Chip } from '@/components/chip';
import { ModelStatus } from '@/components/model-status';
import { RecipeApprovalSheet } from '@/components/recipe-approval-sheet';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { TriageResultCard } from '@/components/triage-result-card';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

const STAGE_LABELS: Record<TriageStage, string> = {
  categorizing: 'Descobrindo que tipo de mensagem é…',
  summarizing: 'Resumindo…',
  replying: 'Pensando numa resposta…',
  thinking: 'Analisando tudo de uma vez…',
};

const MODE_OPTIONS: { mode: TriageMode; label: string; hint: string }[] = [
  {
    mode: 'step-by-step',
    label: 'Passo a passo',
    hint: 'Três chamadas: categorizar, resumir e sugerir resposta',
  },
  { mode: 'single-call', label: 'Uma chamada', hint: 'Uma chamada com saída estruturada' },
];

type RecipeFlow =
  | { phase: 'idle' }
  | { phase: 'running' }
  | { phase: 'saved'; title: string; id: string }
  | { phase: 'not-found' };

/** One pending `beforeTool` approval: the draft shown and how to answer it. */
type PendingApproval = { draft: RecipeDraft; resolve: (approved: boolean) => void };

export default function AnalyzeScreen() {
  const theme = useTheme();
  const availability = useModelAvailability();

  const [message, setMessage] = useState('');
  const [mode, setMode] = useState<TriageMode>('step-by-step');
  const [stage, setStage] = useState<TriageStage | null>(null);
  const [summaryPreview, setSummaryPreview] = useState('');
  const [result, setResult] = useState<TriageResult | null>(null);
  const [error, setError] = useState<ModelErrorDescription | null>(null);
  const [recipeFlow, setRecipeFlow] = useState<RecipeFlow>({ phase: 'idle' });
  const [approval, setApproval] = useState<PendingApproval | null>(null);
  const abortController = useRef<AbortController | null>(null);

  const isBusy = stage !== null || recipeFlow.phase === 'running';
  const trimmedMessage = message.trim();

  function startTask(): AbortSignal {
    abortController.current?.abort();
    const controller = new AbortController();
    abortController.current = controller;
    setError(null);
    return controller.signal;
  }

  async function analyze() {
    const signal = startTask();
    setResult(null);
    setSummaryPreview('');
    setRecipeFlow({ phase: 'idle' });
    try {
      const verdict = await triageMessage(trimmedMessage, {
        mode,
        signal,
        onStage: setStage,
        onSummaryPreview: setSummaryPreview,
      });
      setResult(verdict);
    } catch (caught) {
      setError(describeModelError(caught));
    } finally {
      setStage(null);
    }
  }

  async function saveRecipe() {
    const signal = startTask();
    setRecipeFlow({ phase: 'running' });
    try {
      const saved = await extractAndSaveRecipe(trimmedMessage, {
        signal,
        approve: (draft, callSignal) => askForApproval(draft, callSignal),
      });
      setRecipeFlow(
        saved ? { phase: 'saved', title: saved.title, id: saved.id } : { phase: 'not-found' }
      );
    } catch (caught) {
      setRecipeFlow({ phase: 'idle' });
      setError(describeModelError(caught));
    }
  }

  /** Opens the approval sheet and settles when the user answers or the task is cancelled. */
  function askForApproval(draft: RecipeDraft, signal: AbortSignal): Promise<boolean> {
    return new Promise((resolve) => {
      const settle = (approved: boolean) => {
        signal.removeEventListener('abort', onAbort);
        setApproval(null);
        resolve(approved);
      };
      const onAbort = () => settle(false);
      signal.addEventListener('abort', onAbort);
      setApproval({ draft, resolve: settle });
    });
  }

  function cancel() {
    abortController.current?.abort();
  }

  return (
    <>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.content}>
        <ModelStatus
          state={availability.state}
          onRefresh={() => void availability.refresh()}
          onPrepare={() => void availability.prepare()}
        />

        <View style={styles.section}>
          <ThemedText type="smallBold" nativeID="message-label">
            Mensagem do grupo
          </ThemedText>
          <TextInput
            accessibilityLabel="Mensagem do grupo"
            aria-labelledby="message-label"
            value={message}
            onChangeText={setMessage}
            editable={!isBusy}
            multiline
            placeholder="Cole aqui a mensagem da tia…"
            placeholderTextColor={theme.textSecondary}
            style={[
              styles.input,
              {
                color: theme.text,
                backgroundColor: theme.backgroundElement,
                borderColor: theme.border,
              },
            ]}
          />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
            {SAMPLE_MESSAGES.map((sample) => (
              <Chip
                key={sample.label}
                label={sample.label}
                disabled={isBusy}
                accessibilityHint="Preenche a mensagem com um exemplo inventado"
                onPress={() => setMessage(sample.text)}
              />
            ))}
          </ScrollView>
        </View>

        <View style={styles.section} accessibilityRole="radiogroup" accessibilityLabel="Modo">
          <ThemedText type="smallBold">Modo</ThemedText>
          <View style={styles.chips}>
            {MODE_OPTIONS.map((option) => (
              <Chip
                key={option.mode}
                label={option.label}
                selected={mode === option.mode}
                disabled={isBusy}
                accessibilityHint={option.hint}
                onPress={() => setMode(option.mode)}
              />
            ))}
          </View>
          <ThemedText type="small" themeColor="textSecondary">
            {MODE_OPTIONS.find((option) => option.mode === mode)?.hint}
          </ThemedText>
        </View>

        <View style={styles.actions}>
          {isBusy ? (
            <Button label="Cancelar" variant="danger" onPress={cancel} />
          ) : (
            <Button
              label="Analisar"
              variant="primary"
              disabled={trimmedMessage.length === 0}
              onPress={() => void analyze()}
            />
          )}
        </View>

        {stage && (
          <ThemedView type="backgroundElement" style={styles.card}>
            <ThemedText type="smallBold" accessibilityLiveRegion="polite">
              {STAGE_LABELS[stage]}
            </ThemedText>
            {stage === 'summarizing' && summaryPreview.length > 0 && (
              <ThemedText themeColor="textSecondary">{summaryPreview}</ThemedText>
            )}
          </ThemedView>
        )}

        {error && (
          <ThemedView type="backgroundElement" style={styles.card}>
            <ThemedText
              type="smallBold"
              themeColor={error.isCancellation ? 'textSecondary' : 'danger'}
              accessibilityLiveRegion="assertive">
              {error.isCancellation ? '' : '⚠️ '}
              {error.message}
            </ThemedText>
            {error.code && (
              <ThemedText type="code" themeColor="textSecondary">
                {error.code}
              </ThemedText>
            )}
          </ThemedView>
        )}

        {result && <TriageResultCard result={result} />}

        {result?.category === 'receita' && (
          <ThemedView type="backgroundElement" style={styles.card}>
            {recipeFlow.phase === 'saved' ? (
              <>
                <ThemedText type="smallBold" accessibilityLiveRegion="polite">
                  ✅ “{recipeFlow.title}” salva no caderno.
                </ThemedText>
                <View style={styles.actions}>
                  <Button
                    label="Ver receita"
                    onPress={() => router.push({ pathname: '/recipes/[id]', params: { id: recipeFlow.id } })}
                  />
                </View>
              </>
            ) : (
              <>
                <ThemedText>
                  {recipeFlow.phase === 'running'
                    ? 'Lendo a receita…'
                    : recipeFlow.phase === 'not-found'
                      ? 'O modelo não encontrou uma receita completa nessa mensagem.'
                      : 'Quer guardar essa receita? O modelo monta a receita e você aprova antes de salvar.'}
                </ThemedText>
                <View style={styles.actions}>
                  <Button
                    label="Salvar receita"
                    variant="primary"
                    disabled={isBusy}
                    onPress={() => void saveRecipe()}
                  />
                </View>
              </>
            )}
          </ThemedView>
        )}
      </ScrollView>

      <RecipeApprovalSheet
        draft={approval?.draft ?? null}
        onAnswer={(approved) => approval?.resolve(approved)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: Spacing.four,
    gap: Spacing.four,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
  },
  section: { gap: Spacing.two },
  input: {
    minHeight: 140,
    padding: Spacing.three,
    borderRadius: Spacing.three,
    borderWidth: 1,
    fontSize: 16,
    lineHeight: 22,
    textAlignVertical: 'top',
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  card: { gap: Spacing.two, padding: Spacing.three, borderRadius: Spacing.three },
});
