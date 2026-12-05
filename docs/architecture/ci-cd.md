# CI/CD

Orb Education uses **GitHub Actions** for continuous integration and deploys to
**Vercel** only after every check passes.

```
pull request ─┬─ checks ─┐
              └─ e2e ────┴─▶ deploy-preview  ──▶ Vercel preview  (link on the PR)

push to main ─┬─ checks ─┐
              └─ e2e ────┴─▶ deploy-production ──▶ Vercel production ──▶ smoke test
```

| File                               | Purpose                                                                       |
| ---------------------------------- | ----------------------------------------------------------------------------- |
| `.github/workflows/ci.yml`         | **CI/CD**: checks, E2E and gated Vercel deploys                               |
| `.github/workflows/e2e-dates.yml`  | Weekly E2E run under several simulated dates                                  |
| `.github/actions/setup/action.yml` | Shared setup: Node from `.nvmrc`, cached `npm ci`, cached Playwright Chromium |
| `.github/scripts/vercel-deploy.sh` | `vercel link → pull → build → deploy --prebuilt`, used by both deploy jobs    |
| `.github/dependabot.yml`           | Weekly updates for the GitHub Actions used above                              |
| `vercel.json`                      | Disables Vercel's own Git auto-deploys, so only CI deploys                    |
| `tests/fixtures.ts`                | Playwright `test` with optional date simulation (`E2E_FAKE_NOW`)              |

## 1. Continuous integration (`ci.yml`)

Runs on every pull request to `main`, every push to `main`, and on demand
(**Actions → CI/CD → Run workflow**). New commits to a PR cancel that PR's
older run. Runs on `main` are never cancelled.

| Job (status check name)                 | Steps                                                                    | Typical time |
| --------------------------------------- | ------------------------------------------------------------------------ | ------------ |
| **Lint, typecheck, unit tests & build** | `format:check` → `typecheck` → `lint` → `test` (Vitest) → `build`        | ~3 min       |
| **End-to-end tests (Playwright + axe)** | `build` → `playwright test` (all specs, including axe WCAG 2.2 AA scans) | ~10 min      |

- The two jobs run **in parallel**.
- On failure, Playwright traces are uploaded as the `playwright-results`
  artifact (kept 7 days). Open one with `npx playwright show-trace <zip>`.
- E2E uses Playwright's own Chromium on GitHub runners
  (`PLAYWRIGHT_USE_BUNDLED_BROWSER=1`, see `playwright.config.ts`). The
  npm-packaged Chromium fallback is for restricted environments without
  browser downloads.
- The workflow token is read-only (`permissions: contents: read`).

## 2. Continuous deployment (Vercel)

Both deploy jobs `need` **both** CI jobs, so a commit that fails any check is
never deployed.

| Trigger                      | Job                            | Result                                                                                                                                                                                                                         |
| ---------------------------- | ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| PR from this repository      | **Deploy preview (Vercel)**    | Preview deployment. The PR shows a **View deployment** link through the `preview` GitHub environment.                                                                                                                          |
| PR from a fork               | (skipped)                      | Forks never receive secrets, so they are checked but not deployed.                                                                                                                                                             |
| Push to `main` (= merged PR) | **Deploy production (Vercel)** | Production deployment, then a smoke test (`/dashboard`, `/courses`, `/planner`, `/planner/calendar`, `/examinations`, `/assignments` and `/projects` must return HTTP 200). It appears in the repo's `production` environment. |

**How it deploys:** `.github/scripts/vercel-deploy.sh` runs these steps with a
pinned Vercel CLI (68.6.0):

1. `vercel link --yes --project orbos-education-2`. On the first run, this
   creates the Vercel project if it doesn't exist.
2. `vercel pull --environment preview|production`
3. `vercel build [--prod]`. The app is built **in CI from the exact commit
   that passed the checks**.
4. `vercel deploy --prebuilt [--prod]`

For production, it then resolves the public production alias
(`https://<project>.vercel.app`) through the Vercel API. That alias is used
for the environment link and the smoke test, because unique deployment URLs
sit behind Vercel's default Deployment Protection.

Production deploys never overlap and are never cancelled midway
(`concurrency: deploy-production`).

> **Verified offline:** `vercel build --prod` with the pinned CLI builds this
> Next.js 16.5 app into a valid Build Output (static pages plus functions).
> Talking to Vercel's API (link, pull, deploy) can only run once the token
> below exists.

