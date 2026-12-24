import { McpServer } from '@modelcontextprotocol/server';
import { serveStdio } from '@modelcontextprotocol/server/stdio';

serveStdio(() => {
  const server = new McpServer(
    { name: 'ai-subscription-mcp', version: '0.1.0' },
    { capabilities: { tools: { listChanged: false } } },
  );
  // Register only reviewed read-only handlers here. T38 ships an empty tool list.
  return server;
}, { maxSubscriptions: 0 });
