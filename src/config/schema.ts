export interface ProviderConfig {
  api_key?: string;
  base_url?: string;
  default_model?: string;
  default_chat_model?: string;
  default_image_model?: string;
  default_speech_model?: string;
  default_video_model?: string;
  default_music_model?: string;
}

export interface ConfigFile {
  active_provider?: string;
  providers?: Record<string, ProviderConfig>;
  output?: 'text' | 'json';
  timeout?: number;
}

const VALID_OUTPUTS = new Set<string>(['text', 'json']);

function parseProviderConfig(raw: unknown): ProviderConfig {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const obj = raw as Record<string, unknown>;
  const out: ProviderConfig = {};

  if (typeof obj.api_key === 'string') out.api_key = obj.api_key;
  if (typeof obj.base_url === 'string' && obj.base_url.startsWith('http')) out.base_url = obj.base_url;
  if (typeof obj.default_model === 'string' && obj.default_model.length > 0) out.default_model = obj.default_model;
  if (typeof obj.default_chat_model === 'string' && obj.default_chat_model.length > 0) out.default_chat_model = obj.default_chat_model;
  if (typeof obj.default_image_model === 'string' && obj.default_image_model.length > 0) out.default_image_model = obj.default_image_model;
  if (typeof obj.default_speech_model === 'string' && obj.default_speech_model.length > 0) out.default_speech_model = obj.default_speech_model;
  if (typeof obj.default_video_model === 'string' && obj.default_video_model.length > 0) out.default_video_model = obj.default_video_model;
  if (typeof obj.default_music_model === 'string' && obj.default_music_model.length > 0) out.default_music_model = obj.default_music_model;

  return out;
}

export function parseConfigFile(raw: unknown): ConfigFile {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const obj = raw as Record<string, unknown>;
  const out: ConfigFile = {};

  if (typeof obj.active_provider === 'string' && obj.active_provider.length > 0) {
    out.active_provider = obj.active_provider;
  }

  if (obj.providers && typeof obj.providers === 'object' && !Array.isArray(obj.providers)) {
    out.providers = {};
    for (const [key, value] of Object.entries(obj.providers)) {
      if (typeof key === 'string' && key.length > 0) {
        out.providers[key] = parseProviderConfig(value);
      }
    }
  }

  if (typeof obj.output === 'string' && VALID_OUTPUTS.has(obj.output)) {
    out.output = obj.output as ConfigFile['output'];
  }
  if (typeof obj.timeout === 'number' && obj.timeout > 0) out.timeout = obj.timeout;

  return out;
}

export interface Config {
  activeProvider: string;
  apiKey?: string;
  baseUrl: string;
  configPath?: string;
  output: 'text' | 'json';
  timeout: number;
  defaultModel?: string;
  defaultChatModel?: string;
  defaultImageModel?: string;
  defaultSpeechModel?: string;
  defaultVideoModel?: string;
  defaultMusicModel?: string;
  verbose: boolean;
  quiet: boolean;
  noColor: boolean;
  yes: boolean;
  dryRun: boolean;
  nonInteractive: boolean;
  async: boolean;
}
