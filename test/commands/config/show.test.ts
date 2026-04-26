import { describe, it, expect, mock } from 'bun:test';
import { default as showCommand } from '../../../src/commands/config/show';

mock.module('../../../src/config/loader', () => ({
  readConfigFile: () => ({
    providers: {
      minimax: {
        api_key: 'sk-cp-test-key',
        default_chat_model: 'MiniMax-M2.7-highspeed',
        default_speech_model: 'speech-2.8-hd',
        default_video_model: 'MiniMax-Hailuo-2.3-6s-768p',
        default_music_model: 'music-2.6',
      },
    },
  }),
}));

describe('config show command', () => {
  it('has correct name', () => {
    expect(showCommand.name).toBe('config show');
  });

  it('shows configuration', async () => {
    const config = {
      apiKey: 'test-key',
      activeProvider: 'minimax',
      baseUrl: 'https://api.mmx.io',
      output: 'json' as const,
      timeout: 300,
      verbose: false,
      quiet: false,
      noColor: true,
      yes: false,
      dryRun: false,
      nonInteractive: true,
      async: false,
    };

    const originalLog = console.log;
    let output = '';
    console.log = (msg: string) => { output += msg; };

    try {
      await showCommand.execute(config, {
        quiet: false,
        verbose: false,
        noColor: true,
        yes: false,
        dryRun: false,
        help: false,
        nonInteractive: true,
        async: false,
      });

      const parsed = JSON.parse(output);
      expect(parsed.base_url).toBe('https://api.mmx.io');
      expect(parsed.timeout).toBe(300);
    } finally {
      console.log = originalLog;
    }
  });

  it('includes providers in output', async () => {
    const config = {
      activeProvider: 'minimax',
      baseUrl: 'https://api.mmx.io',
      output: 'json' as const,
      timeout: 300,
      verbose: false,
      quiet: false,
      noColor: true,
      yes: false,
      dryRun: false,
      nonInteractive: true,
      async: false,
    };

    const originalLog = console.log;
    let output = '';
    console.log = (msg: string) => { output += msg; };

    try {
      await showCommand.execute(config, {
        quiet: false,
        verbose: false,
        noColor: true,
        yes: false,
        dryRun: false,
        help: false,
        nonInteractive: true,
        async: false,
      });

      const parsed = JSON.parse(output);
      expect(parsed.providers.minimax.default_chat_model).toBe('MiniMax-M2.7-highspeed');
      expect(parsed.providers.minimax.default_speech_model).toBe('speech-2.8-hd');
    } finally {
      console.log = originalLog;
    }
  });
});
