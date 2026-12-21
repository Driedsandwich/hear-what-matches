import { parseArgs } from 'node:util';
import { checkChart } from './index.js';
import type { ChartResult, NodeChartOptions } from './index.js';
import { ImageInputError } from './image.js';
import { toolName } from './metadata.js';

const usage = `Usage: ${toolName} <image> [--json] [--models-dir <dir>] [--pieces <file>]
Checks a PNG or JPEG chart. Values are shown only for verified rows.
Model paths can also be set with CHART_MODELS_DIR and CHART_PIECES_PATH.
Exit codes: 0 checked, 1 chart refused, 2 invalid arguments or image, 3 processing error.`;

function formatText(result: ChartResult): string {
  const lines = [result.summary];
  if (result.rows.length) {
    lines.push('', 'Item\tValue\tVerification\tReason');
    for (const row of result.rows) {
      const verdict = row.status === 'match' ? 'Verified' :
        row.status === 'missing' ? 'Not read by the AI' : 'Could not verify';
      lines.push([row.label, row.status === 'match' ? row.displayValue : '', verdict, row.reason].join('\t'));
    }
  }
  return lines.join('\n');
}

export async function runCli(
  args: string[],
  io: { stdout: { write(text: string): void }; stderr: { write(text: string): void } } = process,
  options: NodeChartOptions = {},
): Promise<number> {
  let parsed;
  try {
    parsed = parseArgs({
      args,
      allowPositionals: true,
      options: {
        json: { type: 'boolean' },
        help: { type: 'boolean', short: 'h' },
        'models-dir': { type: 'string' },
        pieces: { type: 'string' },
      },
    });
    if (parsed.values.help) {
      io.stdout.write(`${usage}\n`);
      return 0;
    }
    if (parsed.positionals.length !== 1 || !parsed.positionals[0] ||
        parsed.values['models-dir'] === '' || parsed.values.pieces === '') {
      throw new Error('Provide one image path and nonempty model paths when using model options.');
    }
  } catch (error) {
    io.stderr.write(`${(error as Error).message}\n${usage}\n`);
    return 2;
  }
  try {
    const result = await checkChart(parsed.positionals[0], {
      ...options,
      modelsDir: parsed.values['models-dir'] ?? options.modelsDir,
      piecesPath: parsed.values.pieces ?? options.piecesPath,
    });
    io.stdout.write(`${parsed.values.json ? JSON.stringify(result, null, 2) : formatText(result)}\n`);
    return result.status === 'refused' ? 1 : 0;
  } catch (error) {
    io.stderr.write(`Error: ${(error as Error).message}\n`);
    return error instanceof ImageInputError ? 2 : 3;
  }
}
