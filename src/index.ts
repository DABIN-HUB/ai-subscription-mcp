import { McpServer } from '@modelcontextprotocol/server';
import { serveStdio } from '@modelcontextprotocol/server/stdio';
import { registerTools } from './tools.js';

serveStdio(() => {
  const server = new McpServer(
    { name: 'ai-subscription-mcp', version: '0.1.0' },
    { capabilities: { tools: { listChanged: false } }, maxToolInputElements: 32 },
  );
  registerTools(server);
  return server;
}, { maxSubscriptions: 0 });
