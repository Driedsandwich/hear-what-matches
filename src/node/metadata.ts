import { createRequire } from 'node:module';

const { bin, version } = createRequire(import.meta.url)('../../package.json') as {
  bin: Record<string, string>;
  version: string;
};

export const toolName = Object.keys(bin)[0];
export { version };
