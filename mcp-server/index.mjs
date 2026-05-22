/**
 * Local Streamable HTTP MCP server for MCPLab (no OAuth).
 * Exposes get_weather via Open-Meteo (no API key).
 */
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { createMcpExpressApp } from "@modelcontextprotocol/sdk/server/express.js";
import * as z from "zod";

const PORT = Number(process.env.MCP_PORT || "3847");

const WMO_WEATHER = {
  0: "clear sky",
  1: "mainly clear",
  2: "partly cloudy",
  3: "overcast",
  45: "fog",
  48: "depositing rime fog",
  51: "light drizzle",
  53: "moderate drizzle",
  55: "dense drizzle",
  61: "slight rain",
  63: "moderate rain",
  65: "heavy rain",
  71: "slight snow",
  73: "moderate snow",
  75: "heavy snow",
  80: "slight rain showers",
  81: "moderate rain showers",
  82: "violent rain showers",
  95: "thunderstorm",
};

async function geocode(location) {
  const url = new URL("https://geocoding-api.open-meteo.com/v1/search");
  url.searchParams.set("name", location);
  url.searchParams.set("count", "1");
  url.searchParams.set("language", "en");
  url.searchParams.set("format", "json");

  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Geocoding failed (${res.status})`);
  }
  const data = await res.json();
  const place = data.results?.[0];
  if (!place) {
    throw new Error(`No location found for "${location}"`);
  }
  return place;
}

async function fetchCurrentWeather(latitude, longitude) {
  const url = new URL("https://api.open-meteo.com/v1/forecast");
  url.searchParams.set("latitude", String(latitude));
  url.searchParams.set("longitude", String(longitude));
  url.searchParams.set("current", "temperature_2m,weather_code,wind_speed_10m");
  url.searchParams.set("timezone", "auto");

  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Weather API failed (${res.status})`);
  }
  const data = await res.json();
  return data.current;
}

function createServer() {
  const server = new McpServer(
    { name: "mcp-test-with-lab", version: "1.0.0" },
    { capabilities: {} }
  );

  server.registerTool(
    "get_weather",
    {
      description:
        "Get current weather for a city or place name. Returns temperature (°C), conditions, and wind speed.",
      inputSchema: {
        location: z
          .string()
          .min(1)
          .describe('City or place name, e.g. "Sydney" or "Paris"'),
      },
    },
    async ({ location }) => {
      const place = await geocode(location);
      const current = await fetchCurrentWeather(place.latitude, place.longitude);
      const conditions =
        WMO_WEATHER[current.weather_code] ?? `code ${current.weather_code}`;
      const text = [
        `Location: ${place.name}${place.country ? `, ${place.country}` : ""}`,
        `Temperature: ${current.temperature_2m}°C`,
        `Conditions: ${conditions}`,
        `Wind: ${current.wind_speed_10m} km/h`,
      ].join("\n");

      return { content: [{ type: "text", text }] };
    }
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
    `MCP Test With Lab — weather server at http://127.0.0.1:${PORT}/mcp`
  );
});

process.on("SIGINT", () => process.exit(0));
