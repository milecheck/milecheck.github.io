#!/usr/bin/env node
// signup-note.mjs: the note under the Highway Report signup box (Leah, 2026-12-31).
// Three lines: how often, what we do with the email, the privacy link. It does not say "we don't
// collect data", because the form keeps the email address. Exact match only, safe to run twice.
//   node scripts/signup-note.mjs        (--dry lists the count)
import { readFileSync, writeFileSync } from "node:fs";
import { execSync } from "node:child_process";
const OLD = 'One email a month. Every issue has an unsubscribe link. <a href="/milecheck-privacy/" style="color:#0f6b3f">How we use your email</a></div>';
export const NOTE = 'One email a month. Unsubscribe any time.<br>We use your email only to send the newsletter and never sell it.<br><a href="/milecheck-privacy/" style="color:#0f6b3f;display:inline-block;padding:12px 8px">How we use your email</a></div>';
const files = execSync("git grep -lF 'How we use your email' -- '*.html' 'scripts/add-signup-band.mjs' || true", { encoding: "utf8" }).trim().split("\n").filter(Boolean);
let changed = 0; const odd = [];
for (const f of files) {
  const s = readFileSync(f, "utf8"), n = s.split(OLD).length - 1;
  if (n) { if (!process.argv.includes("--dry")) writeFileSync(f, s.split(OLD).join(NOTE)); changed++; }
  else if (!s.includes(NOTE)) odd.push(f);
}
console.log(`signup note: ${changed} changed, ${files.length - changed - odd.length} already done`, odd.length ? `other wording: ${odd.join(", ")}` : "");
