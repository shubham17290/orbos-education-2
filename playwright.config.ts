import { defineConfig } from '@playwright/test';
import chromium from '@sparticuz/chromium';
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { brotliDecompressSync } from 'node:zlib';
import { execFileSync } from 'node:child_process';

// npm-distributed Chromium avoids browser CDN downloads in restricted CI.
// Set PLAYWRIGHT_USE_BUNDLED_BROWSER=1 to use a normal Playwright installation.
const bundled = process.env.PLAYWRIGHT_USE_BUNDLED_BROWSER === '1';
let libraryPath = process.env.LD_LIBRARY_PATH ?? '';
if (
  !bundled &&
  process.platform === 'linux' &&
  !existsSync('/usr/lib/x86_64-linux-gnu/libnspr4.so')
) {
  const libs = mkdtempSync(join(tmpdir(), 'orb-browser-'));
  const archive = join(libs, 'libs.tar');
  writeFileSync(
    archive,
    brotliDecompressSync(readFileSync('node_modules/@sparticuz/chromium/bin/al2023.tar.br')),
  );
  execFileSync('tar', ['-xf', archive, '-C', libs]);
  libraryPath = `${join(libs, 'lib')}:${libraryPath}`;
}
export default defineConfig({
  testDir: './e2e',
  testMatch: '**/*.spec.ts',
  fullyParallel: false,
  workers: 1,
  // In CI: one retry so a flaky test is reported as "flaky" instead of failing
  // the run outright; `github` turns failures and flakes into annotations on the
  // PR / run (readable without downloading artifacts); `html` is uploaded.
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['list'], ['html', { open: 'never' }]] : 'list',
  timeout: 30_000,
  use: {
    baseURL: 'http://localhost:4173',
    viewport: { width: 1440, height: 1000 },
    colorScheme: 'light',
    launchOptions: bundled
      ? {}
      : {
          executablePath: await chromium.executablePath(),
          args: chromium.args.filter(
            (arg) =>
              arg !== '--single-process' &&
              !arg.includes('disable-web-security') &&
              !arg.includes('allow-running-insecure-content'),
          ),
          env: { ...process.env, LD_LIBRARY_PATH: libraryPath },
        },
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'npm run start -- --port 4173',
    url: 'http://localhost:4173',
    reuseExistingServer: !process.env.CI,
  },
});
