/** @type {import('jest').Config} */
export default {
  preset: 'jest-expo',
  // react-native-reanimated 4's mock pulls in react-native-worklets, whose
  // `.native` modules throw "native part not initialized" under jest. This
  // shipped resolver drops the `native` extension so the JS-only build loads —
  // needed as soon as a test renders a component using reanimated values (e.g.
  // SwipeActionCircle's animated styles).
  resolver: 'react-native-worklets/jest/resolver.js',
  setupFilesAfterEnv: ['<rootDir>/jest.setup.js'],
  testMatch: ['**/*.test.{ts,tsx}'],
  transformIgnorePatterns: [
    'node_modules/(?!((jest-)?react-native|@react-native(-community)?)|expo(nent)?|@expo(nent)?/.*|@shopify/flash-list|react-native-reanimated|react-native-gesture-handler|react-native-worklets)',
  ],
};
