# orbos-education-2

## Orb Education · Phase 01

A responsive, frontend-only education dashboard with a unified overview of courses, academic planning, examination preparation, and assignments.

**This is an illustrative preview.** Alex Morgan, courses, activity, and performance values are sample data. No account is signed in and no academic information is saved. There is no backend, Supabase, or AI integration.

### Run locally

Requires Node.js 22.15+ (verified with 22.22.3) and npm.

```sh
npm ci
npm run dev
```

Open the Vite address and visit `/dashboard`. The dev server binds to `0.0.0.0` and accepts Arena's `.e2b.app` preview hosts.

### Check and build

```sh
npm run typecheck
npm run lint
npm test
npm run format:check
npm run build
npm run test:e2e
npm audit
```

`test:e2e` builds first, then starts Vite preview on port 4173 and runs Chromium against the production assets. Tests use the npm-distributed browser and temporarily extract its Linux libraries where necessary. With a standard Playwright browser installation, use `PLAYWRIGHT_USE_BUNDLED_BROWSER=1 npm run test:e2e` instead.

Use `npm run format` to format sources. `npm run preview` serves `dist/` for local production-build review, not production hosting.

### Prepared routes

- `/dashboard`: complete seven-section dashboard.
- `/courses` and `/courses/:courseId`: upcoming course workspace and sample-course destinations.
- `/planner`, `/examinations`, `/assignments`, `/assistant`, `/settings`: clearly identified future-module states.
- `/`: redirects to the dashboard. Unknown routes show a return path.

Static hosting must rewrite non-asset routes to `index.html`. No environment variables or credentials are needed.

### Documentation

- [Dashboard architecture](docs/architecture/dashboard-architecture.md)
- [Phase 01 development report](docs/development-reports/phase-01-report.md)
- [Desktop screenshot](docs/screenshots/dashboard-1440.png)
- [Mobile screenshot](docs/screenshots/dashboard-390.png)

The initial repository contained only this README; no Phase 00 report or application foundation was present. This is documented in the audit rather than represented as completed prior work. Phase 02 has not been started.
