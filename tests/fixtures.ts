import { test as base } from '@playwright/test';

export * from '@playwright/test';

/**
 * Shared Playwright `test` with optional date simulation.
 *
 * Sample data (planner sessions, examination timelines, …) is generated
 * relative to the browser's "today", so assertions can silently depend on the
 * day the suite runs. Setting `E2E_FAKE_NOW` (any `Date`-parsable value, e.g.
 * `2026-12-31T10:00:00`) starts every page's clock at that moment. The clock
 * keeps ticking, so timers still work. The scheduled "E2E date robustness"
 * workflow runs the suite under several such dates.
 *
 * Without `E2E_FAKE_NOW` this fixture changes nothing.
 */
export const test = base.extend({
  // The callback is Playwright's `use`; renamed so React's hook lint rules don't misfire.
  page: async ({ page }, runTest) => {
    const fakeNow = process.env.E2E_FAKE_NOW;
    if (fakeNow) {
      const time = new Date(fakeNow);
      if (Number.isNaN(time.getTime())) {
        throw new Error(`E2E_FAKE_NOW is not a valid date: "${fakeNow}"`);
      }
      await page.clock.install({ time });
    }
    await runTest(page);
  },
});
