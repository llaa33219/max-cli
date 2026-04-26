import type { Config } from '../config/schema';
import { readConfigFile, writeConfigFile } from '../config/loader';
import { promptText } from '../utils/prompt';
import { isInteractive } from '../utils/env';
import { CLIError } from '../errors/base';
import { ExitCode } from '../errors/codes';

export async function ensureApiKey(config: Config): Promise<void> {
  if (config.apiKey) return;

  const envKey = process.env[`${config.activeProvider.toUpperCase()}_API_KEY`];
  if (envKey) {
    config.apiKey = envKey;
    return;
  }

  if (!isInteractive({ nonInteractive: config.nonInteractive })) {
    throw new CLIError(
      'No API key found.',
      ExitCode.AUTH,
      `Set env var:    export ${config.activeProvider.toUpperCase()}_API_KEY=<key>\nPass directly:  --api-key <key>`,
    );
  }

  const input = await promptText({ message: `Enter your ${config.activeProvider} API key:` });
  if (!input) throw new CLIError('API key is required.', ExitCode.AUTH);

  const file = readConfigFile();
  const providers = file.providers || {};
  providers[config.activeProvider] = {
    ...providers[config.activeProvider],
    api_key: input,
  };

  await writeConfigFile({
    ...file,
    active_provider: config.activeProvider,
    providers,
  });

  config.apiKey = input;
  process.stderr.write(`API key saved for ${config.activeProvider}\n`);
}
