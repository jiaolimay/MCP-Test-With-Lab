#!/usr/bin/env node
/**
 * Replaces date placeholders in eval YAML before mcplab run (entire file: agents.system, prompts, etc.).
 * Placeholders: {{MCPLAB_TODAY}} (YYYY-MM-DD, local calendar), {{MCPLAB_TODAY_LONG}} (e.g. Tuesday, April 21, 2026).
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";

const inputPath = resolve(process.argv[2] ?? "eval.yaml");
const outputPath = resolve(process.argv[3] ?? "mcplab/eval.resolved.yaml");

const now = new Date();
const iso = formatLocalIsoDate(now);
const long = now.toLocaleDateString("en-US", {
  weekday: "long",
  year: "numeric",
  month: "long",
  day: "numeric",
});

let text = readFileSync(inputPath, "utf8");
text = text.replaceAll("{{MCPLAB_TODAY}}", iso);
text = text.replaceAll("{{MCPLAB_TODAY_LONG}}", long);

mkdirSync(dirname(outputPath), { recursive: true });
writeFileSync(outputPath, text, "utf8");
console.log(`Wrote ${outputPath} (today=${iso})`);

function formatLocalIsoDate(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}