### One-time setup (repository owner)

Until step 2 is done, the deploy jobs **skip with a notice** rather than fail,
so CI stays green.

1. **Create a Vercel token:** vercel.com → Account Settings → **Tokens** →
   _Create_, scoped to the team that should own the project. Give it a clear
   name, e.g. `github-actions-orbos-education-2`.
2. **Add it to GitHub:** repo → Settings → Secrets and variables → Actions →
   **New repository secret**, named `VERCEL_TOKEN`. Never commit it or paste it
   anywhere else.
3. _(Optional)_ If the project should live in a team other than the token's
   default, add a repository **variable** `VERCEL_SCOPE` with the team slug.
4. **Require the checks before merging** (this is what makes the gate real):
   Settings → Rules → Rulesets → _New branch ruleset_ targeting `main`. Enable
   **Require a pull request before merging** and **Require status checks to
   pass**, and add:
   - `Lint, typecheck, unit tests & build`
   - `End-to-end tests (Playwright + axe)`

   Optionally also enable **Require branches to be up to date before
   merging**. This would have caught the parallel PR #4 / PR #5 conflict
   before merge.

5. Merge to `main` (or **Run workflow** on `main`). The first production
   deploy creates the Vercel project and prints its URL in the job summary.

**Environment variables:** none are required. `NEXT_PUBLIC_APP_URL` defaults
safely, and the Supabase variables are unused. When needed, add them in the
Vercel project (Settings → Environment Variables); `vercel pull` brings them
into each build.

**Rollback:** in Vercel → Deployments, choose a previous production deployment
and use **Instant Rollback**, or revert the commit on `main` and let CI
redeploy.

## 3. Date robustness (`e2e-dates.yml`)

Sample data across the app is generated relative to the browser's "today", so
an assertion can pass on the day it was written and fail on another. This
happened: the planner calendar test assumed next month's grid never shows
today. That is false during the last partial week of most months (e.g. Dec 31
appears in January's grid), so CI would have failed on several days every
month. The fix lives in `tests/planner.spec.ts`.

`tests/fixtures.ts` exports the `test` used by every spec. When
`E2E_FAKE_NOW` is set, each page's clock starts at that moment and keeps
ticking (so timers still work). Without it, nothing changes. An invalid value
fails fast.

The workflow runs **every Monday at 02:30 UTC** and on demand, using the full
E2E suite once per date:

| Simulated date | Why                                                  |
| -------------- | ---------------------------------------------------- |
| Sun 2027-01-03 | Week end (Monday-first weeks)                        |
| Mon 2027-03-01 | Week and month start, right after February           |
| Thu 2026-12-31 | Month and year end; next month's grid contains today |
| Tue 2028-02-29 | Leap day                                             |

Run locally: `E2E_FAKE_NOW=2026-12-31T10:00:00 npx playwright test`

**Verified locally before adding the workflow:**

- **Full suite (56 tests):** passed for Mon 2027-03-01 and Tue 2028-02-29.
- **Planner and examination suites:** passed for Sun 2027-01-03, Wed
  2027-02-17 and (after the fix) Thu 2026-12-31.
- **After merging Assignments & Projects (PR #8):**
  - The full suite of 72 tests passes on the real date.
  - The assignment and planner suites (26 tests) pass at all four dates in
    the table.

## 4. Running the same checks locally

```bash
npm ci
npm run format:check && npm run verify              # = the "checks" job
PLAYWRIGHT_USE_BUNDLED_BROWSER=1 npx playwright install --with-deps chromium
PLAYWRIGHT_USE_BUNDLED_BROWSER=1 npm run test:e2e   # = the "e2e" job
```

Without `PLAYWRIGHT_USE_BUNDLED_BROWSER=1`, Playwright uses the npm-packaged
Chromium (no browser download needed).

## 5. Limitations

- Preview deployments are behind Vercel sign-in by default (Deployment
  Protection). Turn this off per project in Vercel if public previews are
  wanted.
- The production smoke test checks HTTP 200 on key routes. It doesn't rerun
  the E2E suite against production. Because all state is in memory and
  per-browser, the CI E2E run on the same commit is the meaningful check.
- Status checks are only enforced once the ruleset in setup step 4 exists.
  The workflows alone report but cannot block merges.
