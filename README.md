# MCP Test With Lab

A minimal **[MCPLab](https://mcplab.inspectr.dev/)** project that uses [Inspectr MCPLab](https://mcplab.inspectr.dev/) to **evaluate MCP-backed agents**: required tool calls, `response_assertions` on the model’s final text, and HTML / JSON artifacts under `mcplab/results/evaluation-runs/`.

The default [`eval.yaml`](eval.yaml) points at a **local** Streamable HTTP MCP server ([`mcp-server/index.mjs`](mcp-server/index.mjs)) that exposes **`get_weather`** (powered by [Open-Meteo](https://open-meteo.com/), no API key). Scenarios ask an **OpenAI** agent (`gpt-4.1-nano`) to fetch weather for Sydney and Paris.

## Why a local weather MCP?

- **No OAuth or third-party MCP credentials** — run everything on your machine.
- **Stable evals** — `get_weather` is deterministic enough for MCPLab tool and response checks.
- **Free weather data** — Open-Meteo geocoding + forecast APIs need no signup.

## Requirements

- **Node.js** ≥ 20 (see [`.nvmrc`](.nvmrc))
- An API key for the **LLM provider configured on the agent** in `eval.yaml` (today: **OpenAI** → `OPENAI_API_KEY`)

## Quick start

```bash
git clone https://github.com/<your-org>/MCP-Test-With-Lab.git
cd MCP-Test-With-Lab
npm ci
cp .env.example .env
# Set OPENAI_API_KEY for the default agent, or change eval.yaml and use Anthropic / Azure keys instead.
```

Start the local weather MCP server (default port `3847`, override with `MCP_PORT`):

```bash
npm run mcp
```

In another terminal, run MCPLab with secrets from `.env`:

```bash
npm run eval:dotenv
```

Open the latest HTML report:

```bash
open "mcplab/results/evaluation-runs/$(ls -t mcplab/results/evaluation-runs | head -1)/report.html"
```

### Strict mode (recommended for CI)

`mcplab run` can still exit **0** when scenarios fail. Use:

```bash
npm run eval:check
```

This injects dates, runs MCPLab, then runs [`scripts/assert-mcplab-pass.mjs`](scripts/assert-mcplab-pass.mjs) so the process fails unless `summary.pass_rate === 100`.

## Date placeholders (relative prompts)

MCPLab does not expand environment variables inside scenario text. This repo runs [`scripts/inject-eval-date.mjs`](scripts/inject-eval-date.mjs) **before** each eval to rewrite placeholders anywhere in `eval.yaml` (for example in `agents[].system`):

| Placeholder | Replaced with |
|-------------|----------------|
| `{{MCPLAB_TODAY}}` | Local calendar date `YYYY-MM-DD` |
| `{{MCPLAB_TODAY_LONG}}` | Long English date (e.g. Tuesday, April 21, 2026) |

Output is written to **`mcplab/eval.resolved.yaml`** (gitignored). **Do not** run `mcplab run -c eval.yaml` directly if your prompts still contain placeholders; use the `npm run eval*` scripts.

**Do not** put those `{{...}}` literals in YAML comments in `eval.yaml`, or the injector will rewrite them too.

## Where to see token usage

`results.json` and `report.html` do not summarize tokens. Per-run details are in **`trace.jsonl`**: each `type: "scenario_run"` record includes `messages`; assistant entries may include `usage` (`input_tokens`, `output_tokens`, `total_tokens`) per model round. Sum those objects if you need totals for a scenario.

## Configuration

| File | Purpose |
|------|---------|
| [`eval.yaml`](eval.yaml) | MCPLab eval: `agents`, `servers`, `scenarios` (with `servers`, `prompt`, `eval`), `run_defaults.selected_agents`. |
| `mcplab/eval.resolved.yaml` | Generated on each run by `inject-eval-date.mjs` (gitignored; not in the repo tree until you run eval). |
| [`scripts/inject-eval-date.mjs`](scripts/inject-eval-date.mjs) | Injects `{{MCPLAB_TODAY}}` / `{{MCPLAB_TODAY_LONG}}` into the resolved config. |
| [`scripts/assert-mcplab-pass.mjs`](scripts/assert-mcplab-pass.mjs) | Fails the shell job when the latest run’s `pass_rate !== 100`. |
| [`mcp-server/index.mjs`](mcp-server/index.mjs) | Local MCP: `get_weather` (Open-Meteo). Port via `MCP_PORT` (default `3847`). |
| [`.env.example`](.env.example) | API key template (do not commit real secrets). |

MCPLab reads provider keys from the environment (see [@inspectr/mcplab](https://www.npmjs.com/package/@inspectr/mcplab) and the [configuration docs](https://mcplab.inspectr.dev/docs/cli/configuration)), for example:

- **OpenAI**: `OPENAI_API_KEY`
- **Anthropic**: `ANTHROPIC_API_KEY`
- **Azure OpenAI**: `AZURE_OPENAI_ENDPOINT`, `AZURE_OPENAI_API_KEY`, `AZURE_OPENAI_DEPLOYMENT`, etc.

## GitHub Actions

[`.github/workflows/mcplab.yml`](.github/workflows/mcplab.yml) runs `npm ci`, starts `npm run mcp` in the background, then `npm run eval:check`.

Add a repository **Actions** secret **`OPENAI_API_KEY`** (matching the default agent in `eval.yaml`). Fork PRs cannot read repository secrets by default; that is expected.

## Common commands

| Command | Description |
|---------|-------------|
| `npm run mcp` | Start the local weather MCP server |
| `npm run eval` | Inject dates → `mcplab run` (env vars must already be set) |
| `npm run eval:dotenv` | Inject dates → `mcplab run` with `dotenv-cli` loading `.env` |
| `npm run eval:check` | Same as `eval`, then assert 100% pass rate |
| `npm run eval:scenario -- <scenario-id>` | Run a single scenario (example: `npm run eval:scenario -- weather-sydney`) |
| `npm run mcplab:help` | MCPLab CLI help |

## Links

- [MCPLab](https://mcplab.inspectr.dev/)
- [MCPLab CLI configuration](https://mcplab.inspectr.dev/docs/cli/configuration)
- [Model Context Protocol](https://modelcontextprotocol.io/)
- [Open-Meteo](https://open-meteo.com/)

## License

[MIT](LICENSE)
