#!/usr/bin/env node

import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";

import { listBuckets, listBucketsSchema } from "./tools/buckets.js";
import { getEvents, getEventsSchema, type GetEventsInput } from "./tools/events.js";
import { getSnapshot, getSnapshotSchema, type GetSnapshotInput } from "./tools/snapshot.js";

const server = new Server(
  {
    name: "aw-mcp",
    version: "1.0.0",
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: "list_buckets",
        description:
          "List all ActivityWatch buckets. Buckets represent different data sources like window activity, browser history, VS Code usage, and AFK status.",
        inputSchema: {
          type: "object",
          properties: {},
          required: [],
        },
      },
      {
        name: "get_events",
        description:
          "Fetch activity events from a specific ActivityWatch bucket. Returns normalized events with app name, title, duration, and timestamps.",
        inputSchema: {
          type: "object",
          properties: {
            bucket_id: {
              type: "string",
              description: "The bucket ID to fetch events from (use list_buckets to see available buckets)",
            },
            start: {
              type: "string",
              description: "Start time as ISO timestamp (default: 1 hour ago)",
            },
            end: {
              type: "string",
              description: "End time as ISO timestamp (default: now)",
            },
            limit: {
              type: "number",
              description: "Maximum number of events to return (default: 100, max: 1000)",
              minimum: 1,
              maximum: 1000,
            },
          },
          required: ["bucket_id"],
        },
      },
      {
        name: "get_snapshot",
        description:
          "Get an activity snapshot with events from all enabled watchers, aggregated and summarized by app. Great for understanding what the user has been working on.",
        inputSchema: {
          type: "object",
          properties: {
            range: {
              type: "string",
              description: "Time range preset",
              enum: ["5m", "15m", "30m", "1h", "3h", "1d", "3d", "7d"],
              default: "1h",
            },
            watchers: {
              type: "array",
              items: {
                type: "string",
                enum: ["window", "web", "vscode", "afk"],
              },
              description: "Watcher types to include (default: all)",
            },
            summary_only: {
              type: "boolean",
              description: "If true, only return the per-app summary without individual events",
              default: false,
            },
          },
          required: [],
        },
      },
    ],
  };
});

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    switch (name) {
      case "list_buckets": {
        return await listBuckets();
      }

      case "get_events": {
        const parsed = getEventsSchema.parse(args);
        return await getEvents(parsed);
      }

      case "get_snapshot": {
        const parsed = getSnapshotSchema.parse(args);
        return await getSnapshot(parsed);
      }

      default:
        return {
          content: [
            {
              type: "text",
              text: `Unknown tool: ${name}`,
            },
          ],
          isError: true,
        };
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return {
      content: [
        {
          type: "text",
          text: `Error: ${message}`,
        },
      ],
      isError: true,
    };
  }
});

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  process.stderr.write("aw-mcp server started\n");
}

main().catch((error) => {
  process.stderr.write(`Fatal error: ${error}\n`);
  process.exit(1);
});
