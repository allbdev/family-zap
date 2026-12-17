/**
 * The approval step of the `saveRecipe` tool (expo-ai `beforeTool`): shows exactly what the model
 * wants to save and waits for the user. Nothing is written until "Salvar" is pressed.
 */
import { Modal, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { RecipeDraft } from '@/ai/recipes';
import { Button } from '@/components/button';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';

export type RecipeApprovalSheetProps = {
  /** The recipe awaiting approval, or `null` when the sheet is closed. */
  draft: RecipeDraft | null;
  onAnswer: (approved: boolean) => void;
};

/** A page sheet with the recipe and two buttons. Closing it counts as "no". */
export function RecipeApprovalSheet({ draft, onAnswer }: RecipeApprovalSheetProps) {
  return (
    <Modal
      visible={draft !== null}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={() => onAnswer(false)}>
      <ThemedView style={styles.fill}>
        <SafeAreaView style={styles.fill} edges={['bottom']}>
          <ScrollView contentContainerStyle={styles.content}>
            <ThemedText type="smallBold" themeColor="textSecondary">
              O modelo quer salvar esta receita no seu caderno:
            </ThemedText>
            {draft && (
              <>
                <ThemedText type="subtitle" accessibilityRole="header">
                  {draft.title}
                </ThemedText>
                <ThemedText type="smallBold">Ingredientes</ThemedText>
                {draft.ingredients.map((item, index) => (
                  <ThemedText key={`ingredient-${index}`}>• {item}</ThemedText>
                ))}
                <ThemedText type="smallBold">Modo de preparo</ThemedText>
                {draft.steps.map((step, index) => (
                  <ThemedText key={`step-${index}`}>
                    {index + 1}. {step}
                  </ThemedText>
                ))}
              </>
            )}
            <ThemedText type="small" themeColor="textSecondary">
              Fica salvo só neste aparelho.
            </ThemedText>
          </ScrollView>
          <View style={styles.actions}>
            <Button label="Recusar" onPress={() => onAnswer(false)} />
            <Button label="Salvar receita" variant="primary" onPress={() => onAnswer(true)} />
          </View>
        </SafeAreaView>
      </ThemedView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: { padding: Spacing.four, gap: Spacing.two },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: Spacing.two,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
  },
});
