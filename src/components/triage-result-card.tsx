/**
 * Shows a triage verdict: category, summary, suggested reply (with copy), and how the model got
 * there (provider, output format and time per call), since this app exists to test expo-ai.
 */
import * as Clipboard from 'expo-clipboard';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { CATEGORY_DISPLAY } from '@/ai/categories';
import type { TriageCall, TriageResult } from '@/ai/triage';
import { Button } from '@/components/button';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';

const TASK_LABELS: Record<TriageCall['task'], string> = {
  categorize: 'categorizar',
  summarize: 'resumir',
  reply: 'resposta',
  verdict: 'tudo junto',
};

/** The verdict card. Model output is rendered as plain text only. */
export function TriageResultCard({ result }: { result: TriageResult }) {
  const [copied, setCopied] = useState(false);
  const category = CATEGORY_DISPLAY[result.category];

  async function copyReply() {
    await Clipboard.setStringAsync(result.reply);
    setCopied(true);
  }

  return (
    <ThemedView type="backgroundElement" style={styles.card}>
      <ThemedText type="subtitle" style={styles.category} accessibilityRole="header">
        {category.emoji} {category.label}
      </ThemedText>

      <View style={styles.section}>
        <ThemedText type="smallBold" themeColor="textSecondary">
          Resumo
        </ThemedText>
        <ThemedText>{result.summary || '—'}</ThemedText>
      </View>

      <View style={styles.section}>
        <ThemedText type="smallBold" themeColor="textSecondary">
          Precisa responder?
        </ThemedText>
        {result.needsReply && result.reply ? (
          <>
            <ThemedText>Sim. Sugestão:</ThemedText>
            <ThemedView type="backgroundSelected" style={styles.reply}>
              <ThemedText>{result.reply}</ThemedText>
            </ThemedView>
            <View style={styles.row}>
              <Button
                label={copied ? 'Copiada ✓' : 'Copiar resposta'}
                variant="primary"
                onPress={() => void copyReply()}
              />
            </View>
          </>
        ) : (
          <ThemedText>Não precisa. Pode só ler (ou reagir com um ❤️).</ThemedText>
        )}
      </View>

      <ThemedText type="code" themeColor="textSecondary">
        {result.provider}
        {result.model ? ` · ${result.model}` : ''} · {formatMs(result.totalMs)}
        {'\n'}
        {result.calls
          .map((call) => `${TASK_LABELS[call.task]}: ${call.format}, ${formatMs(call.elapsedMs)}`)
          .join(' · ')}
      </ThemedText>
    </ThemedView>
  );
}

function formatMs(ms: number): string {
  return ms < 1000 ? `${ms} ms` : `${(ms / 1000).toFixed(1)} s`;
}

const styles = StyleSheet.create({
  card: { gap: Spacing.three, padding: Spacing.three, borderRadius: Spacing.three },
  category: { fontSize: 24, lineHeight: 32 },
  section: { gap: Spacing.one },
  reply: { padding: Spacing.three, borderRadius: Spacing.two, marginTop: Spacing.one },
  row: { flexDirection: 'row', marginTop: Spacing.two },
});
