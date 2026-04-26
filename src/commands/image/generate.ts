import { defineCommand } from '../../command';
import { CLIError } from '../../errors/base';
import { ExitCode } from '../../errors/codes';
import { requestJson } from '../../client/http';
import { imageEndpoint } from '../../client/endpoints';
import { downloadFile } from '../../files/download';
import { formatOutput, detectOutputFormat } from '../../output/formatter';
import { getProviderForCapability } from '../../providers';
import type { Config } from '../../config/schema';
import type { GlobalFlags } from '../../types/flags';
import type { ImageRequest, ImageResponse } from '../../types/api';
import { mkdirSync, existsSync, readFileSync } from 'fs';
import { join, resolve, extname } from 'path';

const MIME_TYPES: Record<string, string> = {
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.png': 'image/png', '.webp': 'image/webp',
};
import { isInteractive } from '../../utils/env';
import { promptText, failIfMissing } from '../../utils/prompt';

export default defineCommand({
  name: 'image generate',
  description: 'Generate images',
  usage: 'max image generate --prompt <text> [flags]',
  options: [
    { flag: '--prompt <text>', description: 'Image description', required: true },
    { flag: '--aspect-ratio <ratio>', description: 'Aspect ratio (e.g. 16:9, 1:1)' },
    { flag: '--n <count>', description: 'Number of images to generate (default: 1)', type: 'number' },
    { flag: '--seed <n>', description: 'Random seed for reproducible generation', type: 'number' },
    { flag: '--out-dir <dir>', description: 'Download images to directory' },
    { flag: '--out-prefix <prefix>', description: 'Filename prefix (default: image)' },
  ],
  examples: [
    'max image generate --provider minimax --prompt "A cat in a spacesuit"',
    'max image generate --provider openai --prompt "A sunset over mountains"',
  ],
  async run(config: Config, flags: GlobalFlags) {
    getProviderForCapability(config.activeProvider, 'image');

    let prompt = (flags.prompt ?? (flags._positional as string[]|undefined)?.[0]) as string | undefined;

    if (!prompt) {
      if (isInteractive({ nonInteractive: config.nonInteractive })) {
        const hint = await promptText({
          message: 'Enter your image prompt:',
        });
        if (!hint) {
          process.stderr.write('Image generation cancelled.\n');
          process.exit(1);
        }
        prompt = hint;
      } else {
        failIfMissing('prompt', 'mmx image generate --prompt <text>');
      }
    }

    // Validate width/height
    const width = flags.width as number | undefined;
    const height = flags.height as number | undefined;

    if (width !== undefined && height === undefined) {
      throw new CLIError('--width requires --height. Both must be specified together.', ExitCode.USAGE);
    }
    if (height !== undefined && width === undefined) {
      throw new CLIError('--height requires --width. Both must be specified together.', ExitCode.USAGE);
    }
    if (width !== undefined && height !== undefined) {
      const validateSize = (name: string, val: number) => {
        if (val < 512 || val > 2048) {
          throw new CLIError(`--${name} must be between 512 and 2048, got ${val}.`, ExitCode.USAGE);
        }
        if (val % 8 !== 0) {
          throw new CLIError(`--${name} must be a multiple of 8, got ${val}.`, ExitCode.USAGE);
        }
      };
      validateSize('width', width);
      validateSize('height', height);
    }

    const body: ImageRequest = {
      model: 'image-01',
      prompt,
      aspect_ratio: (width !== undefined && height !== undefined) ? undefined : ((flags.aspectRatio as string) || undefined),
      n: (flags.n as number) ?? 1,
      seed: flags.seed as number | undefined,
      width: width,
      height: height,
      prompt_optimizer: flags.promptOptimizer === true || undefined,
      aigc_watermark: flags.aigcWatermark === true || undefined,
    };

    if (flags.subjectRef) {
      const refStr = flags.subjectRef as string;
      const params = Object.fromEntries(
        refStr.split(',').map(p => {
        const eqIdx = p.indexOf('=');
        if (eqIdx === -1) return [p, ''];
        return [p.slice(0, eqIdx), p.slice(eqIdx + 1)];
      }),
      );

      const ref: { type: string; image_url?: string; image_file?: string } = {
        type: params.type || 'character',
      };

      if (params.image) {
        if (params.image.startsWith('http')) {
          ref.image_url = params.image;
        } else {
          const imgPath = resolve(params.image);
          const imgData = readFileSync(imgPath);
          const ext = extname(imgPath).toLowerCase();
          const mime = MIME_TYPES[ext] || 'image/jpeg';
          ref.image_file = `data:${mime};base64,${imgData.toString('base64')}`;
        }
      }

      body.subject_reference = [ref];
    }

    const format = detectOutputFormat(config.output);

    if (config.dryRun) {
      console.log(formatOutput({ request: body }, format));
      return;
    }

    const url = imageEndpoint(config.baseUrl);
    const response = await requestJson<ImageResponse>(config, {
      url,
      method: 'POST',
      body,
    });

    const imageUrls = response.data.image_urls || [];

    if (!config.quiet) {
      process.stderr.write('[Model: image-01]\n');
    }

    const outDir = (flags.outDir as string | undefined) ?? '.';
    if (!existsSync(outDir)) mkdirSync(outDir, { recursive: true });

    const prefix = (flags.outPrefix as string) || 'image';
    const saved: string[] = [];

    for (let i = 0; i < imageUrls.length; i++) {
      const filename = `${prefix}_${String(i + 1).padStart(3, '0')}.jpg`;
      const destPath = join(outDir, filename);

      // Warn if overwriting existing file (but don't block)
      if (existsSync(destPath)) {
        process.stderr.write(`Warning: overwriting existing file: ${destPath}\n`);
      }

      await downloadFile(imageUrls[i]!, destPath, { quiet: config.quiet });
      saved.push(destPath);
    }

    // --output json is respected even in --quiet mode (JSON is the actual output, not progress)
    if (format === 'json') {
      console.log(formatOutput({
        id: response.data.task_id,
        saved,
        success_count: response.data.success_count,
        failed_count: response.data.failed_count,
      }, format));
    } else if (config.quiet) {
      // Non-JSON quiet mode: just print file paths
      console.log(saved.join('\n'));
    } else {
      console.log(formatOutput({
        id: response.data.task_id,
        saved,
        success_count: response.data.success_count,
        failed_count: response.data.failed_count,
      }, format));
    }
  },
});
