import { test, expect, type Page } from './fixtures';
import AxeBuilder from '@axe-core/playwright';

const AXE_TAGS = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'];
const SECTIONS = [
  ['/planner', 'Academic Planner'],
  ['/planner/calendar', 'Academic Calendar'],
  ['/planner/sessions', 'Study Sessions'],
  ['/planner/subjects', 'Subjects'],
  ['/planner/schedule', 'Weekly Schedule'],
  ['/planner/milestones', 'Milestones'],
  ['/planner/progress', 'Study Progress'],
] as const;

/** Navigate, wait for hydration and for the planner to seed today's sample. */
async function visit(page: Page, url: string) {
  await page.goto(url);
  await page.waitForLoadState('networkidle');
  await expect(page.locator('.pl-loading')).toHaveCount(0);
}

/** Client-side navigation between planner sections (keeps in-memory state). */
async function section(page: Page, label: string) {
  await page
    .getByRole('navigation', { name: 'Planner sections' })
    .getByRole('link', { name: label, exact: true })
    .click();
}

function statValue(page: Page, label: string) {
  return page.locator('.stat-card').filter({ hasText: label }).locator('.stat-value');
}

function trackErrors(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  return errors;
}

test('overview shows header, derived stats, today, upcoming and weekly summary', async ({
  page,
}) => {
  const errors = trackErrors(page);
  await visit(page, '/planner');
  await expect(page.getByRole('heading', { level: 1, name: 'Academic Planner' })).toBeVisible();
  await expect(page.getByText('Plan your learning journey and stay consistent.')).toBeVisible();
  await expect(page.locator('.pl-today')).toContainText(/\w+day, \w+ \d+, \d{4}/);
  await expect(page.getByRole('button', { name: 'Add Study Session' })).toBeEnabled();
  await expect(page.getByRole('button', { name: 'Add Academic Event' })).toBeEnabled();
  for (const label of [
    "Today's Study Hours",
    'Planned Sessions',
    'Completed Sessions',
    'Upcoming Academic Events',
  ])
    await expect(page.locator('.stat-card').filter({ hasText: label })).toBeVisible();
  await expect(page.getByText('Includes illustrative sample sessions')).toBeVisible();
  await expect(page.locator('.pl-session-card')).toHaveCount(3);
  await expect(page.getByRole('heading', { name: 'Upcoming events' })).toBeVisible();
  await expect(page.locator('.pl-agenda span.pl-type-examination').first()).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Weekly summary' })).toBeVisible();
  await expect(page.locator('.pl-chart-column')).toHaveCount(7);
  await expect(page.getByRole('link', { name: 'Study Planner' }).first()).toHaveAttribute(
    'aria-current',
    'page',
  );
  expect(errors).toEqual([]);
});

test('today’s schedule actions update immediately and completing a topic updates My Courses', async ({
  page,
}) => {
  await visit(page, '/planner');
  await expect(statValue(page, "Today's Study Hours")).toContainText('1.5');
  const card = page.locator('.pl-session-card').filter({ hasText: 'SQL joins practice' });

  await card.getByRole('button', { name: 'Start: SQL joins practice' }).click();
  await expect(card.locator('.pl-status')).toHaveText('In Progress');

  await card.getByRole('button', { name: 'Mark completed: SQL joins practice' }).click();
  const dialog = page.getByRole('dialog', { name: 'Mark session as completed' });
  await expect(dialog.getByLabel('Minutes studied')).toHaveValue('90');
  await dialog.getByLabel(/Also mark topic “SQL queries” as completed/).check();
  await dialog.getByRole('button', { name: 'Mark completed' }).click();
  await expect(card.locator('.pl-status')).toHaveText('Completed');
  await expect(statValue(page, "Today's Study Hours")).toContainText('3');

  const tcp = page.locator('.pl-session-card').filter({ hasText: 'TCP congestion control' });
  await tcp.getByRole('button', { name: 'Cancel session: TCP congestion control' }).click();
  await expect(tcp.locator('.pl-status')).toHaveText('Skipped');
  await tcp.getByRole('button', { name: 'Move back to planned: TCP congestion control' }).click();
  await expect(tcp.locator('.pl-status')).toHaveText('Planned');

  // Same shared course store: the subject and the course both reflect the completed topic.
  await section(page, 'Subjects');
  const dbms = page.locator('.pl-subject-card').filter({ hasText: 'Database Management Systems' });
  await expect(dbms).toContainText('1 / 7 topics');
  await section(page, 'Overview');
  await card.getByRole('link', { name: 'B.Tech Computer Science' }).click();
  await expect(page).toHaveURL('/courses/btech-cs');
  await expect(
    page.locator('.cm-info-list div').filter({ hasText: 'Completed topics' }).locator('dd'),
  ).toHaveText('25');
});

