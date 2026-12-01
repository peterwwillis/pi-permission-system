# Fork: prompt-surface seam

This directory is a standalone copy of `@gotgenes/pi-permission-system` that
adds one thing the published package does not have yet: a registered **prompt
surface**, so another extension can show the permission ask somewhere the
terminal is not and answer it there.

## Provenance

- Base: `gotgenes/pi-packages`, `main` at `8cdaf33` (= release 46.1.0,
  2026-11-28).
- Change: commit `cd056fc` in the upstream checkout, branch `feat/prompt-surface`,
  exported with `git archive` rather than copied from a dirty tree.

The upstream workspace needs `pnpm install` at its root for `pnpm run
check|lint|test`; the checks were run there (6799 tests, biome/eslint/rumdl,
`tsc --noEmit`) before this copy was made. This directory carries runtime
dependencies only, so it can be loaded by Pi as an extension.

## What it adds

- `PermissionsService.registerPromptSurface(name, surface)`.
- `src/authority/prompt-surface.ts`: `PromptSurface` (`present(view, signal)`),
  the view (title, fallback-rendered message, request facts, answers by dialog
  action id, optional scope choice), the answer reading through the dialog's own
  decision builders, and the registry.
- `promptSurface` config key (single name; absent means the inline dialog).
- `decidedBy: { kind: "user", via: "surface", surface: <name> }`.
- Fail-safe: a surface that throws, withdraws, or answers something not offered
  falls through to the inline dialog; a vacant name is logged once.

## Local differences from the package

- `tsconfig.json` extends a vendored `tsconfig.base.json`, because this copy has
  no workspace root above it.
- `node_modules/` is installed here (runtime dependencies only) and gitignored.

Keep this file updated if the fork is rebased onto a newer upstream release.