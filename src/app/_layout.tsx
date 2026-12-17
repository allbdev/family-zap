/**
 * Root navigator: one stack, themed for light and dark mode. The home screen links to the
 * recipe book from its header.
 */
import { DarkTheme, DefaultTheme, Link, Stack, ThemeProvider } from 'expo-router';
import { Pressable, useColorScheme } from 'react-native';

import { ThemedText } from '@/components/themed-text';

export default function RootLayout() {
  const colorScheme = useColorScheme();
  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <Stack>
        <Stack.Screen
          name="index"
          options={{
            title: 'Zap da Família',
            headerRight: () => (
              <Link href="/recipes" asChild>
                <Pressable accessibilityRole="link" accessibilityLabel="Receitas salvas" hitSlop={12}>
                  <ThemedText type="smallBold">🍰 Receitas</ThemedText>
                </Pressable>
              </Link>
            ),
          }}
        />
        <Stack.Screen name="recipes/index" options={{ title: 'Receitas' }} />
        <Stack.Screen name="recipes/[id]" options={{ title: 'Receita' }} />
        <Stack.Screen name="self-test" options={{ title: 'Autoteste' }} />
      </Stack>
    </ThemeProvider>
  );
}
