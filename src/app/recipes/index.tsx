/**
 * Recipe book: every recipe saved through the `saveRecipe` tool, read from local files.
 * Re-read whenever the screen gains focus, so a recipe saved a moment ago shows up.
 */
import { Link, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet } from 'react-native';

import { listRecipes, type Recipe } from '@/ai/recipes';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { MaxContentWidth, Spacing } from '@/constants/theme';

export default function RecipesScreen() {
  const [recipes, setRecipes] = useState<Recipe[]>([]);

  useFocusEffect(
    useCallback(() => {
      setRecipes(readRecipesSafely());
    }, [])
  );

  return (
    <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={styles.content}>
      {recipes.length === 0 ? (
        <ThemedView type="backgroundElement" style={styles.card}>
          <ThemedText type="smallBold">Nenhuma receita ainda.</ThemedText>
          <ThemedText themeColor="textSecondary">
            Quando chegar uma receita no grupo, analise a mensagem e toque em “Salvar receita”.
          </ThemedText>
        </ThemedView>
      ) : (
        recipes.map((recipe) => (
          <Link key={recipe.id} href={{ pathname: '/recipes/[id]', params: { id: recipe.id } }} asChild>
            <Pressable accessibilityRole="link">
              {({ pressed }) => (
                <ThemedView type="backgroundElement" style={[styles.card, pressed && styles.pressed]}>
                  <ThemedText type="smallBold">🍰 {recipe.title}</ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    {recipe.ingredients.length} ingredientes · salva em{' '}
                    {new Date(recipe.savedAt).toLocaleDateString('pt-BR')}
                  </ThemedText>
                </ThemedView>
              )}
            </Pressable>
          </Link>
        ))
      )}
    </ScrollView>
  );
}

/** The browser build has no app documents folder; show an empty book instead of crashing. */
function readRecipesSafely(): Recipe[] {
  try {
    return listRecipes();
  } catch {
    return [];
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
  card: { gap: Spacing.one, padding: Spacing.three, borderRadius: Spacing.three },
  pressed: { opacity: 0.7 },
});
