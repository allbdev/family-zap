/**
 * The compact "is the on-device model ready?" card at the top of the home screen, with a
 * download button where the platform can prepare the model.
 */
import type { ModelAvailability } from 'expo-ai';
import { Platform, StyleSheet, View } from 'react-native';

import type { ModelAvailabilityState } from '@/ai/use-model-availability';
import { Button } from '@/components/button';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type ModelStatusProps = {
  state: ModelAvailabilityState;
  onRefresh: () => void;
  onPrepare: () => void;
};

/** Shows availability in words (never colour alone) plus the right action for the state. */
export function ModelStatus({ state, onRefresh, onPrepare }: ModelStatusProps) {
  const theme = useTheme();
  const isReady = state.phase === 'done' && state.availability.status === 'available';
  // Apple manages its model in Settings; Android and web can be asked to download (or to report
  // progress on a download the system already started).
  const status = state.phase === 'done' ? state.availability.status : null;
  const canPrepare =
    Platform.OS !== 'ios' &&
    (status === 'downloadable' || status === 'not-ready' || status === 'downloading');

  return (
    <ThemedView type="backgroundElement" style={styles.card}>
      <View style={styles.row}>
        <View style={[styles.dot, { backgroundColor: isReady ? theme.tint : theme.textSecondary }]} />
        <ThemedText type="smallBold" style={styles.title} accessibilityLiveRegion="polite">
          {describeState(state)}
        </ThemedText>
      </View>

      {state.phase === 'done' && state.availability.status === 'available' && (
        <ThemedText type="code" themeColor="textSecondary">
          {state.availability.capabilities.provider}
          {state.availability.capabilities.model ? ` · ${state.availability.capabilities.model}` : ''}
          {' · no aparelho'}
        </ThemedText>
      )}

      {state.phase === 'done' && state.availability.status === 'unavailable' && (
        <ThemedText type="small" themeColor="textSecondary">
          {unavailableHint()}
        </ThemedText>
      )}

      {(status === 'downloading' || state.phase === 'preparing') && (
        <ThemedText type="small" themeColor="textSecondary">
          O Gemini Nano é baixado pelo próprio Android (AICore) e pode levar vários minutos. Deixe
          o celular no Wi-Fi e o app aberto.
        </ThemedText>
      )}

      {!isReady && state.phase !== 'checking' && state.phase !== 'preparing' && (
        <View style={styles.actions}>
          {canPrepare && (
            <Button
              label={status === 'downloading' ? 'Acompanhar download' : 'Baixar modelo'}
              variant="primary"
              onPress={onPrepare}
            />
          )}
          <Button label="Verificar de novo" onPress={onRefresh} />
        </View>
      )}
    </ThemedView>
  );
}

function describeState(state: ModelAvailabilityState): string {
  switch (state.phase) {
    case 'checking':
      return 'Verificando o modelo do aparelho…';
    case 'preparing':
      return state.progress === null
        ? 'Preparando o modelo…'
        : `Baixando o modelo… ${Math.round(state.progress * 100)}%`;
    case 'failed':
      return `Não foi possível verificar: ${state.message}`;
    case 'done':
      return describeAvailability(state.availability);
  }
}

function describeAvailability(availability: ModelAvailability): string {
  switch (availability.status) {
    case 'available':
      return 'Modelo pronto. Tudo roda offline.';
    case 'downloadable':
      return 'O modelo pode ser baixado.';
    case 'downloading':
      return availability.progress === null
        ? 'O sistema está baixando o modelo…'
        : `O sistema está baixando o modelo… ${Math.round(availability.progress * 100)}%`;
    case 'not-ready':
      return 'O modelo ainda não está pronto.';
    case 'unavailable':
      return `Modelo indisponível (${availability.reason}).`;
  }
}

function unavailableHint(): string {
  switch (Platform.OS) {
    case 'ios':
      return 'Precisa de iOS 26 ou mais novo e da Apple Intelligence ligada em Ajustes.';
    case 'android':
      return 'Este celular precisa suportar o Gemini Nano (AICore). Nem todo Android suporta.';
    default:
      return 'Abra no Chrome para computador (versão 148 ou mais nova) com a Prompt API.';
  }
}

const styles = StyleSheet.create({
  card: { gap: Spacing.two, padding: Spacing.three, borderRadius: Spacing.three },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  dot: { width: 10, height: 10, borderRadius: 5 },
  title: { flex: 1 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
});
