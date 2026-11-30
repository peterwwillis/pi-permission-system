# Fork: standalone copy of @gotgenes/pi-permission-system

This directory is a standalone copy of `@gotgenes/pi-permission-system`, kept so
Pi can load it as a path package and so each unpublished change can be reviewed
as a branch of its own.

## Provenance

- Base: `gotgenes/pi-packages`, `main` at `8cdaf33` (= release 46.1.0,
  2026-11-28), exported with `git archive` rather than copied from a dirty tree.

## Branches

`main` is the base and carries no unpublished change. Each change is one branch
off it, so its diff is the change and nothing else:

| branch | what it adds |
| --- | --- |
| `feat/prompt-surface` | a registered prompt surface, so another extension can show the permission ask somewhere the terminal is not and answer it there (upstream `cd056fc`, branch `feat/prompt-surface`), plus the config-merge fix it needs to be reachable at all |
| `feat/session-patterns` | `{session_id}` in any path pattern, expanded per session, and `$PI_SESSION_ID` as a bash path projection variable |

## Local differences from the package

- `tsconfig.json` extends a vendored `tsconfig.base.json`, because this copy has
  no workspace root above it.
- The workspace-only dev dependencies and their scripts are dropped;
  `pnpm-lock.yaml` pins the runtime install. The checks ran in the upstream
  checkout (6799 tests, biome/eslint/rumdl, `tsc --noEmit`) before the export.
- `node_modules/` is installed here (runtime dependencies only) and gitignored.

Keep this file updated if the fork is rebased onto a newer upstream release.