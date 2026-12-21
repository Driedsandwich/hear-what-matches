import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import type { NodeChartChecker } from './index.js';
import { toolName, version } from './metadata.js';
import { chartResultSchema } from './result.js';

const imageInputSchema = z.strictObject({
  imagePath: z.string().min(1).describe('Path to a PNG or JPEG on the server machine.').optional(),
  imageBase64: z.string().min(1).describe('Raw base64 of a PNG or JPEG.').optional(),
}).refine(({ imagePath, imageBase64 }) => (imagePath === undefined) !== (imageBase64 === undefined), {
  message: 'Provide exactly one of imagePath or imageBase64.',
});

function decodeBase64(base64: string): Buffer {
  const bytes = Buffer.from(base64, 'base64');
  const canonical = bytes.toString('base64');
  if (bytes.length === 0 || (base64 !== canonical && base64 !== canonical.replace(/=+$/u, ''))) {
    throw new Error('Provide a PNG or JPEG encoded as base64.');
  }
  return bytes;
}

export function createMcpServer(checker: Pick<NodeChartChecker, 'check'>): McpServer {
  const server = new McpServer({ name: toolName, version });
  server.registerTool(toolName, {
    description: 'Check a PNG or JPEG chart from a local file path or base64. Returns only verified values and may refuse the whole chart.',
    inputSchema: imageInputSchema,
    outputSchema: chartResultSchema,
    annotations: { readOnlyHint: true, openWorldHint: false },
  }, async ({ imagePath, imageBase64 }) => {
    const result = await checker.check(imagePath ?? decodeBase64(imageBase64!));
    return {
      structuredContent: result,
      content: [{ type: 'text', text: JSON.stringify(result) }],
    };
  });
  return server;
}
