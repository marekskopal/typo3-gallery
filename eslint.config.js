import js from '@eslint/js';
import globals from 'globals';

export default [
    {
        ignores: ['vendor/**', 'public/**', 'var/**', 'node_modules/**', 'test-results/**', 'playwright-report/**'],
    },
    js.configs.recommended,
    {
        files: ['Resources/Public/JavaScript/**/*.js'],
        languageOptions: {
            ecmaVersion: 2022,
            sourceType: 'script',
            globals: globals.browser,
        },
        rules: {
            curly: 'error',
            eqeqeq: 'error',
            'no-var': 'error',
            'prefer-const': 'error',
            strict: ['error', 'function'],
        },
    },
    {
        files: ['Tests/JavaScript/**/*.js', '*.config.js'],
        languageOptions: {
            ecmaVersion: 'latest',
            sourceType: 'module',
            globals: { ...globals.browser, ...globals.node },
        },
    },
];
