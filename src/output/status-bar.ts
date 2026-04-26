import type { Config } from '../config/schema';
import { homedir } from 'os';
import { maskToken } from '../utils/token';

let printed = false;

export function resetStatusBar(): void {
  printed = false;
}

const reset    = '\x1b[0m';
const dim      = '\x1b[2m';
const bold     = '\x1b[1m';
const accent   = '\x1b[38;2;248;103;58m';

function tildePath(p: string): string {
  return p.startsWith(homedir()) ? p.replace(homedir(), '~') : p;
}

export function maybeShowStatusBar(config: Config, token: string, model?: string): void {
  if (config.quiet || printed || !process.stderr.isTTY) return;
  printed = true;

  const filePath   = config.configPath ? tildePath(config.configPath) : '~/.max/config.json';
  const provider   = config.activeProvider;
  const maskedKey  = maskToken(token);
  const modelStr   = model ? ` ${dim}|${reset} ${dim}Model:${reset} ${accent}${model}${reset}` : '';

  process.stderr.write(
    `${bold}${accent}MAX${reset} ` +
    `${dim}${filePath}${reset} ` +
    `${dim}|${reset} ` +
    `${dim}Provider:${reset} ${accent}${provider}${reset} ` +
    `${dim}|${reset} ` +
    `${dim}Key:${reset} ${accent}${maskedKey}${reset}` +
    `${modelStr}\n`,
  );
}
