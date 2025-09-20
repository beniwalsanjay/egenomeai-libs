module.exports = {
  root: true,
  env: {
    node: true,
    es2022: true,
  },
  extends: [
    'eslint:recommended',
    'plugin:@typescript-eslint/recommended',
    // 'plugin:import/recommended', // Disabled due to resolver issues
    // 'plugin:import/typescript', // Disabled due to resolver issues
    'plugin:jsdoc/recommended',
    'prettier',
  ],
  parser: '@typescript-eslint/parser',
  parserOptions: {
    ecmaVersion: 2022,
    sourceType: 'module',
    project: false, // Disable for performance in monorepo
    experimentalDecorators: true,
    emitDecoratorMetadata: true,
  },
  plugins: [
    '@typescript-eslint',
    'import',
    'unused-imports',
    'jsdoc',
  ],
  settings: {
    'import/resolver': {
      node: {
        extensions: ['.js', '.jsx', '.ts', '.tsx'],
      },
      typescript: false, // Disable for performance
    },
  },
  rules: {
    // TypeScript specific rules for enterprise code
    '@typescript-eslint/no-unused-vars': ['error', {
      'vars': 'all',
      'varsIgnorePattern': '^_',
      'args': 'after-used',
      'argsIgnorePattern': '^_',
    }],
    '@typescript-eslint/no-explicit-any': 'warn', // Allow any for enterprise flexibility
    '@typescript-eslint/explicit-function-return-type': 'warn', // Warning for development velocity
    '@typescript-eslint/explicit-module-boundary-types': 'warn', // Warning for development velocity
    // Disabled because they require parserOptions.project
    // '@typescript-eslint/no-floating-promises': 'warn',
    // '@typescript-eslint/await-thenable': 'error',
    // '@typescript-eslint/no-misused-promises': 'error',
    '@typescript-eslint/prefer-as-const': 'error',
    // Disabled because they require parserOptions.project
    // '@typescript-eslint/prefer-nullish-coalescing': 'warn',
    // '@typescript-eslint/prefer-optional-chain': 'warn',
    '@typescript-eslint/consistent-type-imports': 'error',
    '@typescript-eslint/consistent-type-definitions': ['error', 'interface'],
    '@typescript-eslint/ban-ts-comment': ['error', {
      'ts-expect-error': 'allow-with-description',
      'ts-ignore': false,
      'ts-nocheck': false,
      'ts-check': false,
    }],
    
    // Import rules disabled due to resolver configuration complexity in monorepo
    // Focus on core TypeScript and code quality rules instead
    
    // Unused imports cleanup
    'unused-imports/no-unused-imports': 'error',
    'unused-imports/no-unused-vars': [
      'warn',
      { 'vars': 'all', 'varsIgnorePattern': '^_', 'args': 'after-used', 'argsIgnorePattern': '^_' }
    ],
    
    // JSDoc rules for enterprise documentation
    'jsdoc/require-description': 'off', // Optional for high velocity development
    'jsdoc/require-param-description': 'off', // Types are self-documenting
    'jsdoc/require-returns-description': 'off', // Types are self-documenting
    'jsdoc/require-param-type': 'off', // TypeScript provides types
    'jsdoc/require-returns-type': 'off', // TypeScript provides types
    'jsdoc/require-param': 'off', // TypeScript provides parameter info
    'jsdoc/require-returns': 'off', // TypeScript provides return info
    'jsdoc/check-alignment': 'error',
    'jsdoc/check-syntax': 'error',
    'jsdoc/check-tag-names': 'warn',
    'jsdoc/tag-lines': 'off', // Too restrictive for development
    
    // General code quality rules
    'no-console': 'warn',
    'prefer-const': 'error',
    'no-var': 'error',
    'object-shorthand': 'error',
    'prefer-template': 'error',
    'no-duplicate-imports': 'error',
    'no-useless-rename': 'error',
    'prefer-destructuring': ['error', { 'object': true, 'array': false }],
    'no-throw-literal': 'error',
    'prefer-promise-reject-errors': 'error',
    
    // Enterprise patterns for Result types and error handling
    'no-restricted-syntax': [
      'warn', // Warning instead of error for development velocity
      {
        'selector': 'ThrowStatement',
        'message': 'Consider Result pattern over throwing exceptions in enterprise code'
      }
    ],
  },
  overrides: [
    {
      // Test files - more relaxed rules
      files: ['*.test.ts', '*.spec.ts', '**/tests/**/*.ts', '**/test/**/*.ts'],
      env: {
        jest: true,
      },
      rules: {
        '@typescript-eslint/no-explicit-any': 'off',
        '@typescript-eslint/explicit-function-return-type': 'off',
        '@typescript-eslint/explicit-module-boundary-types': 'off',
        'no-console': 'off',
        'no-restricted-syntax': 'off', // Allow throwing in tests
        'jsdoc/require-description': 'off',
      },
    },
    {
      // Configuration files
      files: ['*.config.{js,ts}', '*.setup.{js,ts}', 'vitest.*.ts'],
      rules: {
        '@typescript-eslint/no-var-requires': 'off',
        '@typescript-eslint/explicit-function-return-type': 'off',
        'import/no-default-export': 'off',
        'no-console': 'off',
      },
    },
    {
      // Package entry points
      files: ['**/src/index.ts'],
      rules: {
        // Allow re-exports without explicit return types
        '@typescript-eslint/explicit-module-boundary-types': 'off',
      },
    },
    {
      // DI container and inversify files
      files: ['**/di/**/*.ts', '**/container.ts'],
      rules: {
        '@typescript-eslint/no-explicit-any': 'off', // DI often needs any types
        'jsdoc/require-description': 'off',
      },
    },
  ],
  ignorePatterns: [
    'dist/',
    'node_modules/',
    '*.d.ts',
    'coverage/',
    '.nyc_output/',
    'build/',
    'lib/',
  ],
};
