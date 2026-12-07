import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
const dialog = (page: Page) => page.getByRole('dialog');
const tab = async (page: Page, name: string) => {
  const trigger = page.getByRole('tab', { name, exact: true });
  await expect(async () => {
    await trigger.click();
    await expect(trigger).toHaveAttribute('aria-selected', 'true', { timeout: 1000 });
  }).toPass();
};
async function save(page: Page) {
  await dialog(page)
    .getByRole('button', { name: /^(Create record|Save changes)$/ })
    .click();
  await expect(dialog(page)).toHaveCount(0);
}
async function noOverflow(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
}
async function axe(page: Page) {
  await page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished)));
  const result = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(
    result.violations.map((v) => ({ id: v.id, targets: v.nodes.map((n) => n.target) })),
  ).toEqual([]);
}
test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-04T12:00:00Z'));
});
for (const width of [1440, 1280, 768, 390])
  test(`academic work layouts at ${width}px`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.setViewportSize({ width, height: 1000 });
    await page.goto('/assignments');
    await expect(
      page.getByRole('heading', { level: 1, name: 'Assignments & Projects' }),
    ).toBeVisible();
    await noOverflow(page);
    await page.screenshot({
      path: `docs/screenshots/phase-05/overview-${width}.png`,
      fullPage: true,
    });
    await tab(page, 'My Assignments');
    await expect(page.locator('.aw-work-card')).toHaveCount(2);
    await noOverflow(page);
    await page.screenshot({
      path: `docs/screenshots/phase-05/assignments-${width}.png`,
      fullPage: true,
    });
    await tab(page, 'Tasks');
    await page.getByLabel('Task view', { exact: true }).selectOption('kanban');
    await noOverflow(page);
    await page.screenshot({
      path: `docs/screenshots/phase-05/kanban-${width}.png`,
      fullPage: true,
    });
    await tab(page, 'Deadlines');
    await page.getByLabel('Deadline view').selectOption('calendar');
    await expect(page.getByRole('group', { name: 'Calendar view', exact: true })).toBeVisible();
    await noOverflow(page);
    expect(errors).toEqual([]);
  });