test('session creation validates input, reports overlaps and appears everywhere', async ({
  page,
}) => {
  await visit(page, '/planner/sessions');
  await page.getByRole('button', { name: 'Add Study Session' }).click();
  const dialog = page.getByRole('dialog', { name: 'Add a study session' });
  await dialog.getByRole('button', { name: 'Add session' }).click();
  await expect(dialog.getByText('Session title must be at least 2 characters.')).toBeVisible();

  await dialog.getByLabel('Session title').fill('Banker’s algorithm drill');
  await dialog.getByLabel('Subject').selectOption({ label: 'Operating Systems' });
  await expect(dialog.getByLabel('Course')).toHaveValue('btech-cs');
  await dialog.getByLabel('Topic').selectOption({ label: 'Deadlocks ✓' });
  await dialog.getByLabel('Start time').fill('16:30');
  await dialog.getByLabel('End time').fill('16:00');
  await dialog.getByRole('button', { name: 'Add session' }).click();
  await expect(dialog.getByText(/End time must be after the start time/)).toBeVisible();

  await dialog.getByLabel('End time').fill('17:15');
  await expect(dialog.getByText('Planned duration:')).toContainText('45 min');
  // Today 16:00–17:30 "SQL joins practice" exists in the sample → overlap is reported, not blocked.
  await expect(dialog.getByRole('status')).toContainText('Overlaps with another session');
  await dialog.getByRole('button', { name: 'Add session' }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByRole('status', { name: 'Notifications' })).toContainText(
    'Banker’s algorithm drill',
  );

  const row = page.locator('.pl-row').filter({ hasText: 'Banker’s algorithm drill' });
  await expect(row).toContainText('Overlaps another session');
  await expect(row).toContainText('Deadlocks');

  await section(page, 'Weekly Schedule');
  await expect(
    page.locator('.pl-schedule-item').filter({ hasText: 'Banker’s algorithm drill' }),
  ).toBeVisible();
  await section(page, 'Calendar');
  await page.getByRole('button', { name: 'Day', exact: true }).click();
  await expect(
    page.locator('.pl-block').filter({ hasText: 'Banker’s algorithm drill' }),
  ).toBeVisible();

  // Edit and delete (with confirmation) from the session details.
  await page.locator('.pl-block').filter({ hasText: 'Banker’s algorithm drill' }).click();
  const details = page.getByRole('dialog', { name: 'Banker’s algorithm drill' });
  await details.getByRole('button', { name: 'Edit session' }).click();
  const edit = page.getByRole('dialog', { name: 'Edit study session' });
  await edit.getByLabel('Session title').fill('Banker’s algorithm — revised');
  await edit.getByRole('button', { name: 'Save session' }).click();
  await page.locator('.pl-block').filter({ hasText: 'Banker’s algorithm — revised' }).click();
  await page
    .getByRole('dialog', { name: 'Banker’s algorithm — revised' })
    .getByRole('button', { name: 'Delete session' })
    .click();
  const confirm = page.getByRole('alertdialog', { name: 'Delete study session?' });
  await expect(confirm.getByRole('button', { name: 'Cancel' })).toBeVisible();
  await confirm.getByRole('button', { name: 'Delete' }).click();
  await expect(page.locator('.pl-block').filter({ hasText: 'Banker’s algorithm' })).toHaveCount(0);
});

