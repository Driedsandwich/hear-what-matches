import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { createNodeChartChecker } from './index.js';
import { createMcpServer } from './mcp.js';

const checker = createNodeChartChecker();
const server = createMcpServer(checker);

function reportError(error: unknown) {
  console.error(error);
  process.exitCode = 1;
}

server.server.onclose = () => { void checker.close().catch(reportError); };
process.stdin.once('end', () => { void server.close().catch(reportError); });
await server.connect(new StdioServerTransport());
