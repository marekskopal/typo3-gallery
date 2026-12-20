import { defineConfig } from 'vitest/config';

export default defineConfig({
    test: {
        environment: 'happy-dom',
        include: ['Tests/JavaScript/Unit/**/*.test.js'],
    },
});