test('calendar navigates dates, switches views, filters and manages events', async ({ page }) => {
  await visit(page, '/planner/calendar');
  const title = page.locator('.pl-calendar-title');
  const month = await title.textContent();
  await expect(page.locator('.pl-month-cell.is-today')).toHaveCount(1);

  await page.getByRole('button', { name: 'Next month' }).click();
  await expect(title).not.toHaveText(month!);
  // Today may still appear among next month's leading out-of-month days (e.g.
  // Dec 31 in January's grid), but never as one of that month's own days.
  await expect(page.locator('.pl-month-cell.is-today:not(.is-outside)')).toHaveCount(0);
  await page.getByRole('button', { name: 'Today', exact: true }).click();
  await expect(title).toHaveText(month!);

  await page.getByRole('button', { name: 'Week', exact: true }).click();
  await expect(page.locator('.pl-week-day')).toHaveCount(7);
  await expect(title).toContainText('–');
  await page.getByRole('button', { name: 'Previous week' }).click();
  await page.getByRole('button', { name: 'Next week' }).click();
  await expect(page.locator('.pl-week-day.is-today')).toHaveCount(1);
  await page.getByRole('button', { name: 'Day', exact: true }).click();
  await expect(title).toContainText(/day, /);

  // Filter by type.
  await page.getByRole('button', { name: 'Month', exact: true }).click();
  const sessionsFilter = page.getByRole('button', { name: /^Study Session \d+$/ });
  await sessionsFilter.click();
  await expect(sessionsFilter).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('.pl-month .pl-chip-item.pl-type-study-session')).toHaveCount(0);
  await sessionsFilter.click();
  await expect(page.locator('.pl-month .pl-chip-item.pl-type-study-session').first()).toBeVisible();

  // Create, view, edit and delete an academic event.
  await page.getByRole('button', { name: 'Add Academic Event' }).click();
  const form = page.getByRole('dialog', { name: 'Add an academic event' });
  await form.getByLabel('Event title').fill('Compiler design viva');
  await form.getByLabel('Event type').selectOption({ label: 'Examination' });
  await form.getByLabel('Start time').fill('11:00');
  await form.getByLabel(/^End time/).fill('10:00');
  await form.getByRole('button', { name: 'Add event' }).click();
  await expect(form.getByText('End time must be after the start time.')).toBeVisible();
  await form.getByLabel(/^End time/).fill('12:00');
  await form.getByLabel('Course').selectOption({ label: 'GATE CS Preparation' });
  await form.getByRole('button', { name: 'Add event' }).click();
  await expect(form).toHaveCount(0);

  const chip = page.getByRole('button', { name: /^Compiler design viva, Examination/ });
  await expect(chip).toBeVisible();
  await chip.click();
  const details = page.getByRole('dialog', { name: 'Compiler design viva' });
  await expect(details.getByRole('link', { name: 'GATE CS Preparation' })).toHaveAttribute(
    'href',
    '/courses/gate-cs',
  );
  await details.getByRole('button', { name: 'Delete event' }).click();
  await page
    .getByRole('alertdialog', { name: 'Delete academic event?' })
    .getByRole('button', { name: 'Delete' })
    .click();
  await expect(chip).toHaveCount(0);
});

