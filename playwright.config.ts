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
  testDir: './tests',
  testMatch: '**/*.spec.ts',
  fullyParallel: false,
  workers: 1,
  reporter: 'list',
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
    command: 'npm run preview -- --port 4173 --strictPort',
    url: 'http://localhost:4173',
    reuseExistingServer: !process.env.CI,
  },
});
