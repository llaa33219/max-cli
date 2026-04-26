import { defineCommand } from '../../command';
import { CLIError } from '../../errors/base';
import { ExitCode } from '../../errors/codes';
import { requestJson } from '../../client/http';
import { downloadFile } from '../../files/download';
import { formatOutput, detectOutputFormat } from '../../output/formatter';
import { getProviderForCapability } from '../../providers';
import type { Config } from '../../config/schema';
import type { GlobalFlags } from '../../types/flags';
import { mkdirSync, existsSync } from 'fs';
import { join } from 'path';
import { isInteractive } from '../../utils/env';
import { promptText, failIfMissing } from '../../utils/prompt';

interface ImageResult {
  url?: string;
  b64_json?: string;
}

interface ImageResponseData {
  data?: ImageResult[];
  image_urls?: string[];
}

export default defineCommand({
  name: 'image generate',
  description: 'Generate images',
  usage: 'max image generate --provider <name> --prompt <text> [flags]',
  options: [
    { flag: '--prompt <text>', description: 'Image description', required: true },
    { flag: '--model <model>', description: 'Model ID (provider-specific)' },
    { flag: '--n <count>', description: 'Number of images to generate (default: 1)', type: 'number' },
    { flag: '--size <size>', description: 'Image size (e.g. 1024x1024, 512x512)' },
    { flag: '--out-dir <dir>', description: 'Download images to directory' },
    { flag: '--out-prefix <prefix>', description: 'Filename prefix (default: image)' },
  ],
  examples: [
    'max image generate --provider openai --prompt "A cat in a spacesuit"',
    'max image generate --provider xai --prompt "A sunset over mountains"',
    'max image generate --provider minimax --prompt "A dog playing"',
  ],
  async run(config: Config, flags: GlobalFlags) {
    const provider = getProviderForCapability(config.activeProvider, 'image');

    let prompt = (flags.prompt ?? (flags._positional as string[]|undefined)?.[0]) as string | undefined;

    if (!prompt) {
      if (isInteractive({ nonInteractive: config.nonInteractive })) {
        const hint = await promptText({ message: 'Enter your image prompt:' });
        if (!hint) {
          process.stderr.write('Image generation cancelled.\n');
          process.exit(1);
        }
        prompt = hint;
      } else {
        failIfMissing('prompt', 'max image generate --prompt <text>');
      }
    }

    const model = (flags.model as string) || provider.getDefaultModel('image') || '';
    if (!model) {
      throw new CLIError(
        'No model specified. Use --model or configure default_image_model.',
        ExitCode.USAGE,
      );
    }

    const n = (flags.n as number) ?? 1;
    const size = (flags.size as string) || '1024x1024';

    const canonicalReq = {
      model,
      prompt,
      n,
      size,
    };

    if (config.dryRun) {
      const format = detectOutputFormat(config.output);
      console.log(formatOutput({ request: canonicalReq }, format));
      return;
    }

    const url = provider.getEndpoint('image', config.baseUrl);
    const headers = provider.getAuthHeaders(config.apiKey || '');
    const body = provider.translateRequest(canonicalReq as never, 'image');

    const format = detectOutputFormat(config.output);
    const response = await requestJson<ImageResponseData>(config, {
      url,
      method: 'POST',
      body,
      headers,
      noAuth: true,
    });

    const imageUrls: string[] = [];
    if (response.data) {
      for (const item of response.data) {
        if (item.url) imageUrls.push(item.url);
        if (item.b64_json) imageUrls.push(`data:image/png;base64,${item.b64_json}`);
      }
    }
    if (response.image_urls) {
      imageUrls.push(...response.image_urls);
    }

    if (!config.quiet) {
      process.stderr.write(`[Provider: ${provider.name}] [Model: ${model}]\n`);
    }

    const outDir = (flags.outDir as string | undefined) ?? '.';
    if (!existsSync(outDir)) mkdirSync(outDir, { recursive: true });

    const prefix = (flags.outPrefix as string) || 'image';
    const saved: string[] = [];

    for (let i = 0; i < imageUrls.length; i++) {
      const url = imageUrls[i]!;
      if (url.startsWith('data:')) {
        const filename = `${prefix}_${String(i + 1).padStart(3, '0')}.png`;
        const destPath = join(outDir, filename);
        const base64Data = url.split(',')[1];
        const buffer = Buffer.from(base64Data!, 'base64');
        const fs = await import('fs');
        fs.writeFileSync(destPath, buffer);
        saved.push(destPath);
      } else {
        const filename = `${prefix}_${String(i + 1).padStart(3, '0')}.jpg`;
        const destPath = join(outDir, filename);
        await downloadFile(url, destPath, { quiet: config.quiet });
        saved.push(destPath);
      }
    }

    if (format === 'json') {
      console.log(formatOutput({ provider: provider.id, model, saved }, format));
    } else if (config.quiet) {
      console.log(saved.join('\n'));
    } else {
      console.log(formatOutput({ provider: provider.id, model, saved }, format));
    }
  },
});
