#!/usr/bin/env node
// Writes into every built page the list of inline scripts that page may run.
//
// A prerendered page carries inline scripts: the theme boot script and the
// router's hydration data, which differs from page to page and from build to
// build. The Content-Security-Policy header in vercel.json is the same for
// every response, so it cannot list their hashes. Each page lists its own, in a
// <meta http-equiv="Content-Security-Policy"> at the top of its <head>.
//
// A browser enforces the header and the meta together, and a script has to pass
// both. The header allows inline scripts in general; the meta narrows that to
// the hashes found here. An inline script that is not in the built file does
// not run.
//
// Runs as the last step of the demo's build: node scripts/csp-meta.mjs [dir]
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";

const root = new URL("..", import.meta.url).pathname;
const dir = join(root, process.argv[2] ?? "apps/demo/dist/client");

const SCRIPT = /<script(?<attributes>[^>]*)>(?<body>[\s\S]*?)<\/script>/gu;
const TYPE = /\stype=["']?(?<type>[^"'\s>]+)/u;
const HEAD = /<head[^>]*>/u;
const OLD_META = /<meta http-equiv="Content-Security-Policy"[^>]*>/gu;

/** Data blocks such as JSON-LD are not run, so the policy does not apply to them. */
const runs = (attributes) => {
  const type = TYPE.exec(attributes)?.groups?.type;
  return type === undefined || type === "module" || type === "text/javascript";
};

const hashesOf = (html) => {
  const hashes = new Set();
  for (const { groups } of html.matchAll(SCRIPT)) {
    const inline = !/\ssrc=/u.test(groups.attributes) && groups.body !== "";
    if (inline && runs(groups.attributes)) {
      hashes.add(`'sha256-${createHash("sha256").update(groups.body).digest("base64")}'`);
    }
  }
  return [...hashes];
};

const pages = readdirSync(dir, { recursive: true })
  .filter((file) => file.endsWith(".html"))
  .sort();

if (pages.length === 0) {
  throw new Error(`csp-meta: no HTML files in ${relative(root, dir)}. Build the demo first.`);
}

for (const page of pages) {
  const path = join(dir, page);
  const html = readFileSync(path, "utf8").replaceAll(OLD_META, "");
  const head = HEAD.exec(html);
  if (!head) {
    throw new Error(`csp-meta: ${page} has no <head>`);
  }
  const hashes = hashesOf(html);
  const policy = ["script-src 'self'", ...hashes, "'wasm-unsafe-eval'"].join(" ");
  const meta = `<meta http-equiv="Content-Security-Policy" content="${policy}">`;
  const at = head.index + head[0].length;
  writeFileSync(path, html.slice(0, at) + meta + html.slice(at));
  console.log(`csp-meta: ${page}: ${hashes.length} inline script(s)`);
}
