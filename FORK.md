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

## What this branch adds

- `{session_id}` in any path pattern, expanded to the running session's id when
  that session's ruleset is composed (`src/policy/session-token.ts`,
  `PermissionManager.configureForSession`). Only an id-shaped value is
  substituted, and an absent id leaves the token inert, so the failure mode is
  an extra prompt.
- `$PI_SESSION_ID` as a resolvable variable in the bash path projection, beside
  `$HOME` and `$PWD` (`ShellVariables`, fed from `BashParseOptions.sessionId`),
  so a session-scoped pattern can actually match the command that names it.
- `scripts/check-session-scope.mjs` — this branch's own check. The fork carries
  runtime dependencies only (no vitest), so this drives the real sources through
  jiti: the token, the composed policy decisions, and the bash projection of
  `$PI_SESSION_ID`. `node scripts/check-session-scope.mjs` from the fork root.

## Local differences from the package

- `tsconfig.json` extends a vendored `tsconfig.base.json`, because this copy has
  no workspace root above it.
- The workspace-only dev dependencies and their scripts are dropped;
  `pnpm-lock.yaml` pins the runtime install. The checks ran in the upstream
  checkout (6799 tests, biome/eslint/rumdl, `tsc --noEmit`) before the export.
- `node_modules/` is installed here (runtime dependencies only) and gitignored.

Keep this file updated if the fork is rebased onto a newer upstream release.