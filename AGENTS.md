<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Orb Education — project rules for contributors and agents

- Read `docs/architecture/overview.md` and `docs/architecture/folder-structure.md` before changing structure.
- Feature code lives in `src/features/<feature>`; import other features only via `@/features/<feature>` (ESLint-enforced).
- Use semantic design tokens (`bg-background`, `text-muted-foreground`, `text-domain-exams`, …) — never raw palette colors. See `docs/architecture/design-system.md`.
- Validate all external input (forms, env, server actions, DB rows) with Zod.
- Add dependencies only with a documented reason in the phase report.
- Run `npm run verify` (typecheck → lint → test → build) before committing.
