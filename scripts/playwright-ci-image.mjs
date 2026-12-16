#!/usr/bin/env node
/**
 * Emit the Microsoft Playwright CI container image for the locked
 * `@playwright/test` version. CI jobs pull browsers from this image; a
 * hardcoded tag drifts when Dependabot bumps Playwright alone.
 *
 * Usage:
 *   node scripts/playwright-ci-image.mjs
 *   node scripts/playwright-ci-image.mjs --self-test
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const DISTRO = "noble";
const root = join(dirname(fileURLToPath(import.meta.url)), "..");

/** @param {string} lockText */
export function playwrightVersionFromLock(lockText) {
  const match =
    /importers:\n\n {2}\.:\n[\s\S]*?\n {6}'@playwright\/test':\n {8}specifier: [^\n]+\n {8}version: (?<version>[^\n]+)/u.exec(
      lockText
    );
  if (!match?.groups?.version) {
    throw new Error("pnpm-lock.yaml: root importer @playwright/test version not found");
  }
  return match.groups.version.trim();
}

/** @param {string} version */
export function playwrightCiImage(version) {
  if (!/^\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.-]+)?$/u.test(version)) {
    throw new Error(`unexpected Playwright version: ${version}`);
  }
  return `mcr.microsoft.com/playwright:v${version}-${DISTRO}`;
}

function selfTest() {
  const fixture = `lockfileVersion: '9.0'\n\nimporters:\n\n  .:\n    devDependencies:\n      '@playwright/test':\n        specifier: ^1.65.1\n        version: 1.65.1\n      vitest:\n        specifier: ^5.0.0\n        version: 5.0.0\n`;
  const version = playwrightVersionFromLock(fixture);
  const image = playwrightCiImage(version);
  if (image !== "mcr.microsoft.com/playwright:v1.65.1-noble") {
    throw new Error(`self-test got ${image}`);
  }
  console.log("ok playwright-ci-image self-test");
}

function main() {
  if (process.argv.includes("--self-test")) {
    selfTest();
    return;
  }
  const lockText = readFileSync(join(root, "pnpm-lock.yaml"), "utf8");
  console.log(playwrightCiImage(playwrightVersionFromLock(lockText)));
}

main();
