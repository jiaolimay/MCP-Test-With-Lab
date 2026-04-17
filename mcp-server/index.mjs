/**
 * Minimal Streamable HTTP MCP server for local MCPLab runs (no OAuth).
 * Pattern follows @modelcontextprotocol/sdk examples (simpleStatelessStreamableHttp).
 */
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { createMcpExpressApp } from "@modelcontextprotocol/sdk/server/express.js";
import * as z from "zod";

const PORT = Number(process.env.MCP_PORT || "3847");

function createServer() {
  const server = new McpServer(
    { name: "mcp-test-with-lab", version: "1.0.0" },
    { capabilities: {} }
  );

  server.registerTool(
    "lab_add",
    {
      description:
        "Add two integers and return the sum as text. Use this when the user asks for addition.",
      inputSchema: {
        a: z.number().describe("First integer"),
        b: z.number().describe("Second integer"),
      },
    },
    async ({ a, b }) => ({
      content: [{ type: "text", text: String(a + b) }],
    })
  );

  return server;
}

const app = createMcpExpressApp();

app.post("/mcp", async (req, res) => {
  const server = createServer();
  try {
    const transport = new StreamableHTTPServerTransport({
      sessionIdGenerator: undefined,
    });
    await server.connect(transport);
    await transport.handleRequest(req, res, req.body);
    res.on("close", () => {
      transport.close();
      server.close();
    });
  } catch (error) {
    console.error("MCP request error:", error);
    if (!res.headersSent) {
      res.status(500).json({
        jsonrpc: "2.0",
        error: { code: -32603, message: "Internal server error" },
        id: null,
      });
    }
  }
});

app.get("/mcp", (_req, res) => {
  res.writeHead(405).end(
    JSON.stringify({
      jsonrpc: "2.0",
      error: { code: -32000, message: "Method not allowed." },
      id: null,
    })
  );
});

app.listen(PORT, "127.0.0.1", (err) => {
  if (err) {
    console.error(err);
    process.exit(1);
  }
  console.log(
    `MCP Test With Lab — Streamable HTTP at http://127.0.0.1:${PORT}/mcp`
  );
});

process.on("SIGINT", () => process.exit(0));
