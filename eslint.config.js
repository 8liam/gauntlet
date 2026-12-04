import js from '@eslint/js';
import globals from 'globals';
import tseslint from 'typescript-eslint';

/** Course order, as in C1_LEVEL_IDS. A test asserts this list matches the course config. */
const LEVEL_IDS = [
  'gauge', 'trace', 'gate', 'seal', 'compare', 'ticket',
  'lookup', 'packet', 'invoices', 'readings', 'handover', 'helpdesk',
];

const SHARED_LIB_BANNED = [
  { group: ['**/lib/run-log', '**/lib/run-log/**'], message: 'Levels talk to the shell through LevelReporter only.' },
  { group: ['**/lib/run-store', '**/lib/run-store/**'], message: 'Levels talk to the shell through LevelReporter only.' },
  { group: ['**/lib/scoring', '**/lib/scoring/**'], message: 'Levels never score.' },
];

/** Each level may not import any other level, nor the run log, run store or scoring. */
const levelBoundaryConfigs = LEVEL_IDS.map(id => ({
  files: [`src/levels/${id}/**/*.{ts,tsx}`],
  rules: {
    'no-restricted-imports': [
      'error',
      {
        patterns: [
          ...SHARED_LIB_BANNED,
          ...LEVEL_IDS.filter(other => other !== id).map(other => ({
            group: [`**/levels/${other}`, `**/levels/${other}/**`, `../${other}`, `../${other}/**`],
            message: 'Levels must not import other levels.',
          })),
        ],
      },
    ],
  },
}));

export default tseslint.config(
  { ignores: ['docs/**', 'dist/**', 'node_modules/**', 'src/generated/**', 'spike2/**', 'public/**', 'eslint.config.js'] },
  js.configs.recommended,
  ...tseslint.configs.strictTypeChecked,
  {
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
      globals: { ...globals.browser, ...globals.node },
    },
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-non-null-assertion': 'error',
      '@typescript-eslint/ban-ts-comment': ['error', { 'ts-ignore': true, 'ts-expect-error': 'allow-with-description' }],
      '@typescript-eslint/consistent-type-imports': 'error',
      '@typescript-eslint/restrict-template-expressions': ['error', { allowNumber: true }],
    },
  },
  ...levelBoundaryConfigs,
);
