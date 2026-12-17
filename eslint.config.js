// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*', '.private/*', 'ios/*', 'android/*'],
  },
  {
    files: ['**/*.ts', '**/*.tsx'],
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
    },
  },
  {
    rules: {
      // Rule 1 in AGENTS.md: the app never talks to a server. Inference goes through expo-ai.
      'no-restricted-globals': [
        'error',
        { name: 'fetch', message: 'Family Zap is 100% local: no network calls (AGENTS.md, rule 1).' },
        { name: 'XMLHttpRequest', message: 'Family Zap is 100% local: no network calls (AGENTS.md, rule 1).' },
        { name: 'WebSocket', message: 'Family Zap is 100% local: no network calls (AGENTS.md, rule 1).' },
      ],
    },
  },
]);
