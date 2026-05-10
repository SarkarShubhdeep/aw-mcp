# aw-mcp

MCP (Model Context Protocol) server for ActivityWatch - enables AI assistants to query your activity data.

## Quick Start

```bash
# Install and build
npm install
npm run build

# Test with MCP Inspector
npx @modelcontextprotocol/inspector node dist/index.js
```

## Configure with Cursor

Add to `~/.cursor/mcp.json`:

```json
{
  "mcpServers": {
    "activitywatch": {
      "command": "node",
      "args": ["/absolute/path/to/aw-mcp/dist/index.js"],
      "type": "stdio"
    }
  }
}
```

## Tools

| Tool | Description |
|------|-------------|
| `list_buckets` | List all ActivityWatch buckets |
| `get_events` | Fetch events from a specific bucket |
| `get_snapshot` | Get aggregated activity snapshot with summary |

## Documentation

See [GUIDE.md](./GUIDE.md) for full documentation.

## Requirements

- Node.js 18+
- ActivityWatch running locally
