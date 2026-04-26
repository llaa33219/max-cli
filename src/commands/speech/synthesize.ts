import { defineCommand } from '../../command';
import { CLIError } from '../../errors/base';
import { ExitCode } from '../../errors/codes';
import { request } from '../../client/http';
import { detectOutputFormat, formatOutput } from '../../output/formatter';
import { writeFileSync } from 'fs';
import { readTextFromPathOrStdin } from '../../utils/fs';
import { getProviderForCapability } from '../../providers';
import type { Config } from '../../config/schema';
import type { GlobalFlags } from '../../types/flags';

export default defineCommand({
  name: 'speech synthesize',
  description: 'Synthesize text to speech',
  usage: 'max speech synthesize --provider <name> --text <text> [flags]',
  options: [
    { flag: '--model <model>', description: 'Model ID (provider-specific)' },
    { flag: '--text <text>', description: 'Text to synthesize' },
    { flag: '--text-file <path>', description: 'Read text from file (use - for stdin)' },
    { flag: '--voice <id>', description: 'Voice ID (provider-specific)' },
    { flag: '--speed <n>', description: 'Speech speed multiplier (0.25-4.0)', type: 'number' },
    { flag: '--format <fmt>', description: 'Audio format (default: mp3)' },
    { flag: '--out <path>', description: 'Save audio to file' },
  ],
  examples: [
    'max speech synthesize --provider openai --text "Hello!" --out hello.mp3',
    'max speech synthesize --provider minimax --text "Hello!" --out hello.mp3',
    'max speech synthesize --provider ttsai --text "Hello!" --out hello.mp3',
  ],
  async run(config: Config, flags: GlobalFlags) {
    const provider = getProviderForCapability(config.activeProvider, 'speech');

    let text = (flags.text ?? (flags._positional as string[]|undefined)?.[0]) as string | undefined;

    if (flags.textFile) {
      text = readTextFromPathOrStdin(flags.textFile as string);
    }

    if (!text) {
      throw new CLIError(
        '--text or --text-file is required.',
        ExitCode.USAGE,
        'max speech synthesize --text "Hello" --out hello.mp3',
      );
    }

    const model = (flags.model as string)
      || provider.getDefaultModel('speech')
      || '';
    const voice = (flags.voice as string) || 'alloy';
    const speed = (flags.speed as number) ?? 1.0;
    const format = (flags.format as string) || 'mp3';

    if (!model) {
      throw new CLIError(
        'No model specified. Use --model or configure default_speech_model.',
        ExitCode.USAGE,
      );
    }

    const ts = new Date().toISOString().slice(0, 19).replace(/[T:]/g, '-');
    const outPath = (flags.out as string | undefined) ?? `speech_${ts}.${format}`;

    const canonicalReq = {
      model,
      input: text,
      voice,
      response_format: format,
      speed,
    };

    if (config.dryRun) {
      const outputFormat = detectOutputFormat(config.output);
      console.log(formatOutput({ request: canonicalReq }, outputFormat));
      return;
    }

    const url = provider.getEndpoint('speech', config.baseUrl);
    const headers = provider.getAuthHeaders(config.apiKey || '');
    const body = provider.translateRequest(canonicalReq as never, 'speech');

    if (!config.quiet) {
      process.stderr.write(`[Provider: ${provider.name}] [Model: ${model}]\n`);
    }

    const res = await request(config, {
      url,
      method: 'POST',
      body,
      headers,
      noAuth: true,
    });

    const contentType = res.headers.get('content-type') || '';

    if (contentType.includes('audio') || contentType.includes('octet-stream')) {
      const buffer = Buffer.from(await res.arrayBuffer());
      writeFileSync(outPath, buffer);
      if (!config.quiet) {
        process.stderr.write(`Saved: ${outPath}\n`);
      }
      console.log(outPath);
    } else {
      const data = await res.json() as Record<string, unknown>;

      if (data.data && typeof data.data === 'object') {
        const audioData = data.data as Record<string, unknown>;
        if (typeof audioData.audio === 'string') {
          const buffer = Buffer.from(audioData.audio, 'hex');
          writeFileSync(outPath, buffer);
          if (!config.quiet) {
            process.stderr.write(`Saved: ${outPath}\n`);
          }
          console.log(outPath);
        } else if (typeof audioData.audio_url === 'string') {
          const audioRes = await fetch(audioData.audio_url);
          const buffer = Buffer.from(await audioRes.arrayBuffer());
          writeFileSync(outPath, buffer);
          if (!config.quiet) {
            process.stderr.write(`Saved: ${outPath}\n`);
          }
          console.log(outPath);
        }
      } else {
        const outputFormat = detectOutputFormat(config.output);
        console.log(formatOutput(data, outputFormat));
      }
    }
  },
});
