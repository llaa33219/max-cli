import { readFileSync, writeFileSync, renameSync, existsSync } from 'fs';
import { parseConfigFile, type Config, type ConfigFile, type ProviderConfig } from './schema';
import { ensureConfigDir, getConfigPath } from './paths';
import { detectOutputFormat, type OutputFormat } from '../output/formatter';
import { getProvider } from '../providers';
import type { GlobalFlags } from '../types/flags';

export function readConfigFile(): ConfigFile {
  const path = getConfigPath();
  if (!existsSync(path)) return {};
  try {
    return parseConfigFile(JSON.parse(readFileSync(path, 'utf-8')));
  } catch (err) {
    const e = err as Error;
    if (e instanceof SyntaxError || e.message.includes('JSON')) {
      process.stderr.write(`Warning: config file is corrupted. Run 'max config set' to reset.\n`);
    }
    return {};
  }
}

export async function writeConfigFile(data: Record<string, unknown>): Promise<void> {
  await ensureConfigDir();
  const path = getConfigPath();
  const tmp = path + '.tmp';
  writeFileSync(tmp, JSON.stringify(data, null, 2) + '\n', { mode: 0o600 });
  renameSync(tmp, path);
}

function getProviderEnvVars(providerId: string): { apiKey?: string; baseUrl?: string } {
  const upper = providerId.toUpperCase();
  return {
    apiKey: process.env[`${upper}_API_KEY`],
    baseUrl: process.env[`${upper}_BASE_URL`],
  };
}

export function loadConfig(flags: GlobalFlags): Config {
  const file = readConfigFile();

  const activeProvider = (flags.provider as string) || file.active_provider || 'minimax';
  const providerConfig: ProviderConfig = file.providers?.[activeProvider] || {};
  const envVars = getProviderEnvVars(activeProvider);

  const apiKey = flags.apiKey || envVars.apiKey || providerConfig.api_key;

  const provider = getProvider(activeProvider);
  const defaultBaseUrl = provider.defaultBaseUrl;
  const baseUrl = flags.baseUrl || envVars.baseUrl || providerConfig.base_url || defaultBaseUrl;

  const output: OutputFormat = detectOutputFormat(
    flags.output || process.env.MAX_OUTPUT || file.output,
  );

  const envTimeout = process.env.MAX_TIMEOUT ? Number(process.env.MAX_TIMEOUT) : undefined;
  const validEnvTimeout = envTimeout !== undefined && Number.isFinite(envTimeout) && envTimeout > 0
    ? envTimeout : undefined;
  const timeout = flags.timeout ?? validEnvTimeout ?? file.timeout ?? 300;

  return {
    activeProvider,
    apiKey,
    baseUrl,
    configPath: getConfigPath(),
    output,
    timeout,
    defaultModel: providerConfig.default_model,
    defaultChatModel: providerConfig.default_chat_model,
    defaultImageModel: providerConfig.default_image_model,
    defaultSpeechModel: providerConfig.default_speech_model,
    defaultVideoModel: providerConfig.default_video_model,
    defaultMusicModel: providerConfig.default_music_model,
    verbose: flags.verbose || process.env.MAX_VERBOSE === '1',
    quiet: flags.quiet || false,
    noColor: flags.noColor || process.env.NO_COLOR !== undefined || !process.stdout.isTTY,
    yes: flags.yes || false,
    dryRun: flags.dryRun || false,
    nonInteractive: flags.nonInteractive || false,
    async: flags.async || false,
  };
}