test('weekly schedule navigates weeks and shares data with sessions', async ({ page }) => {
  await visit(page, '/planner/schedule');
  await expect(page.locator('.pl-schedule-day')).toHaveCount(7);
  await expect(page.locator('.pl-schedule-day.is-today')).toHaveCount(1);
  const range = await page.locator('.pl-calendar-title').textContent();
  await page.getByRole('button', { name: 'Next week' }).click();
  await expect(page.locator('.pl-calendar-title')).not.toHaveText(range!);
  await expect(page.locator('.pl-schedule-day.is-today')).toHaveCount(0);
  await page.getByRole('button', { name: 'This week' }).click();
  await expect(page.locator('.pl-calendar-title')).toHaveText(range!);
  await expect(page.locator('.pl-open-time').first()).toContainText(/Open time: [\d.]+ h/);

  // Remove a session here → it disappears from the session list too.
  const item = page.locator('.pl-schedule-item').filter({ hasText: 'TCP congestion control' });
  await item.getByRole('button', { name: 'Remove TCP congestion control' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete' }).click();
  await expect(item).toHaveCount(0);
  await section(page, 'Study Sessions');
  await expect(page.locator('.pl-row').filter({ hasText: 'TCP congestion control' })).toHaveCount(
    0,
  );
});

test('session timer starts, pauses, resumes and stops into a completion record', async ({
  page,
}) => {
  await visit(page, '/planner/sessions');
  const row = page.locator('.pl-row').filter({ hasText: 'SQL joins practice' });
  await row.getByRole('button', { name: 'Start timer: SQL joins practice' }).click();
  const timer = page.locator('.pl-timer');
  await expect(timer).toContainText('Timing: SQL joins practice');
  await expect(timer).toContainText('lost on reload');
  await expect(row.locator('.pl-status').first()).toHaveText('In Progress');
  const clock = timer.getByLabel('Elapsed time');
  await expect(clock).not.toHaveText('00:00', { timeout: 5000 });
  await timer.getByRole('button', { name: 'Pause' }).click();
  await expect(timer).toContainText('Paused');
  const paused = await clock.textContent();
  await page.waitForTimeout(1500);
  await expect(clock).toHaveText(paused!);
  await timer.getByRole('button', { name: 'Resume' }).click();
  await timer.getByRole('button', { name: 'Stop & complete' }).click();
  const dialog = page.getByRole('dialog', { name: 'Mark session as completed' });
  await expect(dialog.getByLabel('Minutes studied')).toHaveValue('1');
  await dialog.getByRole('button', { name: 'Mark completed' }).click();
  await expect(timer).toHaveCount(0);
  await expect(page.locator('.pl-row').filter({ hasText: 'SQL joins practice' })).toHaveCount(0);
  await expect(
    page.locator('.pl-table tr').filter({ hasText: 'SQL joins practice' }),
  ).toContainText('1 min');
});

test('history filters, subjects with course topics, milestones and progress analytics', async ({
  page,
}) => {
  await visit(page, '/planner/sessions');
  await page.getByLabel('Subject', { exact: true }).selectOption({ label: 'Computer Networks' });
  const rows = page.locator('.pl-table tbody tr');
  await expect(rows.first()).toBeVisible();
  for (const text of await rows.allTextContents()) expect(text).toContain('Computer Networks');
  await page.getByLabel('Period').selectOption('7');
  await expect(page.locator('.cm-results-count')).toContainText('session');

  // Subjects: details show Phase 02 topics; ticking one updates the shared store.
  await section(page, 'Subjects');
  await expect(page.locator('.pl-subject-card')).toHaveCount(6);
  const os = page.locator('.pl-subject-card').filter({ hasText: 'Operating Systems' });
  await expect(os).toContainText('4 / 7 topics');
  await os.getByRole('button', { name: 'View details for Operating Systems' }).click();
  const details = page.getByRole('dialog', { name: 'Operating Systems' });
  await details.getByRole('checkbox', { name: 'Virtual memory' }).check();
  await expect(details).toContainText('5 of 7 topics');
  await page.keyboard.press('Escape');
  await expect(os).toContainText('5 / 7 topics');

  // Create a subject linked to a course section.
  await page.getByRole('button', { name: 'Add Subject' }).click();
  const form = page.getByRole('dialog', { name: 'Add a subject' });
  await form.getByLabel('Subject name').fill('Compiler Design');
  await form.getByLabel('Associated course').selectOption({ label: 'GATE CS Preparation' });
  await form.getByLabel('Course section').selectOption({ label: 'Compiler Design' });
  await expect(form).toContainText('Progress will use 5 existing topics');
  await form.getByRole('button', { name: 'Add subject' }).click();
  await expect(page.locator('.pl-subject-card')).toHaveCount(7);

  // Milestones: overdue filter and status updates.
  await section(page, 'Milestones');
  await page.getByRole('button', { name: /^Overdue \d+$/ }).click();
  const overdue = page.locator('.pl-milestone');
  await expect(overdue).toHaveCount(1);
  await expect(overdue).toContainText('Computer Networks short notes');
  await overdue.getByLabel('Status for Computer Networks short notes').selectOption('completed');
  await expect(page.locator('.pl-milestone')).toHaveCount(0);
  await page.getByRole('button', { name: /^Completed \d+$/ }).click();
  await expect(page.locator('.pl-milestone')).toHaveCount(2);

  // Progress: figures are derived and labelled illustrative.
  await section(page, 'Progress');
  await expect(page.getByText('Figures include illustrative sample sessions')).toBeVisible();
  const completedBefore = await statValue(page, 'Completed Study Hours').textContent();
  await page.getByRole('button', { name: 'All sessions' }).click();
  await expect(statValue(page, 'Sessions')).toBeVisible();
  await expect(page.locator('.pl-distribution li').first()).toBeVisible();
  await expect(page.locator('.pl-heat-cell')).toHaveCount(28 + 4);
  expect(completedBefore).toMatch(/\d/);
});

test('planner pages and dialogs have no detectable accessibility violations', async ({ page }) => {
  for (const [url, heading] of SECTIONS) {
    await visit(page, url);
    await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible();
    const results = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
    expect(
      results.violations.map((v) => ({ id: v.id, nodes: v.nodes.map((n) => n.target) })),
      url,
    ).toEqual([]);
  }
  await visit(page, '/planner');
  await page.getByRole('button', { name: 'Add Study Session' }).click();
  const dialogScan = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
  expect(dialogScan.violations.map((v) => v.id)).toEqual([]);
  await page.keyboard.press('Escape');
});

test('planner pages fit every viewport and make no network writes', async ({ page }) => {
  test.setTimeout(60_000);
  const writes: string[] = [];
  page.on('request', (request) => {
    if (
      !['GET', 'HEAD'].includes(request.method()) ||
      !request.url().startsWith('http://localhost:4173')
    )
      writes.push(`${request.method()} ${request.url()}`);
  });
  for (const width of [1440, 1280, 768, 390]) {
    await page.setViewportSize({ width, height: 900 });
    for (const [url] of SECTIONS) {
      await visit(page, url);
      const fits = await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      );
      expect(fits, `${url} at ${width}px`).toBe(true);
    }
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await visit(page, '/planner');
  await page.getByRole('button', { name: 'Add Study Session' }).click();
  const box = await page.getByRole('dialog', { name: 'Add a study session' }).boundingBox();
  expect(box!.x).toBeGreaterThanOrEqual(0);
  expect(box!.x + box!.width).toBeLessThanOrEqual(390);
  await page.screenshot({ path: 'docs/screenshots/planner-session-dialog-390.png' });
  expect(writes).toEqual([]);
});

test('captures planner screenshots', async ({ page }) => {
  for (const [url, name] of [
    ['/planner', 'planner-overview'],
    ['/planner/calendar', 'planner-calendar'],
    ['/planner/schedule', 'planner-weekly-schedule'],
    ['/planner/progress', 'planner-progress'],
  ] as const) {
    await visit(page, url);
    await page.screenshot({ path: `docs/screenshots/${name}-1440.png`, fullPage: true });
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await visit(page, '/planner/calendar');
  await page.screenshot({ path: 'docs/screenshots/planner-calendar-390.png', fullPage: true });
});
