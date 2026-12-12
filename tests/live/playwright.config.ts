import { defineConfig, devices } from '@playwright/test';
export default defineConfig({ testDir: '.', reporter: 'list', use: { ...devices['Pixel 7'], locale: 'it-CH' } });
