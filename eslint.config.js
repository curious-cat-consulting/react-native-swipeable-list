const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');
const globals = require('globals');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*'],
  },
  {
    files: ['jest.setup.js', '**/*.test.{js,ts,tsx}'],
    languageOptions: {
      globals: globals.jest,
    },
  },
  {
    rules: {
      'react/display-name': 'off',
      // Reanimated shared values are mutable by design (`sv.value = ...`), which
      // React Compiler's immutability rule cannot model. Disable it project-wide.
      'react-hooks/immutability': 'off',
    },
  },
]);
