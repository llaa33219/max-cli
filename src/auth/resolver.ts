import type { Config } from '../config/schema';
import type { ResolvedCredential } from './types';
import { loadCredentials } from './credentials';
import { ensureFreshToken } from './refresh';
import { CLIError } from '../errors/base';
import { ExitCode } from '../errors/codes';

export async function resolveCredential(config: Config): Promise<ResolvedCredential> {
  if (config.apiKey) {
    return { token: config.apiKey, method: 'api-key', source: 'config' };
  }

  const oauth = await loadCredentials();
  if (oauth) {
    const token = await ensureFreshToken(oauth);
    return { token, method: 'oauth', source: 'credentials.json' };
  }

  throw new CLIError(
    'No credentials found.',
    ExitCode.AUTH,
    'max auth login --provider <name> --api-key <key>',
  );
}
