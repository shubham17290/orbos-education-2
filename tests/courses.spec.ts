import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const AXE_TAGS = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'];

/** Navigate and wait until the client bundle has hydrated, so the first click is handled. */
async function visit(page: Page, url: string) {
  await page.goto(url);
  await page.waitForLoadState('networkidle');
}

async function openCourses(page: Page) {
  await visit(page, '/courses');
  await expect(page.getByRole('heading', { level: 1, name: 'My Courses' })).toBeVisible();
}

function statValue(page: Page, label: string) {
  return page.locator('.stat-card').filter({ hasText: label }).locator('.stat-value');
}

function card(page: Page, title: string) {
  return page
    .locator('.cm-course-card')
    .filter({ has: page.getByRole('heading', { name: title }) });
}

function trackErrors(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  return errors;
}

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-04T12:00:00Z'));
});

for (const width of [1440, 1280, 768, 390]) {
  test(`responsive course pages at ${width}px`, async ({ page }) => {
    const errors = trackErrors(page);
    await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 });
    await openCourses(page);
    await expect(page.locator('.cm-course-card')).toHaveCount(6);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true);
    await page.screenshot({ path: `docs/screenshots/courses-${width}.png`, fullPage: true });

    await visit(page, '/courses/btech-cs');
    await expect(
      page.getByRole('heading', { level: 1, name: 'B.Tech Computer Science' }),
    ).toBeVisible();
    await expect(page.getByRole('tab', { name: 'Overview' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true);
    await page.screenshot({ path: `docs/screenshots/course-detail-${width}.png`, fullPage: true });

    await page.getByRole('tab', { name: /Curriculum/ }).click();
    await expect(page.getByRole('heading', { level: 2, name: 'Curriculum' })).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true);
    if (width === 1440 || width === 390)
      await page.screenshot({
        path: `docs/screenshots/course-curriculum-${width}.png`,
        fullPage: true,
      });
    expect(errors).toEqual([]);
  });
}

test('overview shows derived stats, an honest session note and illustrative activity', async ({
  page,
}) => {
  await openCourses(page);
  await expect(statValue(page, 'Total Courses')).toHaveText('6');
  await expect(statValue(page, 'Active Courses')).toHaveText('4');
  await expect(statValue(page, 'Completed Courses')).toHaveText('1');
  // 87 of 182 topics across non-archived courses → 48 %.
  await expect(statValue(page, 'Overall Learning Progress')).toHaveText('48%');
  await expect(
    page.getByText('nothing is saved permanently', { exact: false }).first(),
  ).toBeVisible();
  const btech = card(page, 'B.Tech Computer Science');
  await expect(btech).toContainText('24/40 topics');
  await expect(btech).toContainText('60%');
  await expect(page.getByText('Sample', { exact: true }).first()).toBeVisible();
});

