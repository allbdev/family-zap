/**
 * Diagnostic screen at `familyzap://self-test`: runs `runSelfTest` on open and lists each step.
 * Not linked from the UI; meant for checking a new device or simulator from the command line.
 */
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet } from 'react-native';

import { runSelfTest, type SelfTestEntry } from '@/ai/self-test';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { MaxContentWidth, Spacing } from '@/constants/theme';

export default function SelfTestScreen() {
  const [entries, setEntries] = useState<SelfTestEntry[]>([]);
  const [isDone, setIsDone] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    void runSelfTest(controller.signal, (entry) =>
      setEntries((current) => [...current, entry])
    ).then(() => setIsDone(true));
    return () => controller.abort();
  }, []);

  const passed = entries.filter((entry) => entry.ok).length;

  return (
    <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={styles.content}>
      <ThemedText type="smallBold" accessibilityLiveRegion="polite">
        {isDone ? `Pronto: ${passed}/${entries.length} ok` : `Rodando… ${entries.length} passos`}
      </ThemedText>
      {entries.map((entry, index) => (
        <ThemedView key={`entry-${index}`} type="backgroundElement" style={styles.card}>
          <ThemedText type="smallBold" themeColor={entry.ok ? 'text' : 'danger'}>
            {entry.ok ? '✓' : '✗'} {entry.sample} · {entry.task} ·{' '}
            {(entry.elapsedMs / 1000).toFixed(1)} s
          </ThemedText>
          <ThemedText type="small">{entry.detail}</ThemedText>
        </ThemedView>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: Spacing.three,
    gap: Spacing.two,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
  },
  card: { gap: Spacing.one, padding: Spacing.two, borderRadius: Spacing.two },
});
