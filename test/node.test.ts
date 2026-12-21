import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { test } from '@vitest/runner';
import { runCli } from '../src/node/cli.js';
import { checkChart, createNodeChartChecker } from '../src/node/index.js';
import type { NodeChartOptions } from '../src/node/index.js';
import { createMcpServer } from '../src/node/mcp.js';
import { toolName } from '../src/node/metadata.js';
import { chartResultSchema } from '../src/node/result.js';

const image = fileURLToPath(new URL('../fixtures/charts/v01.png', import.meta.url));
const refusedImage = fileURLToPath(new URL('../fixtures/charts/x01.png', import.meta.url));
const wrongValue = 987654321;
const aiLabel = 'Invented chart item';
const aiTitle = 'Invented chart title';
const table = `TITLE | ${aiTitle}\nMonth | Books\nJan | 42\nFeb | ${wrongValue}\n${aiLabel} | 61\nApr | 38\nMay | 70\nJun | 84`;

function fakeReader() {
  const calls = { opened: 0, read: 0, closed: 0 };
  const options: NodeChartOptions = {
    async openReader() {
      calls.opened++;
      return {
        async read() { calls.read++; return table; },
        async close() { calls.closed++; },
      };
    },
  };
  return { calls, options };
}

async function cli(args: string[], options?: NodeChartOptions) {
  let stdout = '';
  let stderr = '';
  const code = await runCli(args, {
    stdout: { write: chunk => { stdout += chunk; } },
    stderr: { write: chunk => { stderr += chunk; } },
  }, options);
  return { code, stdout, stderr };
}

function checkRedaction(json: string) {
  for (const hidden of [String(wrongValue), aiLabel, aiTitle]) assert.ok(!json.includes(hidden));
  const result = chartResultSchema.parse(JSON.parse(json));
  assert.equal(result.status, 'ok');
  assert.equal(result.verifiedPoints, 4);
  assert.equal(result.totalPoints, 6);
  assert.deepEqual(result.rows.map(row => [row.label, row.status, 'value' in row ? row.value : null]), [
    ['Jan', 'match', 42], ['Feb', 'differs', null], ['Mar', 'label-differs', null],
    ['Apr', 'match', 38], ['May', 'match', 70], ['Jun', 'match', 84],
  ]);
  assert.ok(result.rows.every(row => row.reason.length > 0));
  return result;
}

test('Node and CLI refuse before opening the reader, even when model files are absent', async () => {
  const { calls, options } = fakeReader();
  const result = await checkChart(refusedImage, options);
  assert.equal(result.status, 'refused');
  assert.ok(result.reason);
  assert.deepEqual(result.rows, []);
  assert.equal(result.verifiedPoints, 0);
  assert.equal(result.totalPoints, 0);
  const answer = await cli([refusedImage, '--json', '--models-dir', 'missing', '--pieces', 'missing'], options);
  assert.equal(answer.code, 1);
  assert.deepEqual(JSON.parse(answer.stdout), result);
  assert.deepEqual(calls, { opened: 0, read: 0, closed: 0 });
});

test('CLI JSON reports only verified numbers and suppresses AI-only labels and titles', async () => {
  const { calls, options } = fakeReader();
  const answer = await cli([image, '--json'], options);
  assert.equal(answer.code, 0);
  assert.equal(answer.stderr, '');
  checkRedaction(answer.stdout);
  assert.deepEqual(calls, { opened: 1, read: 1, closed: 1 });
});

test('CLI distinguishes usage, image input, and processing errors', async () => {
  for (const args of [[], ['--unexpected'], ['--pieces'], ['missing.png']]) {
    const result = await cli(args);
    assert.equal(result.code, 2);
    assert.equal(result.stdout, '');
    assert.ok(result.stderr);
  }
  const failure = await cli([image], { async openReader() { throw new Error('Model unavailable.'); } });
  assert.equal(failure.code, 3);
  assert.equal(failure.stdout, '');
  assert.match(failure.stderr, /Model unavailable\./);
});

test('MCP lists one tool, returns the CLI result for path and base64, and refuses without opening the reader', async () => {
  const { calls, options } = fakeReader();
  const checker = createNodeChartChecker(options);
  const server = createMcpServer(checker);
  const client = new Client({ name: 'test-client', version: '1.0.0' });
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  await server.connect(serverTransport);
  try {
    await client.connect(clientTransport);
    const { tools } = await client.listTools();
    assert.deepEqual(tools.map(tool => tool.name), [toolName]);
    assert.match(tools[0].description ?? '', /only verified values.*may refuse/);
    assert.ok(tools[0].outputSchema);

    const refusal = await client.callTool({ name: toolName, arguments: { imagePath: refusedImage } });
    assert.equal(refusal.isError, undefined);
    assert.equal(chartResultSchema.parse(refusal.structuredContent).status, 'refused');
    assert.equal(calls.opened, 0);

    const pathCall = await client.callTool({ name: toolName, arguments: { imagePath: image } });
    const base64 = (await readFile(image)).toString('base64');
    const bytesCall = await client.callTool({ name: toolName, arguments: { imageBase64: base64 } });
    const cliCall = await cli([image, '--json'], fakeReader().options);
    for (const call of [pathCall, bytesCall]) {
      assert.equal(call.isError, undefined);
      const result = checkRedaction(JSON.stringify(call.structuredContent));
      assert.deepEqual(result, JSON.parse(cliCall.stdout));
      assert.deepEqual(call.content, [{ type: 'text', text: JSON.stringify(result) }]);
    }
    for (const args of [{}, { imagePath: image, imageBase64: base64 }, { imageBase64: 'z!' }]) {
      const invalid = await client.callTool({ name: toolName, arguments: args });
      assert.equal(invalid.isError, true);
    }
  } finally {
    await client.close();
    await server.close();
    await checker.close();
  }
  assert.deepEqual(calls, { opened: 1, read: 2, closed: 1 });
});