test('search, category, status filters, empty state and list view', async ({ page }) => {
  await openCourses(page);
  await page.getByRole('searchbox', { name: 'Search courses' }).fill('gate');
  await expect(page.locator('.cm-course-card')).toHaveCount(2);
  await page.getByRole('searchbox', { name: 'Search courses' }).fill('');

  const exams = page.getByRole('button', { name: /^Competitive Examinations/ });
  await exams.click();
  await expect(exams).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.cm-course-card')).toHaveCount(2);
  await page.getByRole('button', { name: /^Artificial Intelligence/ }).click();
  await expect(page.locator('.cm-course-card')).toHaveCount(1);
  await expect(card(page, 'Machine Learning Foundations')).toBeVisible();
  await page.getByRole('button', { name: /^All categories/ }).click();

  const status = page.getByLabel('Status', { exact: true });
  await status.selectOption('completed');
  await expect(page.locator('.cm-course-card')).toHaveCount(1);
  await expect(card(page, 'Linear Algebra Essentials')).toBeVisible();
  await status.selectOption('archived');
  await expect(card(page, 'C Programming Refresher')).toBeVisible();
  await expect(card(page, 'C Programming Refresher')).toContainText('Archived');

  await page.getByRole('searchbox', { name: 'Search courses' }).fill('quantum basket weaving');
  await expect(page.getByRole('heading', { name: 'No courses match your filters' })).toBeVisible();
  await page.getByRole('button', { name: 'Clear filters' }).click();
  await expect(page.locator('.cm-course-card')).toHaveCount(6);

  await page.getByRole('button', { name: 'List view' }).click();
  await expect(page.getByRole('button', { name: 'List view' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(page.locator('.cm-list-row')).toHaveCount(6);
});

test('create, edit, archive, restore and delete a course', async ({ page }) => {
  await openCourses(page);
  const add = page.getByRole('button', { name: 'Add New Course' });
  await add.click();
  const dialog = page.getByRole('dialog', { name: 'Add a course' });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByText('nothing is saved permanently', { exact: false })).toBeVisible();

  // Validation: empty title and inverted dates are rejected.
  await dialog.getByLabel('Start date').fill('2027-03-01');
  await dialog.getByLabel('Target completion date').fill('2027-01-01');
  await dialog.getByRole('button', { name: 'Create course' }).click();
  await expect(dialog.getByText('Course title must be at least 3 characters.')).toBeVisible();
  await expect(
    dialog.getByText('Target completion date cannot be before the start date.'),
  ).toBeVisible();
  await expect(dialog.getByLabel('Course title')).toHaveAttribute('aria-invalid', 'true');

  await dialog.getByLabel('Course title').fill('Discrete Mathematics');
  await dialog.getByLabel('Description').fill('Logic, sets, combinatorics and graph theory.');
  await dialog.getByLabel('Category').selectOption('mathematics');
  await dialog.getByLabel('Instructor or source').fill('MIT 6.042J');
  await dialog.getByLabel('Target completion date').fill('2027-06-30');
  await dialog.getByRole('radio', { name: 'Purple colour' }).check();
  await dialog.getByRole('button', { name: 'Create course' }).click();
  await expect(dialog).toHaveCount(0);
  await expect(
    page.getByRole('status').getByText('“Discrete Mathematics” was added'),
  ).toBeVisible();
  await expect(statValue(page, 'Total Courses')).toHaveText('7');
  const created = card(page, 'Discrete Mathematics');
  await expect(created).toContainText('No topics yet');
  await expect(created).toContainText('MATHEMATICS');

  // Edit
  await page.getByRole('button', { name: 'Manage Discrete Mathematics' }).click();
  await page.getByRole('menuitem', { name: 'Edit course' }).click();
  const edit = page.getByRole('dialog', { name: 'Edit course' });
  await expect(edit.getByLabel('Course title')).toHaveValue('Discrete Mathematics');
  await edit.getByLabel('Course title').fill('Discrete Mathematics for CS');
  await edit.getByRole('button', { name: 'Save changes' }).click();
  await expect(card(page, 'Discrete Mathematics for CS')).toBeVisible();

  // Archive → hidden from default view → restore
  await page.getByRole('button', { name: 'Manage Discrete Mathematics for CS' }).click();
  await page.getByRole('menuitem', { name: 'Archive course' }).click();
  await expect(card(page, 'Discrete Mathematics for CS')).toHaveCount(0);
  await expect(statValue(page, 'Total Courses')).toHaveText('6');
  await page.getByLabel('Status', { exact: true }).selectOption('archived');
  await page.getByRole('button', { name: 'Manage Discrete Mathematics for CS' }).click();
  await page.getByRole('menuitem', { name: 'Restore course' }).click();
  await page.getByLabel('Status', { exact: true }).selectOption('all');
  await expect(card(page, 'Discrete Mathematics for CS')).toBeVisible();

  // Delete requires confirmation; Cancel keeps it.
  const manage = page.getByRole('button', { name: 'Manage Discrete Mathematics for CS' });
  await manage.click();
  await page.getByRole('menuitem', { name: 'Delete course' }).click();
  const confirm = page.getByRole('alertdialog', { name: /Delete “Discrete Mathematics for CS”/ });
  await expect(confirm).toBeVisible();
  await confirm.getByRole('button', { name: 'Cancel' }).click();
  await expect(card(page, 'Discrete Mathematics for CS')).toBeVisible();
  await manage.click();
  await page.getByRole('menuitem', { name: 'Delete course' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete course' }).click();
  await expect(card(page, 'Discrete Mathematics for CS')).toHaveCount(0);
  await expect(statValue(page, 'Total Courses')).toHaveText('6');
});

test('curriculum: sections, topics, completion and live progress', async ({ page }) => {
  await openCourses(page);
  await page.getByRole('link', { name: 'Continue learning Machine Learning Foundations' }).click();
  await expect(page).toHaveURL(/\/courses\/ml-foundations#curriculum$/);
  await expect(page.getByRole('tab', { name: /Curriculum/ })).toHaveAttribute(
    'aria-selected',
    'true',
  );
  const info = page.getByRole('region', { name: 'Course information' });
  await expect(info).toContainText('0%');

  // Add a section and a topic.
  await page.getByRole('button', { name: 'Add Section' }).click();
  const sectionDialog = page.getByRole('dialog', { name: 'Add a section' });
  await sectionDialog.getByRole('button', { name: 'Add section' }).click();
  await expect(
    sectionDialog.getByText('Section title must be at least 2 characters.'),
  ).toBeVisible();
  await sectionDialog.getByLabel('Section title').fill('Evaluation');
  await sectionDialog.getByRole('button', { name: 'Add section' }).click();
  await expect(page.getByRole('button', { name: /Section 04\s*Evaluation/ })).toBeVisible();

  await page.getByRole('button', { name: 'Add topic to Evaluation' }).click();
  const topicDialog = page.getByRole('dialog', { name: 'Add a topic' });
  await expect(topicDialog.getByLabel('Section')).toHaveValue(/.+/);
  await topicDialog.getByLabel('Topic title').fill('Cross-validation');
  await topicDialog.getByLabel('Estimated duration (minutes)').fill('2');
  await topicDialog.getByRole('button', { name: 'Add topic' }).click();
  await expect(topicDialog.getByText(/between 5 and 600/)).toBeVisible();
  await topicDialog.getByLabel('Estimated duration (minutes)').fill('45');
  await topicDialog.getByRole('button', { name: 'Add topic' }).click();
  await expect(topicDialog).toHaveCount(0);

  // 11 topics now; completing one → 1/11 = 9 %.
  const checkbox = page.getByRole('checkbox', { name: 'Cross-validation' });
  await checkbox.check();
  await expect(info).toContainText('9%');
  await expect(page.locator('.cm-section').filter({ hasText: 'Section 04' })).toContainText(
    '1/1 topics · 100%',
  );
  await expect(page.locator('.cm-detail-header')).toContainText('In Progress');

  // Mark incomplete → back to 0 %.
  await checkbox.uncheck();
  await expect(info).toContainText('0%');

  // Collapse / expand.
  const toggle = page.getByRole('button', { name: /Section 04\s*Evaluation/ });
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(checkbox).toBeHidden();
  await toggle.click();
  await expect(checkbox).toBeVisible();

  // Activity is recorded for the session.
  await page.getByRole('tab', { name: 'Learning Activity' }).click();
  await expect(page.getByText('Topic reopened').first()).toBeVisible();
  await expect(page.getByText('Topic completed').first()).toBeVisible();
  await expect(page.getByText('Section added').first()).toBeVisible();

  // Delete topic and section with confirmation.
  await page.getByRole('tab', { name: /Curriculum/ }).click();
  await page.getByRole('button', { name: 'Manage topic Cross-validation' }).click();
  await page.getByRole('menuitem', { name: 'Delete topic' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete topic' }).click();
  await expect(page.getByRole('checkbox', { name: 'Cross-validation' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Manage section Evaluation' }).click();
  await page.getByRole('menuitem', { name: 'Delete section' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete section' }).click();
  await expect(page.getByRole('button', { name: /Section 04\s*Evaluation/ })).toHaveCount(0);
});

test('completing the final topic completes the course; overview recommends next topic', async ({
  page,
}) => {
  await visit(page, '/courses/gate-da');
  const next = page.getByRole('region', { name: 'Next recommended topic' });
  await expect(next).toBeVisible();
  const firstTitle = await next.locator('.cm-next-title').innerText();
  await next.getByRole('button', { name: 'Mark completed' }).click();
  await expect(next.locator('.cm-next-title')).not.toHaveText(firstTitle);

  await openCourses(page);
  await page.getByRole('link', { name: 'Continue learning MERN Stack Development' }).click();
  await expect(page.getByRole('heading', { level: 2, name: 'Curriculum' })).toBeVisible();
  // Complete every remaining topic of MERN (21/30 → 30/30).
  await expect(page.getByRole('checkbox', { checked: false })).toHaveCount(9);
  const unchecked = page.getByRole('checkbox', { checked: false });
  while ((await unchecked.count()) > 0) await unchecked.first().check();
  await expect(page.getByRole('region', { name: 'Course information' })).toContainText('100%');
  await expect(page.locator('.cm-detail-header')).toContainText('Completed');
  await page.getByRole('tab', { name: 'Overview' }).click();
  await expect(page.getByText('Every topic is complete')).toBeVisible();
  await page.getByRole('tab', { name: 'Learning Activity' }).click();
  await expect(page.getByText('Course completed').first()).toBeVisible();
});

test('resources: validation, safe external links, type filter and delete', async ({ page }) => {
  await visit(page, '/courses/mern-stack#resources');
  await expect(page.getByRole('heading', { name: 'Learning resources' })).toBeVisible();
  const external = page.getByRole('link', { name: /Open react\.dev/ });
  await expect(external).toHaveAttribute('target', '_blank');
  await expect(external).toHaveAttribute('rel', 'noopener noreferrer');

  await page.getByRole('button', { name: 'Add Resource' }).click();
  const dialog = page.getByRole('dialog', { name: 'Add a resource' });
  await dialog.getByLabel('Resource title').fill('Suspicious link');
  await dialog.getByLabel('Resource type').selectOption('article');
  await dialog.getByLabel('URL', { exact: true }).fill('javascript:alert(1)');
  await dialog.getByRole('button', { name: 'Add resource' }).click();
  await expect(
    dialog.getByText('Enter a full web address starting with https:// or http://.'),
  ).toBeVisible();

  await dialog.getByLabel('Resource type').selectOption('book');
  await dialog.getByLabel('URL or reference').fill('javascript:alert(1)');
  await dialog.getByRole('button', { name: 'Add resource' }).click();
  await expect(
    dialog.getByText('Only web addresses starting with https:// or http:// are supported.'),
  ).toBeVisible();

  await dialog.getByLabel('Resource title').fill('Fullstack Open — Part 4');
  await dialog.getByLabel('URL or reference').fill('Notes: Fullstack Open part 4, pages 10–24');
  await dialog.getByLabel('Associated topic').selectOption({ label: 'REST API design' });
  await dialog.getByRole('button', { name: 'Add resource' }).click();
  await expect(dialog).toHaveCount(0);
  const resource = page.locator('.cm-resource').filter({ hasText: 'Fullstack Open — Part 4' });
  await expect(resource).toContainText('Topic: REST API design');
  await expect(resource.getByRole('link')).toHaveCount(0);

  await page.getByRole('button', { name: /^Book/ }).click();
  await expect(page.locator('.cm-resource')).toHaveCount(1);
  await page.getByRole('button', { name: /^All types/ }).click();

  await page.getByRole('button', { name: 'Manage resource Fullstack Open — Part 4' }).click();
  await page.getByRole('menuitem', { name: 'Delete resource' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete resource' }).click();
  await expect(resource).toHaveCount(0);
});

test('state persists across client navigation within the session only', async ({ page }) => {
  await visit(page, '/courses/linear-algebra');
  await page.getByRole('button', { name: 'Edit course' }).click();
  const dialog = page.getByRole('dialog', { name: 'Edit course' });
  await dialog.getByLabel('Course title').fill('Linear Algebra (session edit)');
  await dialog.getByRole('button', { name: 'Save changes' }).click();
  await page.getByRole('link', { name: 'All courses' }).click();
  await expect(card(page, 'Linear Algebra (session edit)')).toBeVisible();
  await page.reload();
  await expect(card(page, 'Linear Algebra Essentials')).toBeVisible();
});

test('unknown and session-only course ids show a clear not-found state', async ({ page }) => {
  await visit(page, '/courses/does-not-exist');
  await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute('content', /noindex/);
  await expect(
    page.getByRole('heading', { level: 1, name: 'We couldn’t find that course' }),
  ).toBeVisible();
  await page.getByRole('link', { name: 'Back to My Courses' }).click();
  await expect(page).toHaveURL('/courses');
});

test('course management performs no network writes', async ({ page }) => {
  const writes: string[] = [];
  page.on('request', (request) => {
    const url = new URL(request.url());
    if (request.method() !== 'GET' || url.host !== 'localhost:4173')
      writes.push(`${request.method()} ${request.url()}`);
  });
  await openCourses(page);
  await page.getByRole('button', { name: 'Add New Course' }).click();
  const dialog = page.getByRole('dialog', { name: 'Add a course' });
  await dialog.getByLabel('Course title').fill('Network check course');
  await dialog.getByRole('button', { name: 'Create course' }).click();
  await page.getByRole('link', { name: 'Network check course', exact: true }).first().click();
  await page.getByRole('button', { name: 'Add Section' }).click();
  await page.getByRole('dialog').getByLabel('Section title').fill('Week 1');
  await page.getByRole('dialog').getByRole('button', { name: 'Add section' }).click();
  await expect(page.getByRole('status').getByText('Section “Week 1” was added.')).toBeVisible();
  await page.getByRole('tab', { name: /Curriculum/ }).click();
  await expect(page.getByRole('button', { name: /Section 01\s*Week 1/ })).toBeVisible();
  expect(writes).toEqual([]);
});

test('course pages and dialogs have no detectable accessibility violations', async ({ page }) => {
  await openCourses(page);
  let results = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
  expect(results.violations).toEqual([]);

  await page.getByRole('button', { name: 'Add New Course' }).click();
  await expect(page.getByRole('dialog', { name: 'Add a course' })).toBeVisible();
  results = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
  expect(results.violations).toEqual([]);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Add New Course' })).toBeFocused();

  for (const tab of ['Overview', 'Curriculum', 'Resources', 'Learning Activity']) {
    await visit(page, '/courses/gate-cs');
    await page.getByRole('tab', { name: new RegExp(`^${tab}`) }).click();
    results = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
    expect(results.violations, tab).toEqual([]);
  }

  await page.emulateMedia({ colorScheme: 'dark' });
  await page.evaluate(() => {
    document.documentElement.dataset.theme = 'dark';
    document.documentElement.classList.add('dark');
  });
  // Links animate colour/background (0.16s). Scanning mid-transition samples
  // interpolated colours and fails intermittently, so wait for them to settle.
  await page.evaluate(() =>
    Promise.all(document.getAnimations().map((animation) => animation.finished)),
  );
  results = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
  expect(results.violations, 'dark theme').toEqual([]);
});
