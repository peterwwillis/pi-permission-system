#!/usr/bin/env node
// check-session-scope.mjs -- verify the session-scoped policy seam.
//
// The fork carries runtime dependencies only (no vitest), so the upstream suite
// cannot run from this checkout. This script exercises the seam end to end
// against the real sources instead: the `{session_id}` pattern token through
// PermissionManager, and `$PI_SESSION_ID` through the bash path projection.
//
// Usage: node scripts/check-session-scope.mjs      (from the fork root)

import { createRequire } from "node:module";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..");

// jiti ships with Pi, not with this package; fall back to the local one.
const require = createRequire(join(homedir(), ".pi", "agent", "npm", "node_modules", "jiti", "lib", "jiti.mjs"));
const jitiPath = process.env.PI_JITI ?? require.resolve("jiti");
const { createJiti } = await import(pathToFileURL(jitiPath).href);
const jiti = createJiti(import.meta.url);

const { expandSessionToken } = await jiti.import(join(root, "src/policy/session-token.ts"));
const { PermissionManager } = await jiti.import(join(root, "src/policy/permission-manager.ts"));
const { evaluate } = await jiti.import(join(root, "src/policy/rule.ts"));
const { posixPathFlavor } = await jiti.import(join(root, "src/path/path-flavor.ts"));
const { BashProgram } = await jiti.import(join(root, "src/access-intent/bash/program.ts"));
const { PathNormalizer } = await jiti.import(join(root, "src/path/path-normalizer.ts"));

const ME = "c8467383-907d-484a-9252-16564ee2139f";
const OTHER = "11111111-2222-3333-4444-555555555555";
const HOME = homedir();
const CWD = "/home/peterw/git/PERSONAL/misc-tasks";

let failures = 0;
function check(label, actual, expected) {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  if (!ok) failures += 1;
  console.log(`${ok ? "ok  " : "FAIL"}  ${label}` + (ok ? "" : `\n        got ${JSON.stringify(actual)}\n        want ${JSON.stringify(expected)}`));
}

// ── 1. the token itself ────────────────────────────────────────────────────
console.log("\n{session_id} expansion");
check("expands an id-shaped id", expandSessionToken("~/x/{session_id}/*", ME), `~/x/${ME}/*`);
check("leaves a pattern without the token", expandSessionToken("~/x/*", ME), "~/x/*");
check("inert without an id", expandSessionToken("~/x/{session_id}/*", null), "~/x/{session_id}/*");
check("refuses a wildcard id", expandSessionToken("~/x/{session_id}/*", "*"), "~/x/{session_id}/*");
check("refuses a traversal id", expandSessionToken("~/x/{session_id}/*", "../.."), "~/x/{session_id}/*");

// ── 2. policy resolution ───────────────────────────────────────────────────
const strict = {
  "*": "allow",
  external_directory_read: { "*": "allow" },
  external_directory_write: {
    "*": "ask",
    "~/.cache/tmp/pi/{session_id}": "allow",
    "~/.cache/tmp/pi/{session_id}/*": "allow",
  },
};

function managerFor(permission) {
  const scopes = [{ name: "global", config: { permission }, floorsWhenInvalid: false }];
  return new PermissionManager({
    policyLoader: {
      loadScopes: () => scopes,
      getConfiguredMcpServerNames: () => [],
      getCacheStamp: () => "stub",
      getResolvedPolicyPaths: () => [],
    },
  });
}

const RANK = { allow: 1, ask: 2, deny: 3 };
function decide(manager, path) {
  const rules = manager.getComposedConfigRules();
  let worst = "allow";
  for (const surface of ["external_directory_read", "external_directory_write"]) {
    const rule = evaluate(surface, path, rules, posixPathFlavor, "allow");
    if (RANK[rule.action] > RANK[worst]) worst = rule.action;
  }
  return worst;
}

console.log("\npolicy decisions");
const manager = managerFor(strict);
manager.configureForSession(ME);
const own = `${HOME}/.cache/tmp/pi/${ME}`;
check("own dir entry", decide(manager, own), "allow");
check("own dir child", decide(manager, `${own}/a.txt`), "allow");
check("own dir nested", decide(manager, `${own}/a/b/c.log`), "allow");
check("sibling session", decide(manager, `${HOME}/.cache/tmp/pi/${OTHER}/x`), "ask");
check("legacy dir", decide(manager, `${HOME}/.cache/tmp/legacy/x`), "ask");
check("~/.cache/tmp itself", decide(manager, `${HOME}/.cache/tmp`), "ask");

const idle = managerFor(strict);
idle.configureForSession(null);
check("no session id is fail-closed", decide(idle, `${own}/a.txt`), "ask");

manager.configureForSession(ME);
check(
  "composed rules show the expanded pattern",
  manager
    .getComposedConfigRules()
    .filter((rule) => rule.pattern.includes(".cache/tmp/pi/"))
    .map((rule) => rule.pattern),
  [`~/.cache/tmp/pi/${ME}`, `~/.cache/tmp/pi/${ME}/*`],
);

// ── 3. bash projection of $PI_SESSION_ID ───────────────────────────────────
console.log("\n$PI_SESSION_ID projection");
const normalizer = new PathNormalizer(posixPathFlavor, CWD);

async function projected(command, sessionId) {
  const program = await BashProgram.parse(command, normalizer, { sessionId });
  if (program === null) return "parser-unavailable";
  const values = program.pathRuleCandidates().flatMap((c) => c.path.matchValues());
  return values.some((value) => value.includes(".cache/tmp/pi/")) ? values.find((v) => v.includes(".cache/tmp/pi/")) : values[0];
}

const cmd = 'echo x > "$HOME/.cache/tmp/pi/$PI_SESSION_ID/a.txt"';
check("resolves to the session dir", await projected(cmd, ME), `${own}/a.txt`);
check("stays literal without an id", await projected(cmd, null), `${HOME}/.cache/tmp/pi/$PI_SESSION_ID/a.txt`);
check(
  "a rebound id is unresolvable",
  await projected(`PI_SESSION_ID=${OTHER}; echo x > "$HOME/.cache/tmp/pi/$PI_SESSION_ID/a.txt"`, ME),
  `${HOME}/.cache/tmp/pi/$PI_SESSION_ID/a.txt`,
);
check(
  "an alias is not projected at all (documented residual)",
  await projected('T="$HOME/.cache/tmp/pi/$PI_SESSION_ID"; echo x > "$T/a.txt"', ME),
  `${CWD}/$T/a.txt`,
);

console.log(failures === 0 ? "\nALL CHECKS PASSED" : `\n${failures} CHECK(S) FAILED`);
process.exitCode = failures === 0 ? 0 : 1;