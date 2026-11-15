<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Project scope

- Keep the project focused on a clean website structure with no unnecessary code or wording.
- The local SQLite database is intentional during development; do not migrate or redesign it for production stability yet.
- Do not add deployment configuration or deploy the project yet.
- Defer dark mode until the UI implementation phase.
- After each debugging pass, review and rebuild three times before continuing.
