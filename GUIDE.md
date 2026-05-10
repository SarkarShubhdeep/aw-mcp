# ActivityWatch MCP Server - Usage Guide

A Model Context Protocol (MCP) server that exposes your ActivityWatch data to AI assistants like Cursor, Claude Desktop, and other MCP-compatible tools.

## Prerequisites

- **Node.js** 18.0 or higher
- **ActivityWatch** running locally (default: `http://localhost:5600`)

## Installation

### Option 1: From the project directory

```bash
cd aw-mcp
npm install
npm run build
```

### Option 2: Global installation (after building)

```bash
cd aw-mcp
npm install
npm run build
npm link
```

## Configuration

### Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `ACTIVITYWATCH_BASE_URL` | `http://localhost:5600/api/0` | ActivityWatch API endpoint |

Set environment variables in your shell or in the MCP configuration.

---

## Setting Up with Cursor

### Step 1: Find your absolute path

Get the full path to the built server:

```bash
cd aw-mcp
pwd
# Example output: /Users/yourname/projects/aw-gateway/aw-mcp
```

### Step 2: Configure Cursor MCP

Create or edit `~/.cursor/mcp.json`:

```json
{
  "mcpServers": {
    "activitywatch": {
      "command": "node",
      "args": ["/FULL/PATH/TO/aw-mcp/dist/index.js"],
      "type": "stdio"
    }
  }
}
```

Replace `/FULL/PATH/TO/aw-mcp` with the actual path from Step 1.

### Step 3: Restart Cursor

Close and reopen Cursor for the MCP server to load.

---

## Setting Up with Claude Desktop

Edit `~/.claude/claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "activitywatch": {
      "command": "node",
      "args": ["/FULL/PATH/TO/aw-mcp/dist/index.js"],
      "type": "stdio",
      "env": {
        "ACTIVITYWATCH_BASE_URL": "http://localhost:5600/api/0"
      }
    }
  }
}
```

Restart Claude Desktop after editing.

---

## Available Tools

### 1. `list_buckets`

Lists all ActivityWatch buckets available on your system.

**Parameters:** None

**Example response:**
```json
{
  "bucketCount": 4,
  "buckets": [
    {
      "id": "aw-watcher-window_hostname",
      "type": "currentwindow",
      "client": "aw-watcher-window",
      "hostname": "your-computer",
      "watcher": "window"
    },
    {
      "id": "aw-watcher-vscode_hostname",
      "type": "app.editor.activity",
      "watcher": "vscode"
    }
  ]
}
```

---

### 2. `get_events`

Fetch activity events from a specific bucket.

**Parameters:**

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `bucket_id` | string | Yes | - | Bucket ID from `list_buckets` |
| `start` | string | No | 1 hour ago | ISO timestamp |
| `end` | string | No | now | ISO timestamp |
| `limit` | number | No | 100 | Max events (1-1000) |

**Example:**
```
Get events from my VS Code bucket for the last 30 minutes
```

---

### 3. `get_snapshot`

Get an aggregated activity snapshot with summary statistics.

**Parameters:**

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `range` | string | No | `"1h"` | Time preset: `5m`, `15m`, `30m`, `1h`, `3h`, `1d`, `3d`, `7d` |
| `watchers` | array | No | all | Filter: `["window", "web", "vscode", "afk"]` |
| `summary_only` | boolean | No | `false` | Only return per-app summary |

**Example response (summary_only: true):**
```json
{
  "range": {
    "preset": "1h",
    "start": "2024-01-15T10:00:00.000Z",
    "end": "2024-01-15T11:00:00.000Z"
  },
  "bucketIds": ["aw-watcher-window_host", "aw-watcher-vscode_host"],
  "eventCount": 342,
  "summary": [
    { "app": "Code", "totalDurationSeconds": 1847.5 },
    { "app": "Chrome", "totalDurationSeconds": 892.3 },
    { "app": "Terminal", "totalDurationSeconds": 341.2 }
  ],
  "truncated": false
}
```

---

## Example Conversations

Once configured, you can ask your AI assistant things like:

### Understanding your activity
- "What have I been working on for the last hour?"
- "Show me a summary of my activity today"
- "How much time did I spend in VS Code this morning?"

### Exploring buckets
- "List my ActivityWatch buckets"
- "What data sources does ActivityWatch have?"

### Getting detailed events
- "Show me my last 50 window switches"
- "What websites did I visit in the last 3 hours?"
- "Get my VS Code activity from 9am to 12pm"

---

## Troubleshooting

### "Could not reach ActivityWatch"

1. Make sure ActivityWatch is running
2. Check the URL: open `http://localhost:5600` in your browser
3. If using a different port, set `ACTIVITYWATCH_BASE_URL`

### Server not appearing in Cursor/Claude

1. Verify the path in your config is absolute and correct
2. Check that `dist/index.js` exists (run `npm run build`)
3. Restart the application after config changes

### Testing the server manually

Use the MCP Inspector to test:

```bash
cd aw-mcp
npx @modelcontextprotocol/inspector node dist/index.js
```

Or run directly and send JSON-RPC over stdin:

```bash
node dist/index.js
```

### Viewing logs

The server logs to stderr. In Cursor, check the Output panel and select the MCP server from the dropdown.

---

## Development

### Running in dev mode

```bash
npm run dev
```

### Building

```bash
npm run build
```

### Project structure

```
aw-mcp/
├── src/
│   ├── index.ts          # MCP server entry point
│   ├── lib/
│   │   ├── activitywatch.ts  # AW API client
│   │   ├── snapshot.ts       # Snapshot builder
│   │   └── types.ts          # TypeScript types
│   └── tools/
│       ├── buckets.ts    # list_buckets tool
│       ├── events.ts     # get_events tool
│       └── snapshot.ts   # get_snapshot tool
├── dist/                 # Compiled JavaScript
├── package.json
└── tsconfig.json
```

---

## License

MIT
