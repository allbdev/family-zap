/**
 * Home screen. For now it only reports whether the on-device model is ready, which is the first
 * thing to confirm on a new device or build. The message triage flow comes next (docs/roadmap.md).
 */
import type { ModelAvailability } from 'expo-ai';
import { Platform, Pressable, ScrollView, StyleSheet } from 'react-native';

import { useModelAvailability, type ModelAvailabilityState } from '@/ai/use-model-availability';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { MaxContentWidth, Spacing } from '@/constants/theme';

export default function HomeScreen() {
  const { state, refresh } = useModelAvailability();

  return (
    <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={styles.content}>
      <ThemedText type="subtitle">Modelo no aparelho</ThemedText>
      <ThemedText themeColor="textSecondary">
        Tudo roda neste {Platform.OS === 'web' ? 'navegador' : 'aparelho'}. Nenhuma mensagem sai
        daqui.
      </ThemedText>

      <ThemedView type="backgroundElement" style={styles.card}>
        <ThemedText type="smallBold">Status</ThemedText>
        <ThemedText accessibilityLiveRegion="polite">{describeState(state)}</ThemedText>
        {state.phase === 'done' && state.availability.status === 'available' && (
          <ThemedText type="code">
            {state.availability.capabilities.provider}
            {state.availability.capabilities.model
              ? ` · ${state.availability.capabilities.model}`
              : ''}
          </ThemedText>
        )}
      </ThemedView>

      <Pressable
        accessibilityRole="button"
        onPress={() => void refresh()}
        disabled={state.phase === 'checking'}
        style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]}>
        <ThemedText type="smallBold">Verificar de novo</ThemedText>
      </Pressable>
    </ScrollView>
  );
}

/** Turns the availability check into one sentence of Portuguese for the status card. */
function describeState(state: ModelAvailabilityState): string {
  switch (state.phase) {
    case 'checking':
      return 'Verificando…';
    case 'failed':
      return `Não foi possível verificar: ${state.message}`;
    case 'done':
      return describeAvailability(state.availability);
  }
}

function describeAvailability(availability: ModelAvailability): string {
  switch (availability.status) {
    case 'available':
      return 'Pronto para usar.';
    case 'downloadable':
      return 'O modelo pode ser baixado.';
    case 'downloading':
      return availability.progress === null
        ? 'Baixando o modelo…'
        : `Baixando o modelo… ${Math.round(availability.progress * 100)}%`;
    case 'not-ready':
      return 'O modelo ainda não está pronto.';
    case 'unavailable':
      return `Indisponível neste aparelho (${availability.reason}).`;
  }
}

const styles = StyleSheet.create({
  content: {
    padding: Spacing.four,
    gap: Spacing.three,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
  },
  card: {
    gap: Spacing.two,
    padding: Spacing.three,
    borderRadius: Spacing.three,
  },
  button: {
    alignSelf: 'flex-start',
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.three,
    borderRadius: Spacing.three,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#888',
  },
  buttonPressed: {
    opacity: 0.6,
  },
});
