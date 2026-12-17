/**
 * One saved recipe, with a delete button. The id comes from the route.
 */
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { deleteRecipe, getRecipe } from '@/ai/recipes';
import { Button } from '@/components/button';
import { ThemedText } from '@/components/themed-text';
import { MaxContentWidth, Spacing } from '@/constants/theme';

export default function RecipeScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [recipe] = useState(() => getRecipe(id));
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  if (!recipe) {
    return (
      <View style={styles.content}>
        <Stack.Screen options={{ title: 'Receita' }} />
        <ThemedText>Essa receita não existe mais.</ThemedText>
      </View>
    );
  }

  function remove() {
    deleteRecipe(id);
    router.back();
  }

  return (
    <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title: recipe.title }} />

      <ThemedText type="smallBold">Ingredientes</ThemedText>
      {recipe.ingredients.map((item, index) => (
        <ThemedText key={`ingredient-${index}`}>• {item}</ThemedText>
      ))}

      <ThemedText type="smallBold" style={styles.heading}>
        Modo de preparo
      </ThemedText>
      {recipe.steps.map((step, index) => (
        <ThemedText key={`step-${index}`}>
          {index + 1}. {step}
        </ThemedText>
      ))}

      <ThemedText type="small" themeColor="textSecondary" style={styles.heading}>
        Salva em {new Date(recipe.savedAt).toLocaleString('pt-BR')}, só neste aparelho.
      </ThemedText>

      <View style={styles.actions}>
        {confirmingDelete ? (
          <>
            <Button label="Manter" onPress={() => setConfirmingDelete(false)} />
            <Button label="Apagar de vez" variant="danger" onPress={remove} />
          </>
        ) : (
          <Button label="Apagar receita" variant="danger" onPress={() => setConfirmingDelete(true)} />
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: Spacing.four,
    gap: Spacing.two,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
  },
  heading: { marginTop: Spacing.three },
  actions: { flexDirection: 'row', gap: Spacing.two, marginTop: Spacing.four },
});
