import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const base = '/examinations/gate-cs-2027';
test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-04T12:00:00Z'));
});
async function openDetail(page: Page, tab = 'Overview') {
  await page.goto(base);
  await expect(page.getByRole('heading', { level: 1, name: 'GATE CS 2027' })).toBeVisible();
  if (tab !== 'Overview') await page.getByRole('tab', { name: tab, exact: true }).click();
}
const dialog = (page: Page) => page.getByRole('dialog');
async function save(page: Page) {
  await dialog(page)
    .getByRole('button', { name: /^(Create record|Save changes)$/ })
    .click();
  await expect(dialog(page)).toHaveCount(0);
}
async function addTopic(page: Page, title: string) {
  await page.getByRole('button', { name: 'Add topic', exact: true }).first().click();
  await dialog(page).getByLabel('Topic title', { exact: true }).fill(title);
  await save(page);
}
async function assertNoOverflow(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
}
async function cleanAxe(page: Page, scope?: string) {
  let builder = new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']);
  if (scope) builder = builder.include(scope);
  const result = await builder.analyze();
  expect(
    result.violations.map((v) => ({ id: v.id, targets: v.nodes.map((n) => n.target) })),
  ).toEqual([]);
}

for (const width of [1440, 1280, 768, 390])
  test(`examination layouts at ${width}px`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });
    await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 });
    await page.goto('/examinations');
    await expect(
      page.getByRole('heading', { name: 'Examination preparation', exact: true }),
    ).toBeVisible();
    await expect(page.locator('.em-exam-card')).toHaveCount(4);
    await assertNoOverflow(page);
    await page.screenshot({
      path: `docs/screenshots/phase-04/examinations-${width}.png`,
      fullPage: true,
    });
    await page.getByRole('link', { name: 'GATE CS 2027', exact: true }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'GATE CS 2027' })).toBeVisible();
    await page.getByRole('tab', { name: 'Syllabus', exact: true }).click();
    await assertNoOverflow(page);
    await expect(page.getByRole('button', { name: 'Add subject', exact: true })).toBeVisible();
    await page.screenshot({
      path: `docs/screenshots/phase-04/syllabus-${width}.png`,
      fullPage: true,
    });
    await page.getByRole('tab', { name: 'Performance', exact: true }).click();
    await assertNoOverflow(page);
    await expect(page.getByRole('img', { name: /Recorded mock score progression/ })).toBeVisible();
    await page.screenshot({
      path: `docs/screenshots/phase-04/performance-${width}.png`,
      fullPage: true,
    });
    expect(errors).toEqual([]);
  });

test('examination search, category filters, empty states and alias', async ({ page }) => {
  await page.goto('/exams');
  await expect(page).toHaveURL('/examinations');
  await page.getByRole('textbox', { name: 'Search examinations' }).fill('GATE DA');
  await expect(page.locator('.em-exam-card')).toHaveCount(1);
  await page.getByRole('textbox', { name: 'Search examinations' }).fill('not-an-exam');
  await expect(page.getByRole('heading', { name: 'No examinations match' })).toBeVisible();
  await page.getByRole('button', { name: 'Clear filters' }).click();
  await expect(page.locator('.em-exam-card')).toHaveCount(4);
  await page
    .getByRole('group', { name: 'Examination categories' })
    .getByRole('button', { name: /University/ })
    .click();
  await expect(page.locator('.em-exam-card')).toHaveCount(1);
  await expect(page.locator('.em-exam-card')).toContainText('B.Tech Semester Examination');
});

