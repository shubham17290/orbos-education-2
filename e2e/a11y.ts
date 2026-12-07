import AxeBuilder from '@axe-core/playwright';
import { expect, type Page } from '@playwright/test';

/** WCAG levels the project commits to (WCAG 2.2 AA, which includes 2.0/2.1 A + AA). */
export const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'];

/**
 * Resolve once every running, *finite* CSS animation / transition has finished.
 *
 * axe computes colour contrast from the rendered styles. Scanning while a
 * dialog fades in (`appear`, 0.15s) or while the theme transitions samples
 * semi-transparent / interpolated colours and reports false `color-contrast`
 * violations, intermittently. This is what made CI flaky (examinations dialog).
 *
 * - Infinite animations (loading spinners) are ignored; they never finish.
 * - A cancelled animation rejects `finished`; that is treated as settled.
 * - Loops because finishing one animation can start another (e.g. a transition
 *   triggered by an animation end). Waits happen in the page, independent of
 *   Playwright's fake clock.
 */
export async function settleAnimations(page: Page): Promise<void> {
  for (let round = 0; round < 10; round += 1) {
    const pending = await page.evaluate(async () => {
      const running = document
        .getAnimations()
        .filter(
          (animation) =>
            animation.playState === 'running' &&
            animation.effect?.getComputedTiming().endTime !== Infinity,
        );
      await Promise.all(running.map((animation) => animation.finished.catch(() => undefined)));
      return running.length;
    });
    if (pending === 0) return;
  }
}

interface A11yOptions {
  /** Limit the scan to this selector (default: whole page). */
  include?: string;
  /** Shown in the failure message, e.g. the tab or theme being scanned. */
  label?: string;
}

/**
 * Settle animations, run axe with the project's WCAG tags, and fail with a
 * compact list of `{ id, targets }` (readable in the GitHub annotation).
 */
export async function expectNoA11yViolations(page: Page, options: A11yOptions = {}) {
  await settleAnimations(page);
  let builder = new AxeBuilder({ page }).withTags(WCAG_TAGS);
  if (options.include) builder = builder.include(options.include);
  const { violations } = await builder.analyze();
  expect(
    violations.map((violation) => ({
      id: violation.id,
      targets: violation.nodes.map((node) => node.target),
    })),
    options.label,
  ).toEqual([]);
}
