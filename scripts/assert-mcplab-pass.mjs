#!/usr/bin/env node
/**
 * MCPLab `run` exits 0 even when scenarios fail; use this after a run to fail CI
 * when summary.pass_rate !== 100.
 */
import { readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join } from "node:path";

function latestRunResultsPath() {
  const base = join(process.cwd(), "mcplab/results/evaluation-runs");
  const dirs = readdirSync(base, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name);
  if (dirs.length === 0) {
    throw new Error(`No run directories under ${base}`);
  }
  dirs.sort((a, b) => {
    const ta = statSync(join(base, a)).mtimeMs;
    const tb = statSync(join(base, b)).mtimeMs;
    return tb - ta;
  });
  return join(base, dirs[0], "results.json");
}

const arg = process.argv[2];
const resultsPath = arg
  ? arg.endsWith("results.json")
    ? arg
    : join(arg, "results.json")
  : latestRunResultsPath();

const results = JSON.parse(readFileSync(resultsPath, "utf8"));
const rate = results.summary?.pass_rate;
if (rate !== 100) {
  console.error(
    `MCPLab pass_rate is ${rate} (expected 100). Report: ${join(dirname(resultsPath), "report.html")}`
  );
  process.exit(1);
}
console.log(`MCPLab OK (100% pass): ${resultsPath}`);
