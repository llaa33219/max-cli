import { defineCommand } from '../../command';
import { CLIError } from '../../errors/base';
import { ExitCode } from '../../errors/codes';
import { requestJson } from '../../client/http';
import { videoGenerateEndpoint, videoTaskEndpoint, fileRetrieveEndpoint } from '../../client/endpoints';
import { poll } from '../../polling/poll';
import { downloadFile, formatBytes } from '../../files/download';
import { formatOutput, detectOutputFormat } from '../../output/formatter';
import { getProviderForCapability } from '../../providers';
import type { Config } from '../../config/schema';
import type { GlobalFlags } from '../../types/flags';
import type { VideoRequest, VideoResponse, VideoTaskResponse, FileRetrieveResponse } from '../../types/api';
import { readFileSync } from 'fs';
import { extname } from 'path';

const MIME_TYPES: Record<string, string> = {
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.png': 'image/png', '.webp': 'image/webp',
};
import { isInteractive } from '../../utils/env';
import { promptText, failIfMissing } from '../../utils/prompt';

export default defineCommand({
  name: 'video generate',
  description: 'Generate a video',
  usage: 'max video generate --prompt <text> [flags]',
  options: [
    { flag: '--model <model>', description: 'Model ID' },
    { flag: '--prompt <text>', description: 'Video description', required: true },
    { flag: '--first-frame <path-or-url>', description: 'First frame image (local path or URL)' },
    { flag: '--last-frame <path-or-url>', description: 'Last frame image (local path or URL)' },
    { flag: '--download <path>', description: 'Save video to file on completion' },
    { flag: '--no-wait', description: 'Return task ID immediately without waiting' },
  ],
  examples: [
    'max video generate --provider minimax --prompt "Ocean waves at sunset"',
    'max video generate --provider minimax --prompt "A robot" --download video.mp4',
  ],
  async run(config: Config, flags: GlobalFlags) {
    getProviderForCapability(config.activeProvider, 'video');

    let prompt = flags.prompt as string | undefined;

    if (!prompt) {
      if (isInteractive({ nonInteractive: config.nonInteractive })) {
        const hint = await promptText({ message: 'Enter your video prompt:' });
        if (!hint) {
          process.stderr.write('Video generation cancelled.\n');
          process.exit(1);
        }
        prompt = hint;
      } else {
        failIfMissing('prompt', 'mmx video generate --prompt <text>');
      }
    }

    // Validate mutually exclusive mode flags
    if (flags.lastFrame && flags.subjectImage) {
      throw new CLIError(
        '--last-frame and --subject-image cannot be used together (SEF and S2V are different modes).',
        ExitCode.USAGE,
        'mmx video generate --prompt <text> --first-frame <path> --last-frame <path>',
      );
    }

    // MiniMax-Hailuo-2.3-Fast only supports I2V, not T2V
    const explicitModel = flags.model as string | undefined;
    if (explicitModel === 'MiniMax-Hailuo-2.3-Fast' && !flags.firstFrame) {
      throw new CLIError(
        'MiniMax-Hailuo-2.3-Fast only supports I2V (image-to-video). Use --first-frame to provide an input image.',
        ExitCode.USAGE,
        'mmx video generate --prompt <text> --model MiniMax-Hailuo-2.3-Fast --first-frame <image>',
      );
    }

    // Determine model: explicit --model > auto-switch > config default > hardcoded
    let model: string;
    if (explicitModel) {
      model = explicitModel;
    } else if (flags.lastFrame) {
      model = 'MiniMax-Hailuo-02';
    } else if (flags.subjectImage) {
      model = 'S2V-01';
    } else {
      model = config.defaultVideoModel || 'MiniMax-Hailuo-2.3';
    }
    const format = detectOutputFormat(config.output);

    const body: VideoRequest = {
      model,
      prompt,
    };

    // First frame (I2V)
    if (flags.firstFrame) {
      const framePath = flags.firstFrame as string;
      if (framePath.startsWith('http')) {
        body.first_frame_image = framePath;
      } else {
        const imgData = readFileSync(framePath);
        const ext = extname(framePath).toLowerCase();
        const mime = MIME_TYPES[ext] || 'image/jpeg';
        body.first_frame_image = `data:${mime};base64,${imgData.toString('base64')}`;
      }
    }

    // Last frame (SEF mode)
    if (flags.lastFrame) {
      if (!flags.firstFrame) {
        throw new CLIError(
          '--last-frame requires --first-frame (SEF mode).',
          ExitCode.USAGE,
          'mmx video generate --prompt <text> --first-frame <path> --last-frame <path>',
        );
      }
      const framePath = flags.lastFrame as string;
      if (framePath.startsWith('http')) {
        body.last_frame_image = framePath;
      } else {
        const imgData = readFileSync(framePath);
        const ext = extname(framePath).toLowerCase();
        const mime = MIME_TYPES[ext] || 'image/jpeg';
        body.last_frame_image = `data:${mime};base64,${imgData.toString('base64')}`;
      }
    }

    // Subject reference (S2V mode)
    if (flags.subjectImage) {
      const imgPath = flags.subjectImage as string;
      let imageData: string;
      if (imgPath.startsWith('http')) {
        imageData = imgPath;
      } else {
        const imgData = readFileSync(imgPath);
        const ext = extname(imgPath).toLowerCase();
        const mime = MIME_TYPES[ext] || 'image/jpeg';
        imageData = `data:${mime};base64,${imgData.toString('base64')}`;
      }
      body.subject_reference = [{ type: 'character', image: [imageData] }];
    }

    if (flags.callbackUrl) {
      body.callback_url = flags.callbackUrl as string;
    }

    if (config.dryRun) {
      console.log(formatOutput({ request: body }, format));
      return;
    }

    const url = videoGenerateEndpoint(config.baseUrl);
    const response = await requestJson<VideoResponse>(config, {
      url,
      method: 'POST',
      body,
    });

    const taskId = response.task_id;

    if (!config.quiet) {
      process.stderr.write(`[Model: ${model}]\n`);
    }

    // --no-wait or --async: return task ID immediately
    if (flags.noWait || config.async) {
      process.stdout.write(JSON.stringify({ taskId }));
      process.stdout.write('\n');
      return;
    }

    // Default: poll until completion
    const pollInterval = (flags.pollInterval as number) ?? 5;
    const taskUrl = videoTaskEndpoint(config.baseUrl, taskId);

    const result = await poll<VideoTaskResponse>(config, {
      url: taskUrl,
      intervalSec: pollInterval,
      timeoutSec: config.timeout,
      isComplete: (d) => (d as VideoTaskResponse).status === 'Success',
      isFailed: (d) => (d as VideoTaskResponse).status === 'Failed',
      getStatus: (d) => (d as VideoTaskResponse).status,
    });

    if (!result.file_id) {
      throw new CLIError(
        'Task completed but no file_id returned.',
        ExitCode.GENERAL,
      );
    }

    // Resolve file_id to download URL
    const fileInfo = await requestJson<FileRetrieveResponse>(config, {
      url: fileRetrieveEndpoint(config.baseUrl, result.file_id),
    });
    const downloadUrl = fileInfo.file?.download_url;

    if (!downloadUrl) {
      throw new CLIError(
        'No download URL available for this file.',
        ExitCode.GENERAL,
      );
    }

    // --download: save to file
    if (flags.download) {
      const destPath = flags.download as string;
      const { size } = await downloadFile(downloadUrl, destPath, { quiet: config.quiet });

      if (config.quiet) {
        console.log(destPath);
      } else {
        console.log(formatOutput({
          task_id: taskId,
          status: 'Success',
          file_id: result.file_id,
          saved: destPath,
          size: formatBytes(size),
        }, format));
      }
      return;
    }

    // Default: auto-download to temp location and output local file path
    const os = await import('os');
    const { join } = await import('path');
    const destDir = join(os.tmpdir(), 'mmx-video');
    const { existsSync, mkdirSync } = await import('fs');
    if (!existsSync(destDir)) mkdirSync(destDir, { recursive: true });
    const destPath = join(destDir, `${taskId}.mp4`);

    await downloadFile(downloadUrl, destPath, { quiet: config.quiet });

    process.stdout.write(destPath);
    process.stdout.write('\n');
  },
});
