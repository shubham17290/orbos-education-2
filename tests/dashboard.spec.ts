import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { courses, navigation } from '../src/data/dashboard';

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-04T12:00:00Z'));
  await page.goto('/dashboard');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('A good day to grow');
});
for (const width of [1440, 1280, 768, 390]) {
  test(`responsive dashboard at ${width}px`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });
    await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 });
    await page.reload();
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'The bigger picture' })).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true);
    expect(await page.locator('.course-card').count()).toBe(4);
    await expect(page.getByRole('img', { name: /Illustrative study hours/ })).toBeVisible();
    await page.screenshot({ path: `docs/screenshots/dashboard-${width}.png`, fullPage: true });
    expect(errors).toEqual([]);
  });
}

test('all quick actions open honest dialogs and restore focus', async ({ page }) => {
  // Phase 03: "Plan Study Session" opens the real planner form (no future-phase notice).
  const plan = page.getByRole('button', { name: 'Plan Study Session', exact: true });
  await plan.click();
  await expect(page.getByRole('dialog', { name: 'Add a study session' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(plan).toBeFocused();
  const assignment = page.getByRole('button', { name: 'Add Assignment', exact: true });
  await assignment.click();
  await expect(page.getByRole('dialog', { name: 'Create assignment', exact: true })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(assignment).toBeFocused();
  for (const [name, title] of [['Add Course', 'Add a course']]) {
    const trigger = page.getByRole('button', { name, exact: true });
    await trigger.click();
    await expect(page.getByRole('dialog', { name: title })).toBeVisible();
    await expect(page.getByText('No information is saved', { exact: false })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(trigger).toBeFocused();
  }
});

test('sidebar navigation, active states, history, and collapse', async ({ page }) => {
  for (const item of navigation) {
    const link = page
      .getByRole('navigation')
      .getByRole('link', { name: item.label, exact: item.label !== 'AI Study Assistant' });
    await link.click();
    await expect(page).toHaveURL(item.path);
    await expect(link).toHaveAttribute('aria-current', 'page');
    // Courses, planner and examinations have implemented workspaces.
    if (item.path === '/courses')
      await expect(page.getByRole('heading', { level: 1, name: 'My Courses' })).toBeVisible();
    else if (item.path === '/examinations')
      await expect(
        page.getByRole('heading', { level: 1, name: 'Examination preparation' }),
      ).toBeVisible();
    else if (item.path === '/planner')
      await expect(page.getByRole('heading', { level: 1, name: 'Academic Planner' })).toBeVisible();
    else if (item.path === '/assignments')
      await expect(
        page.getByRole('heading', { level: 1, name: 'Assignments & Projects' }),
      ).toBeVisible();
    else if (item.path !== '/dashboard')
      await expect(
        page.locator('.module-page:visible').getByText('COMING IN A FUTURE PHASE'),
      ).toBeVisible();
  }
  await page.goBack();
  await expect(page).toHaveURL('/assistant');
  await page.goto('/dashboard');
  await page.getByRole('button', { name: 'Collapse sidebar' }).click();
  await expect(page.locator('.desktop-sidebar')).toHaveClass(/collapsed/);
  await page.getByRole('button', { name: 'Expand sidebar' }).click();
  await expect(page.locator('.desktop-sidebar')).not.toHaveClass(/collapsed/);
});

test('course destinations and unknown routes have clear states', async ({ page }) => {
  for (const link of await page.getByRole('link', { name: /^Continue learning/ }).all()) {
    const href = await link.getAttribute('href');
    expect(href).toBeTruthy();
    // Capture all hrefs below; re-querying is necessary after route navigation.
  }
  const hrefs = await page
    .getByRole('link', { name: /^Continue learning/ })
    .evaluateAll((links) => links.map((link) => link.getAttribute('href')!));
  expect(hrefs).toHaveLength(courses.length);
  // Phase 02 replaced the placeholder with the real course page (same ids and topic counts).
  for (const [index, href] of hrefs.entries()) {
    await page.goto(href);
    const course = courses[index]!;
    await expect(page.getByRole('heading', { level: 1, name: course.name })).toBeVisible();
    await expect(page.getByRole('region', { name: 'Course information' })).toContainText(
      `Completed topics${course.completed}`,
    );
    await expect(
      page.getByText('nothing is saved permanently', { exact: false }).first(),
    ).toBeVisible();
  }
  // Streamed notFound() responses may retain HTTP 200 after headers are sent.
  await page.goto('/courses/unknown');
  await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute('content', /noindex/);
  // Course ids resolve in the browser (session-created courses), so unknown ids get an in-page state.
  await expect(page.getByRole('heading', { name: 'We couldn’t find that course' })).toBeVisible();
  await page.goto('/unknown-page');
  await expect(page.getByRole('heading', { name: 'Let’s get you back on track.' })).toBeVisible();
  const unknownPage = await page.goto('/unknown');
  expect(unknownPage?.status()).toBe(404);
  await page.getByRole('link', { name: 'Back to overview' }).click();
  await expect(page).toHaveURL('/dashboard');
  await page.goto('/');
  await expect(page).toHaveURL('/dashboard');
  await page.goto('/exams');
  await expect(page).toHaveURL('/examinations');
});

test('search, notifications, profile, and theme persistence', async ({ page }) => {
  await page.getByRole('button', { name: /Search anything/ }).click();
  await expect(page.getByRole('dialog', { name: 'A little less searching' })).toBeVisible();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Open notifications' }).click();
  await expect(page.getByText('You’re all caught up')).toBeVisible();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: /Open profile menu/ }).click();
  await page.getByRole('menuitem', { name: 'My profile' }).click();
  await expect(page.getByRole('dialog', { name: 'Your student profile' })).toBeVisible();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Switch to dark theme' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.screenshot({ path: 'docs/screenshots/dashboard-dark.png', fullPage: true });
});

test('mobile drawer supports navigation, focus trapping, and profile theme switch', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const trigger = page.getByRole('button', { name: 'Open navigation' });
  await trigger.click();
  const drawer = page.getByRole('dialog', { name: 'Navigation', exact: true });
  await expect(drawer).toBeVisible();
  await page.keyboard.press('Shift+Tab');
  expect(await drawer.evaluate((element) => element.contains(document.activeElement))).toBe(true);
  await page.screenshot({ path: 'docs/screenshots/mobile-navigation.png', fullPage: false });
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
  await trigger.click();
  await drawer.getByRole('link', { name: 'Study Planner' }).click();
  await expect(page).toHaveURL('/planner');
  await expect(drawer).toHaveCount(0);
  await page.getByRole('button', { name: /Open profile menu/ }).click();
  await page.getByRole('menuitem', { name: 'Dark appearance' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
});

test('secondary dashboard controls expose upcoming-feature states', async ({ page }) => {
  for (const [button, heading] of [
    ['Previous week', 'Your study history, over time'],
    ['Next week', 'Your study history, over time'],
    ['View all', 'Your learning story'],
  ]) {
    await page.getByRole('button', { name: button, exact: true }).click();
    await expect(page.getByRole('dialog', { name: heading })).toBeVisible();
    await page.getByRole('button', { name: 'Got it' }).click();
  }
  // Phase 03: the banner link now leads to the Academic Planner.
  await page.getByRole('link', { name: /Let’s plan your day/ }).click();
  await expect(page).toHaveURL('/planner');
  await page.goBack();
  await page.getByRole('button', { name: 'Options for B.Tech Computer Science' }).click();
  await page.getByRole('menuitem', { name: 'About this sample course' }).click();
  await expect(page.getByRole('dialog', { name: 'B.Tech Computer Science' })).toBeVisible();
});

for (const theme of ['light', 'dark'] as const) {
  test(`automated accessibility in ${theme} theme`, async ({ page }) => {
    if (theme === 'dark') await page.getByRole('button', { name: 'Switch to dark theme' }).click();
    const result = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(
      result.violations.map((item) => ({
        id: item.id,
        nodes: item.nodes.map((node) => node.target),
      })),
    ).toEqual([]);
  });
}

test('mobile accessibility and action dialog accessibility', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const mobile = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(
    mobile.violations.map((item) => ({
      id: item.id,
      nodes: item.nodes.map((node) => node.target),
    })),
  ).toEqual([]);
  await page.getByRole('button', { name: 'Add Course', exact: true }).click();
  const dialog = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(
    dialog.violations.map((item) => ({
      id: item.id,
      nodes: item.nodes.map((node) => node.target),
    })),
  ).toEqual([]);
  await page.screenshot({ path: 'docs/screenshots/quick-action-dialog.png' });
});

test('dashboard never calls application APIs or remote services', async ({ page }) => {
  const operations: string[] = [];
  page.on('request', (request) => {
    if (
      !['GET', 'HEAD'].includes(request.method()) ||
      !request.url().startsWith('http://localhost:4173')
    )
      operations.push(`${request.method()} ${request.url()}`);
  });
  await page.reload();
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.getByRole('button', { name: 'Add Course', exact: true }).click();
  await page.getByRole('button', { name: 'Got it' }).click();
  expect(operations).toEqual([]);
});
