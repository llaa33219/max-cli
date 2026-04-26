import { defineCommand } from '../../command';
import { readConfigFile as loadConfigFile } from '../../config/loader';
import { getConfigPath } from '../../config/paths';
import { formatOutput, detectOutputFormat } from '../../output/formatter';
import { maskToken } from '../../utils/token';
import type { Config } from '../../config/schema';
import type { GlobalFlags } from '../../types/flags';

export default defineCommand({
  name: 'config show',
  description: 'Display current configuration',
  usage: 'max config show',
  examples: [
    'max config show',
    'max config show --output json',
  ],
  async run(config: Config, _flags: GlobalFlags) {
    const file = loadConfigFile();
    const format = detectOutputFormat(config.output);

    const result: Record<string, unknown> = {
      active_provider: config.activeProvider,
      base_url: config.baseUrl,
      output: config.output,
      timeout: config.timeout,
      config_file: getConfigPath(),
    };

    if (config.apiKey) {
      result.api_key = maskToken(config.apiKey);
    }

    if (config.defaultModel) result.default_model = config.defaultModel;
    if (config.defaultChatModel) result.default_chat_model = config.defaultChatModel;
    if (config.defaultImageModel) result.default_image_model = config.defaultImageModel;
    if (config.defaultSpeechModel) result.default_speech_model = config.defaultSpeechModel;
    if (config.defaultVideoModel) result.default_video_model = config.defaultVideoModel;
    if (config.defaultMusicModel) result.default_music_model = config.defaultMusicModel;

    if (file.providers && Object.keys(file.providers).length > 0) {
      result.providers = Object.fromEntries(
        Object.entries(file.providers).map(([id, p]) => [
          id,
          {
            ...p,
            api_key: p.api_key ? maskToken(p.api_key) : undefined,
          },
        ]),
      );
    }

    console.log(formatOutput(result, format));
  },
});