test('assignment validation, create, edit, duplicate, search and confirmed deletion', async ({
  page,
}) => {
  await page.goto('/assignments');
  await page.getByRole('button', { name: 'Create Assignment', exact: true }).click();
  await dialog(page).getByRole('button', { name: 'Create record' }).click();
  await expect(dialog(page).getByText('A title is required.')).toBeVisible();
  await dialog(page)
    .getByLabel('Assignment title', { exact: true })
    .fill('Own research assignment');
  await dialog(page).getByLabel('Assigned date', { exact: false }).fill('2026-12-10');
  await dialog(page).getByLabel('Submission deadline', { exact: false }).fill('2026-12-09');
  await dialog(page).getByRole('button', { name: 'Create record' }).click();
  await expect(dialog(page).getByText('Deadline cannot precede the start date.')).toBeVisible();
  await dialog(page).getByLabel('Submission deadline', { exact: false }).fill('2026-12-15');
  await save(page);
  await tab(page, 'My Assignments');
  const card = page
    .locator('.aw-work-card')
    .filter({ has: page.getByRole('link', { name: 'Own research assignment', exact: true }) });
  await card.getByRole('button', { name: 'Edit assignment', exact: true }).click();
  await dialog(page)
    .getByLabel('Assignment title', { exact: true })
    .fill('Updated research assignment');
  await save(page);
  await page.getByLabel('Search assignments').fill('Updated research');
  await expect(page.locator('.aw-work-card')).toHaveCount(1);
  await page
    .locator('.aw-work-card')
    .getByRole('button', { name: 'Duplicate', exact: true })
    .click();
  await expect(page.locator('.aw-work-card')).toHaveCount(2);
  const copy = page.locator('.aw-work-card').filter({
    has: page.getByRole('link', { name: 'Updated research assignment (copy)', exact: true }),
  });
  await copy.getByRole('button', { name: 'Delete assignment', exact: true }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect(copy).toBeVisible();
  await copy.getByRole('button', { name: 'Delete assignment', exact: true }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete from session' }).click();
  await expect(copy).toHaveCount(0);
  await page.getByRole('link', { name: 'Updated research assignment', exact: true }).click();
  await expect(
    page.getByRole('heading', { level: 1, name: 'Updated research assignment' }),
  ).toBeVisible();
});

test('project lifecycle, detail, completion rule and archive guards', async ({ page }) => {
  await page.goto('/projects');
  await page.getByRole('button', { name: 'Create Project', exact: true }).click();
  await dialog(page).getByLabel('Project name', { exact: true }).fill('Own mini project');
  await dialog(page)
    .getByLabel('Objectives', { exact: false })
    .fill('Deliver an accessible prototype.');
  await dialog(page).getByLabel('Repository URL').fill('javascript:alert(1)');
  await dialog(page).getByRole('button', { name: 'Create record' }).click();
  await expect(dialog(page).getByText('Use an http(s) URL without credentials.')).toBeVisible();
  await dialog(page).getByLabel('Repository URL').fill('https://github.com/example/project');
  await save(page);
  await page.getByRole('link', { name: 'Own mini project', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Own mini project' })).toBeVisible();
  await page.getByRole('button', { name: 'Edit project', exact: true }).click();
  await dialog(page).getByLabel('Status', { exact: true }).selectOption('completed');
  await dialog(page).getByRole('button', { name: 'Save changes' }).click();
  await expect(
    dialog(page).getByText(
      'Complete all project task leaves before marking the project completed.',
    ),
  ).toBeVisible();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Archive', exact: true }).click();
  await expect(
    page.getByText('Archived project · restore it before changing tasks or resources.'),
  ).toBeVisible();
  await tab(page, 'Tasks');
  await expect(page.getByRole('button', { name: 'Create Task', exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Restore', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Create Task', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Delete project', exact: true }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete from session' }).click();
  await expect(page).toHaveURL('/assignments');
});

test('task CRUD, subtasks, status rollup, grouping, reopening and delete cascade', async ({
  page,
}) => {
  await page.goto('/projects/study-companion');
  await tab(page, 'Tasks');
  await page.getByRole('button', { name: 'Create Task', exact: true }).click();
  await dialog(page).getByLabel('Task title', { exact: true }).fill('Personal implementation task');
  await save(page);
  const task = page.getByRole('article', { name: 'Personal implementation task', exact: true });
  await task.getByRole('button', { name: 'Add subtask', exact: true }).click();
  await dialog(page)
    .getByLabel('Task title', { exact: true })
    .fill('Personal verification subtask');
  await save(page);
  const sub = page.getByRole('article', { name: 'Personal verification subtask', exact: true });
  await task.getByRole('button', { name: 'Complete task', exact: true }).click();
  await expect(page.getByText('Complete the subtasks before completing this task.')).toBeVisible();
  await sub.getByLabel('Priority for Personal verification subtask').selectOption('critical');
  await sub.getByRole('button', { name: 'Complete task', exact: true }).click();
  await expect(task.getByLabel('Status for Personal implementation task')).toHaveValue('completed');
  await sub.getByRole('button', { name: 'Reopen task', exact: true }).click();
  await expect(task.getByLabel('Status for Personal implementation task')).toHaveValue(
    'in-progress',
  );
  await page.getByLabel('Group tasks by').selectOption('priority');
  await page.getByLabel('Task view', { exact: true }).selectOption('kanban');
  await expect(page.getByRole('region', { name: 'Critical tasks' })).toBeVisible();
  await expect(
    page.getByRole('article', { name: 'Personal verification subtask', exact: true }),
  ).toBeVisible();
  await task.getByRole('button', { name: 'Edit task', exact: true }).click();
  await dialog(page).getByLabel('Notes', { exact: false }).fill('Keep a reproducible checklist.');
  await save(page);
  await task.getByRole('button', { name: 'Delete task', exact: true }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete from session' }).click();
  await expect(sub).toHaveCount(0);
  await tab(page, 'Overview');
  await expect(
    page.getByRole('progressbar', { name: 'Study companion mini project completion' }),
  ).toHaveAttribute('aria-valuenow', '50');
});

test('submission dates, evaluation, history and resubmission status stay consistent', async ({
  page,
}) => {
  await page.goto('/assignments/os-report');
  await page.getByRole('button', { name: 'Record Submission', exact: true }).click();
  await dialog(page).getByRole('button', { name: 'Create record' }).click();
  await expect(dialog(page).getByText('Record the submission date.')).toBeVisible();
  await dialog(page).getByLabel('Submission date', { exact: false }).fill('2026-12-04');
  await dialog(page).getByLabel('Submission version', { exact: false }).fill('v1');
  await save(page);
  await expect(page.locator('.aw-summary-strip .aw-status')).toHaveText('Submitted');
  await tab(page, 'Submissions');
  await page.getByRole('button', { name: 'Edit submission', exact: true }).click();
  await dialog(page).getByLabel('Submission status', { exact: true }).selectOption('evaluated');
  await dialog(page).getByLabel('Marks obtained', { exact: false }).fill('11');
  await dialog(page).getByLabel('Maximum marks', { exact: false }).fill('10');
  await dialog(page).getByRole('button', { name: 'Save changes' }).click();
  await expect(
    dialog(page).getByText('Marks require a maximum and cannot exceed it.'),
  ).toBeVisible();
  await dialog(page).getByLabel('Marks obtained', { exact: false }).fill('8');
  await dialog(page)
    .getByLabel('Instructor feedback', { exact: false })
    .fill('Clear observations.');
  await save(page);
  await expect(page.locator('.aw-summary-strip .aw-status')).toHaveText('Evaluated');
  await page.getByRole('button', { name: 'Record Submission', exact: true }).last().click();
  await dialog(page)
    .getByLabel('Submission status', { exact: true })
    .selectOption('resubmission-required');
  await dialog(page).getByLabel('Submission date', { exact: false }).fill('2026-12-05');
  await dialog(page).getByLabel('Submission version', { exact: false }).fill('v2');
  await save(page);
  await expect(page.locator('.aw-record')).toHaveCount(2);
  await expect(page.locator('.aw-summary-strip .aw-status')).toHaveText('In Progress');
});

test('resources validate URLs and support create edit type filters and safe external links', async ({
  page,
}) => {
  await page.goto('/assignments/os-report');
  await tab(page, 'Resources');
  await page.getByRole('button', { name: 'Add Resource', exact: true }).click();
  await dialog(page).getByLabel('Resource title', { exact: true }).fill('Personal report notes');
  await dialog(page).getByLabel('Resource URL', { exact: false }).fill('javascript:alert(1)');
  await dialog(page).getByRole('button', { name: 'Create record' }).click();
  await expect(dialog(page).getByText('Use an http(s) URL without credentials.')).toBeVisible();
  await dialog(page).getByLabel('Resource URL', { exact: false }).fill('https://example.org/notes');
  await save(page);
  const link = page.getByRole('link', { name: 'Open resource ↗' });
  await expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  await page.getByRole('button', { name: 'Edit resource', exact: true }).click();
  await dialog(page).getByLabel('Resource type', { exact: true }).selectOption('notes');
  await save(page);
  await page.getByLabel('Resource type filter').selectOption('pdf');
  await expect(page.getByRole('heading', { name: 'No resources in this view' })).toBeVisible();
  await page.getByLabel('Resource type filter').selectOption('notes');
  await expect(link).toBeVisible();
  await page.getByRole('button', { name: 'Delete resource', exact: true }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete from session' }).click();
  await expect(link).toHaveCount(0);
});

test('original assignment deadline edits update the planner calendar and open the original entity', async ({
  page,
}) => {
  await page.goto('/assignments/os-report');
  await page.getByRole('button', { name: 'Edit assignment', exact: true }).click();
  await dialog(page).getByLabel('Submission deadline', { exact: false }).fill('2026-12-05');
  await save(page);
  await page
    .getByRole('navigation', { name: 'Main navigation' })
    .getByRole('link', { name: 'Study Planner', exact: true })
    .click();
  await page
    .getByRole('navigation', { name: 'Planner sections' })
    .getByRole('link', { name: 'Calendar', exact: true })
    .click();
  await expect(page.getByRole('heading', { level: 1, name: 'Academic Calendar' })).toBeVisible();
  const deadline = page
    .getByRole('button', { name: /^Operating Systems lab report, Assignment Deadline/ })
    .filter({ visible: true });
  await expect(deadline.first()).toBeVisible();
  await deadline.first().click();
  await expect(page).toHaveURL('/assignments/os-report');
  await expect(page.locator('.aw-summary-strip')).toContainText('Dec 5, 2026');
  await page.goto('/assignments');
  await tab(page, 'Deadlines');
  await page.getByLabel('Deadline view', { exact: true }).selectOption('calendar');
  for (const view of ['Month', 'Week', 'Day']) {
    await page
      .getByRole('group', { name: 'Calendar view', exact: true })
      .getByRole('button', { name: view, exact: true })
      .click();
    await expect(
      page.getByRole('button', { name: /^(Session|Event|Add study session)/i }),
    ).toHaveCount(0);
  }
});

test('tasks link real planner sessions without copying or fabricating sessions', async ({
  page,
}) => {
  await page.goto('/projects/study-companion');
  await tab(page, 'Tasks');
  const task = page.getByRole('article', { name: 'Build the prototype', exact: true });
  await task.getByRole('button', { name: 'Plan study session', exact: true }).click();
  await expect(dialog(page).getByLabel('Session title', { exact: false })).toBeVisible();
  await dialog(page).getByLabel('Session title', { exact: false }).fill('Work task study session');
  await dialog(page)
    .getByRole('button', { name: /^(Create|Add) (session|study session)$/i })
    .click();
  await expect(dialog(page)).toHaveCount(0);
  await task.getByRole('button', { name: 'Edit task', exact: true }).click();
  const select = dialog(page).getByLabel('Linked study sessions', { exact: false });
  const value = await select
    .locator('option')
    .filter({ hasText: 'Work task study session' })
    .getAttribute('value');
  expect(value).toBeTruthy();
  await select.selectOption(value!);
  await save(page);
  await expect(task.getByRole('link', { name: /Work task study session/ })).toBeVisible();
});

test('live course and examination links survive navigation and dashboard reflects academic work', async ({
  page,
}) => {
  await page.goto('/assignments/os-report');
  await expect(
    page.getByRole('link', { name: /GATE CS 2027 \/ Process Scheduling/ }),
  ).toBeVisible();
  await page.getByRole('link', { name: 'B.Tech Computer Science →', exact: true }).click();
  await expect(
    page.getByRole('heading', { level: 1, name: 'B.Tech Computer Science' }),
  ).toBeVisible();
  await page
    .getByRole('navigation', { name: 'Main navigation' })
    .getByRole('link', { name: 'Assignments', exact: true })
    .click();
  await tab(page, 'Tasks');
  const task = page.getByRole('article', { name: 'Write observations', exact: true });
  await task.getByRole('button', { name: 'Complete task', exact: true }).click();
  await page
    .getByRole('navigation', { name: 'Main navigation' })
    .getByRole('link', { name: 'Overview', exact: true })
    .click();
  await expect(
    page.getByRole('region', { name: 'Assignment and project workspace summary' }),
  ).toContainText('1 pending assignments');
  await expect(page.getByRole('link', { name: /Write observations This session/ })).toBeVisible();
});

test('zero matches, overdue views, no writes and unknown session IDs have honest states', async ({
  page,
}) => {
  await page.goto('/assignments');
  await tab(page, 'My Assignments');
  await page.getByLabel('Search assignments').fill('no-match');
  await expect(page.getByRole('heading', { name: 'No assignments in this view' })).toBeVisible();
  await page.getByLabel('Search assignments').fill('');
  await page.getByLabel('Assignment status filter').selectOption('overdue');
  await expect(page.locator('.aw-work-card')).toHaveCount(1);
  await tab(page, 'Deadlines');
  await page.getByLabel('Deadline filter', { exact: true }).selectOption('overdue');
  await expect(page.locator('.aw-deadline')).toHaveCount(1);
  const writes: string[] = [];
  page.on('request', (r) => {
    if (!['GET', 'HEAD'].includes(r.method())) writes.push(r.url());
  });
  await page.getByRole('button', { name: 'Create Assignment', exact: true }).click();
  await dialog(page)
    .getByLabel('Assignment title', { exact: true })
    .fill('Ephemeral academic work');
  await save(page);
  expect(writes).toEqual([]);
  await page.goto('/assignments/unknown-work');
  await expect(page.getByRole('heading', { name: 'We couldn’t find that work' })).toBeVisible();
  await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute('content', /noindex/);
});

test('all sections, create form and project detail pass automated accessibility', async ({
  page,
}) => {
  test.setTimeout(150_000);
  await page.goto('/assignments');
  await axe(page);
  const trigger = page.getByRole('button', { name: 'Create Assignment', exact: true });
  await trigger.click();
  await axe(page);
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
  for (const name of [
    'My Assignments',
    'Projects',
    'Tasks',
    'Deadlines',
    'Submissions',
    'Completed Work',
  ]) {
    await tab(page, name);
    await axe(page);
  }
  await page.goto('/projects/study-companion');
  await axe(page);
  await tab(page, 'Tasks');
  await page.getByLabel('Task view', { exact: true }).selectOption('kanban');
  await axe(page);
});

test('mobile forms and dark workspace fit without overflow', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/assignments');
  await page.getByRole('button', { name: 'Create Assignment', exact: true }).click();
  await noOverflow(page);
  expect(await dialog(page).evaluate((e) => e.scrollWidth <= e.clientWidth)).toBe(true);
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: /Open profile menu/ }).click();
  await page.getByRole('menuitem', { name: 'Dark appearance', exact: true }).click();
  await axe(page);
  await page.screenshot({ path: 'docs/screenshots/phase-05/dark-mobile.png', fullPage: true });
});

test.describe('academic work local dates', () => {
  test.use({ timezoneId: 'Asia/Kolkata' });
  test('due-today and overdue update across local midnight without overwriting finished work', async ({
    page,
  }) => {
    await page.clock.setFixedTime(new Date('2026-12-11T18:29:00Z'));
    await page.goto('/assignments');
    await tab(page, 'Deadlines');
    const metric = (name: string) =>
      page.locator('.aw-metrics article').filter({ has: page.getByText(name, { exact: true }) });
    await expect(metric('Due Tomorrow').locator('strong')).toHaveText('1');
    await page.clock.setFixedTime(new Date('2026-12-11T18:31:00Z'));
    await page.evaluate(() => window.dispatchEvent(new Event('focus')));
    await expect(metric('Due Today').locator('strong')).toHaveText('1');
    await expect(metric('Completed Items').locator('strong')).toHaveText('2');
  });
});
