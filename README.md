# MCP Test With Lab

使用 [Inspectr MCPLab](https://mcplab.inspectr.dev/) 对 **MCP Server** 做自动化评测：校验模型是否按预期调用工具、断言最终回复内容，并生成 HTML / JSON 报告。

English: this repo is a minimal **[MCPLab](https://mcplab.inspectr.dev/)** project—run a local Streamable HTTP MCP server, define scenarios in `eval.yaml`, and gate CI on a 100% pass rate.

## 为什么自带一个「免费」MCP？

- **公网官方示例** [example-server.modelcontextprotocol.io](https://example-server.modelcontextprotocol.io/)（对应仓库 [modelcontextprotocol/example-remote-server](https://github.com/modelcontextprotocol/example-remote-server)）通常需要 **OAuth**，不适合作为零配置评测端点。
- 本仓库在 [`mcp-server/index.mjs`](mcp-server/index.mjs) 内实现了一个 **无鉴权**、基于官方 `@modelcontextprotocol/sdk` 的 **Streamable HTTP** 服务，并暴露工具 `lab_add`，便于本地与 CI 稳定复现。

若你希望测试完整 OAuth 与规范特性，可在本地按官方文档运行 `example-remote-server`（`npm run dev:internal`），再把 `eval.yaml` 里 `mcp_servers` 的 `url` 改为你的 `http://127.0.0.1:3232/mcp`。

## 环境要求

- **Node.js** ≥ 20（见 [`.nvmrc`](.nvmrc)）
- 任一评测用 LLM 提供商的 API Key（默认场景使用 **Anthropic Claude**，见下）

## 快速开始

```bash
git clone https://github.com/<your-org>/MCP-Test-With-Lab.git
cd MCP-Test-With-Lab
npm ci
cp .env.example .env
# 编辑 .env，填入 ANTHROPIC_API_KEY（或改用 OpenAI / Azure，并同步修改 eval.yaml 中的 agent）
```

**终端 1** — 启动本地 MCP（默认 `http://127.0.0.1:3847/mcp`）：

```bash
npm run mcp
```

**终端 2** — 运行 MCPLab（从 `.env` 加载密钥）：

```bash
npm run eval:dotenv
```

查看报告目录（每次运行会新建子目录）：

```bash
open mcplab/results/evaluation-runs/$(ls -t mcplab/results/evaluation-runs | head -1)/report.html
```

### 严格模式（CI 推荐）

`mcplab run` 在场景失败时仍可能以 **0** 退出；本仓库提供：

```bash
npm run eval:check
```

等价于「先 `mcplab run`，再校验 `summary.pass_rate === 100`」。

## 配置说明

| 文件 | 作用 |
|------|------|
| [`eval.yaml`](eval.yaml) | MCPLab 评测：`agents`、`scenarios[].mcp_servers`、`run_defaults.selected_agents`、`eval` 断言。 |
| [`mcp-server/index.mjs`](mcp-server/index.mjs) | 极简 MCP：工具 `lab_add`。端口由 `MCP_PORT` 控制（默认 `3847`）。 |
| [`.env.example`](.env.example) | API Key 模板（勿提交真实密钥）。 |

MCPLab 会从环境变量读取密钥（与 [@inspectr/mcplab 文档](https://www.npmjs.com/package/@inspectr/mcplab) 一致），例如：

- **Anthropic**：`ANTHROPIC_API_KEY`
- **OpenAI**：`OPENAI_API_KEY`
- **Azure OpenAI**：`AZURE_OPENAI_ENDPOINT`、`AZURE_OPENAI_API_KEY`、`AZURE_OPENAI_DEPLOYMENT` 等

## GitHub Actions

工作流 [.github/workflows/mcplab.yml](.github/workflows/mcplab.yml) 会：

1. `npm ci`
2. 后台启动 `npm run mcp`，等待数秒
3. `npm run eval:check`（需要 100% 通过）

在仓库 **Settings → Secrets and variables → Actions** 中添加 **`ANTHROPIC_API_KEY`**（或与 `eval.yaml` 中 agent 匹配的提供商密钥）。来自 fork 的 PR 默认无法读取仓库密钥，这是预期行为。

## 常用命令

| 命令 | 说明 |
|------|------|
| `npm run mcp` | 启动本地 MCP |
| `npm run eval` | 运行 MCPLab（需已导出环境变量或自行加载 `.env`） |
| `npm run eval:dotenv` | 使用 `dotenv-cli` 从 `.env` 加载后运行 |
| `npm run eval:check` | 运行评测并断言全部通过 |
| `npm run mcplab:help` | MCPLab CLI 帮助 |

## 相关链接

- [MCPLab 官网](https://mcplab.inspectr.dev/)
- [MCPLab 配置说明](https://mcplab.inspectr.dev/docs/cli/configuration)
- [Model Context Protocol](https://modelcontextprotocol.io/)

## 许可证

[MIT](LICENSE)