test('create, validate, edit, archive, restore, cancel and confirm deletion', async ({ page }) => {
  await page.goto('/examinations');
  await page.getByRole('button', { name: 'Add Examination', exact: true }).click();
  await dialog(page).getByRole('button', { name: 'Create record' }).click();
  await expect(dialog(page).getByText('A title is required.')).toBeVisible();
  await dialog(page)
    .getByLabel('Examination name', { exact: true })
    .fill('Personal certification target');
  await dialog(page).getByLabel('Conducting organization').fill('Personal provider');
  await dialog(page).getByLabel('Preparation start date').fill('2027-01-10');
  await dialog(page).getByLabel('Examination date', { exact: false }).fill('2027-01-01');
  await dialog(page).getByRole('button', { name: 'Create record' }).click();
  await expect(
    dialog(page).getByText('Examination date cannot precede preparation start.'),
  ).toBeVisible();
  await dialog(page).getByLabel('Examination date', { exact: false }).fill('2027-02-10');
  await save(page);
  await expect(
    page.getByRole('heading', { level: 1, name: 'Personal certification target' }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Edit examination', exact: true }).click();
  await dialog(page)
    .getByLabel('Examination name', { exact: true })
    .fill('Updated certification target');
  await save(page);
  await expect(
    page.getByRole('heading', { level: 1, name: 'Updated certification target' }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Archive', exact: true }).click();
  await expect(page.getByText('This examination is archived.', { exact: false })).toBeVisible();
  await page.getByRole('button', { name: 'Restore', exact: true }).click();
  await expect(page.getByText('This examination is archived.', { exact: false })).toHaveCount(0);
  await page.getByRole('button', { name: 'Delete examination', exact: true }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect(
    page.getByRole('heading', { level: 1, name: 'Updated certification target' }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Delete examination', exact: true }).click();
  await page
    .getByRole('alertdialog')
    .getByRole('button', { name: 'Delete permanently from session' })
    .click();
  await expect(page).toHaveURL('/examinations');
  await expect(page.locator('.em-exam-card')).toHaveCount(4);
});

test('syllabus CRUD, hierarchy, subtopics, reorder and shared topic status', async ({ page }) => {
  await openDetail(page, 'Syllabus');
  await addTopic(page, 'Personal syllabus topic');
  await expect(
    page.getByRole('heading', { name: 'Personal syllabus topic', exact: true }),
  ).toBeVisible();
  const row = page
    .locator('.em-syllabus-row')
    .filter({ has: page.getByRole('heading', { name: 'Personal syllabus topic', exact: true }) });
  await row.getByRole('button', { name: 'Mark completed', exact: true }).click();
  await page.getByRole('tab', { name: 'Topic Tracking', exact: true }).click();
  const topic = page
    .locator('.em-topic-card')
    .filter({ has: page.getByRole('button', { name: 'Personal syllabus topic', exact: true }) });
  await expect(topic.getByLabel('Status for Personal syllabus topic')).toHaveValue('completed');
  await topic.getByLabel('Status for Personal syllabus topic').selectOption('needs-revision');
  await topic.getByLabel('Priority for Personal syllabus topic').selectOption('high');
  await topic.getByRole('button', { name: 'View details' }).click();
  await expect(dialog(page).getByText('High', { exact: true })).toBeVisible();
  await page.keyboard.press('Escape');
  await page.getByRole('tab', { name: 'Syllabus', exact: true }).click();
  await expect(row.locator('.em-status')).toHaveText('Needs Revision');
  await row.getByRole('button', { name: 'Move Personal syllabus topic up', exact: true }).click();
  await row.getByRole('button', { name: 'Add subtopic', exact: true }).click();
  await dialog(page).getByLabel('Subtopic title', { exact: true }).fill('Personal checklist item');
  await save(page);
  await row.getByRole('button', { name: 'Expand Personal syllabus topic', exact: true }).click();
  await expect(
    page.getByRole('heading', { name: 'Personal checklist item', exact: true }),
  ).toBeVisible();
  await row.getByRole('button', { name: 'Edit Personal syllabus topic', exact: true }).click();
  await dialog(page).getByLabel('Topic title', { exact: true }).fill('Renamed syllabus topic');
  await save(page);
  await page.getByRole('button', { name: 'Delete Renamed syllabus topic', exact: true }).click();
  await page
    .getByRole('alertdialog')
    .getByRole('button', { name: 'Delete permanently from session' })
    .click();
  await expect(
    page.getByRole('heading', { name: 'Personal checklist item', exact: true }),
  ).toHaveCount(0);
  await page.getByRole('button', { name: 'Add subject', exact: true }).click();
  await dialog(page).getByLabel('Subject title', { exact: true }).fill('New subject');
  await save(page);
  const subject = page
    .locator('.em-syllabus-row')
    .filter({ has: page.getByRole('heading', { name: 'New subject', exact: true }) });
  await subject.getByRole('button', { name: 'Add unit', exact: true }).click();
  await dialog(page).getByLabel('Unit title', { exact: true }).fill('New unit');
  await save(page);
  await subject.getByRole('button', { name: 'Expand New subject', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'New unit', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Delete New subject', exact: true }).click();
  await page
    .getByRole('alertdialog')
    .getByRole('button', { name: 'Delete permanently from session' })
    .click();
  await expect(page.getByRole('heading', { name: 'New unit', exact: true })).toHaveCount(0);
});

test('PYQ log validates relationships and updates known-outcome statistics', async ({ page }) => {
  await openDetail(page, 'PYQ Practice');
  await page.getByRole('button', { name: 'Log PYQ practice' }).click();
  await dialog(page)
    .getByLabel('Question identifier or reference', { exact: false })
    .fill('My own practice reference');
  await dialog(page).getByLabel('Examination year', { exact: true }).fill('2025');
  await dialog(page).getByLabel('Subject', { exact: true }).selectOption('cs-os');
  await dialog(page).getByLabel('Topic', { exact: true }).selectOption('cs-os-t1');
  await dialog(page).getByLabel('Attempt date', { exact: true }).fill('2026-12-04');
  await dialog(page).getByLabel('Outcome', { exact: true }).selectOption('correct');
  await save(page);
  await expect(
    page.locator('.em-metric').filter({ has: page.getByText('Accuracy', { exact: true }) }),
  ).toContainText('66.7%');
  await page.getByLabel('Filter PYQ year').selectOption('2025');
  const record = page.locator('.em-record');
  await expect(record).toHaveCount(1);
  await expect(record).toContainText('My own practice reference');
  await record.getByRole('button', { name: 'Edit practice' }).click();
  await dialog(page).getByLabel('Outcome', { exact: true }).selectOption('incorrect');
  await save(page);
  await expect(record.locator('.em-status')).toHaveText('Incorrect');
  await record.getByRole('button', { name: /Delete practice/ }).click();
  await page
    .getByRole('alertdialog')
    .getByRole('button', { name: 'Delete permanently from session' })
    .click();
  await expect(
    page.getByRole('heading', { name: 'No practice records in this view' }),
  ).toBeVisible();
});

test('mock CRUD validates marks and optional counts with normalized analytics', async ({
  page,
}) => {
  await openDetail(page, 'Mock Tests');
  await page.getByRole('button', { name: 'Add mock test', exact: true }).click();
  await dialog(page).getByLabel('Test title', { exact: true }).fill('Personal scale assessment');
  await dialog(page).getByLabel('Test date', { exact: true }).fill('2026-12-04');
  await dialog(page).getByLabel('Maximum marks', { exact: true }).fill('200');
  await dialog(page).getByLabel('Marks obtained', { exact: true }).fill('201');
  await dialog(page).getByRole('button', { name: 'Create record' }).click();
  await expect(dialog(page).getByText('Marks obtained cannot exceed maximum marks.')).toBeVisible();
  await dialog(page).getByLabel('Marks obtained', { exact: true }).fill('150');
  await save(page);
  const record = page
    .locator('.em-record')
    .filter({ has: page.getByRole('heading', { name: 'Personal scale assessment', exact: true }) });
  await expect(record).toContainText('75% score');
  await record.getByText('View mock test details').click();
  await expect(record).toContainText('Not recorded');
  await record.getByRole('button', { name: 'Edit mock', exact: true }).click();
  await dialog(page).getByLabel('Marks obtained', { exact: true }).fill('160');
  await save(page);
  await expect(record).toContainText('80% score');
  await record.getByRole('button', { name: /Delete mock/ }).click();
  await page
    .getByRole('alertdialog')
    .getByRole('button', { name: 'Delete permanently from session' })
    .click();
  await expect(
    page.getByRole('heading', { name: 'Personal scale assessment', exact: true }),
  ).toHaveCount(0);
});

test('revision scheduling, rescheduling, completion and explicitly approved follow-up', async ({
  page,
}) => {
  await openDetail(page, 'Revision');
  await page.getByRole('button', { name: 'Schedule revision', exact: true }).click();
  await dialog(page).getByLabel('Subject', { exact: true }).selectOption('cs-os');
  await dialog(page).getByLabel('Topic', { exact: true }).selectOption('cs-os-t3');
  await dialog(page).getByLabel('Revision date', { exact: true }).fill('2026-12-03');
  await dialog(page).getByLabel('Proposed follow-up date', { exact: false }).fill('2026-12-10');
  await save(page);
  const record = page
    .locator('.em-record')
    .filter({ has: page.getByRole('heading', { name: 'Memory Management', exact: true }) });
  await expect(record.locator('.em-status')).toHaveText('Overdue');
  await record.getByRole('button', { name: 'Edit / reschedule', exact: true }).click();
  await dialog(page).getByLabel('Revision date', { exact: true }).fill('2026-12-05');
  await save(page);
  await expect(record.locator('.em-status')).toHaveText('Scheduled');
  await record.getByRole('button', { name: 'Complete revision', exact: true }).click();
  await expect(record.locator('.em-status')).toHaveText('Completed');
  await expect(page.locator('.em-record')).toHaveCount(5);
  await record.getByRole('button', { name: 'Schedule follow-up', exact: true }).click();
  await expect(dialog(page).getByLabel('Revision date', { exact: true })).toHaveValue('2026-12-10');
  await save(page);
  await expect(page.locator('.em-record')).toHaveCount(6);
  await page.getByLabel('Filter revisions').selectOption('overdue');
  await expect(page.locator('.em-record')).toHaveCount(1);
});

test('course links reuse live state across module navigation and exam changes reach dashboard', async ({
  page,
}) => {
  await openDetail(page, 'Syllabus');
  await page.getByRole('button', { name: 'Edit Operating Systems', exact: true }).click();
  await dialog(page).getByLabel('Linked course', { exact: false }).selectOption('gate-cs');
  await save(page);
  await page.getByRole('navigation').getByRole('link', { name: 'My Courses', exact: true }).click();
  await page
    .getByRole('region', { name: 'My Courses', exact: true })
    .getByRole('link', { name: 'GATE CS Preparation', exact: true })
    .first()
    .click();
  await page.getByRole('button', { name: 'Edit course', exact: true }).click();
  await dialog(page)
    .getByLabel('Course title', { exact: false })
    .fill('My linked preparation course');
  await dialog(page).getByRole('button', { name: 'Save changes', exact: true }).click();
  await page
    .getByRole('navigation')
    .getByRole('link', { name: 'Examinations', exact: true })
    .click();
  await page.getByRole('link', { name: 'GATE CS 2027', exact: true }).click();
  await page.getByRole('tab', { name: 'Syllabus', exact: true }).click();
  await expect(
    page
      .locator('.em-learning-links')
      .getByRole('link', { name: 'My linked preparation course', exact: true })
      .first(),
  ).toBeVisible();
  await page.getByRole('navigation').getByRole('link', { name: 'Overview', exact: true }).click();
  await expect(page.getByText('Examination preparation updated', { exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: /GATE CS 2027/ })).toBeVisible();
});

test('performance filters use state without unsupported predictions', async ({ page }) => {
  await openDetail(page, 'Performance');
  await expect(
    page.getByText('Insufficient scored practice', { exact: true }).first(),
  ).toBeVisible();
  await page.getByLabel('Performance subject').selectOption('cs-os');
  await expect(page.locator('.em-subject-analytics article')).toHaveCount(1);
  await page.getByLabel('Performance from date').fill('2027-01-01');
  await expect(page.getByText('A trend starts with a record', { exact: true })).toBeVisible();
  await page.getByLabel('Performance to date').fill('2026-01-01');
  await expect(page.getByText('From date cannot be after to date.')).toBeVisible();
  await page.getByLabel('Performance to date').fill('');
  await page.getByLabel('Performance from date').fill('');
  await page.getByLabel('Performance examination').selectOption('semester-5');
  await expect(page.getByRole('img', { name: /Recorded mock score progression/ })).toHaveAttribute(
    'aria-label',
    /51 of 75 marks/,
  );
});

test('planner unavailability is explicit and does not simulate a scheduling action', async ({
  page,
}) => {
  await openDetail(page);
  await expect(
    page.getByText('Academic Planner connection pending', { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText('no calendar event or study session has been created', { exact: false }),
  ).toBeVisible();
  await expect(page.getByRole('button', { name: 'Plan preparation', exact: true })).toHaveCount(0);
});

test('reload resets exam state, unknown ids have a safe return, and no network writes occur', async ({
  page,
}) => {
  await page.goto('/examinations');
  const writes: string[] = [];
  page.on('request', (request) => {
    if (
      !['GET', 'HEAD'].includes(request.method()) ||
      !request.url().startsWith('http://localhost:4173')
    )
      writes.push(request.url());
  });
  await page.getByRole('button', { name: 'Add Examination', exact: true }).click();
  await dialog(page).getByLabel('Examination name', { exact: true }).fill('Temporary exam');
  await save(page);
  await expect(page.getByRole('heading', { level: 1, name: 'Temporary exam' })).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole('heading', { name: 'We couldn’t find that examination', exact: true }),
  ).toBeVisible();
  await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute('content', /noindex/);
  expect(writes).toEqual([]);
  await page.getByRole('link', { name: 'Back to examinations', exact: true }).click();
  await expect(page.locator('.em-exam-card')).toHaveCount(4);
});

test('examination tabs, form and mobile dark state pass automated accessibility', async ({
  page,
}) => {
  test.setTimeout(120_000);
  await page.goto('/examinations');
  await cleanAxe(page);
  const trigger = page.getByRole('button', { name: 'Add Examination', exact: true });
  await trigger.click();
  await cleanAxe(page);
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
  await openDetail(page);
  for (const tab of [
    'Overview',
    'Syllabus',
    'Topic Tracking',
    'PYQ Practice',
    'Mock Tests',
    'Revision',
    'Performance',
  ]) {
    await page.getByRole('tab', { name: tab, exact: true }).click();
    await cleanAxe(page);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('button', { name: /Open profile menu/ }).click();
  await page.getByRole('menuitem', { name: 'Dark appearance', exact: true }).click();
  await cleanAxe(page);
  await assertNoOverflow(page);
  await page.screenshot({
    path: 'docs/screenshots/phase-04/examinations-dark-mobile.png',
    fullPage: true,
  });
});

test('mobile topic, practice, mock and revision lists and forms stay within the viewport', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openDetail(page, 'Topic Tracking');
  for (const [tab, action] of [
    ['PYQ Practice', 'Log PYQ practice'],
    ['Mock Tests', 'Add mock test'],
    ['Revision', 'Schedule revision'],
  ] as const) {
    await page.getByRole('tab', { name: tab, exact: true }).click();
    await assertNoOverflow(page);
    await page.getByRole('button', { name: action, exact: true }).click();
    await expect(dialog(page)).toBeVisible();
    await assertNoOverflow(page);
    expect(await dialog(page).evaluate((node) => node.scrollWidth <= node.clientWidth)).toBe(true);
    await page.keyboard.press('Escape');
  }
});

test('archived records are read-only and keyboard tab navigation works', async ({ page }) => {
  await openDetail(page);
  await page.getByRole('tab', { name: 'Overview', exact: true }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('tab', { name: 'Syllabus', exact: true })).toBeFocused();
  await expect(page.getByRole('tab', { name: 'Syllabus', exact: true })).toHaveAttribute(
    'aria-selected',
    'true',
  );
  await page.getByRole('button', { name: 'Archive', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Add subject', exact: true })).toHaveCount(0);
  await page.getByRole('tab', { name: 'Topic Tracking', exact: true }).click();
  await expect(page.getByLabel('Status for Process Scheduling')).toBeDisabled();
  await page.getByRole('tab', { name: 'Mock Tests', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Add mock test', exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Restore', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Add mock test', exact: true })).toBeVisible();
});

test.describe('local-calendar revision boundaries', () => {
  test.use({ timezoneId: 'Asia/Kolkata' });
  test('due and overdue counts refresh after local midnight on return to the tab', async ({
    page,
  }) => {
    await page.clock.setFixedTime(new Date('2026-12-04T18:29:00Z'));
    await openDetail(page, 'Revision');
    const metric = (label: string) =>
      page.locator('.em-metric').filter({ has: page.getByText(label, { exact: true }) });
    await expect(metric('Overdue')).toContainText('1');
    await expect(metric('Due Today')).toContainText('1');
    await page.clock.setFixedTime(new Date('2026-12-04T18:31:00Z'));
    await page.evaluate(() => window.dispatchEvent(new Event('focus')));
    await expect(metric('Overdue')).toContainText('2');
    await expect(metric('Due Today')).toContainText('0');
  });
});
