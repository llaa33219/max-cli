import { describe, it, expect } from 'bun:test';
import { default as synthesizeCommand } from '../../../src/commands/speech/synthesize';

describe('speech synthesize command', () => {
  it('has correct name', () => {
    expect(synthesizeCommand.name).toBe('speech synthesize');
  });

  it('requires text input', async () => {
    const config = {
      apiKey: 'test-key',
      activeProvider: 'minimax',
      baseUrl: 'https://api.mmx.io',
      output: 'text' as const,
      timeout: 10,
      verbose: false,
      quiet: false,
      noColor: true,
      yes: false,
      dryRun: false,
      nonInteractive: true,
      async: false,
    };

    await expect(
      synthesizeCommand.execute(config, {
        quiet: false,
        verbose: false,
        noColor: true,
        yes: false,
        dryRun: false,
        help: false,
        nonInteractive: true,
        async: false,
      }),
    ).rejects.toThrow('--text or --text-file is required');
  });

  it('shows dry run output with canonical format', async () => {
    const config = {
      apiKey: 'test-key',
      activeProvider: 'openai',
      baseUrl: 'https://api.openai.com',
      output: 'json' as const,
      timeout: 10,
      verbose: false,
      quiet: false,
      noColor: true,
      yes: false,
      dryRun: true,
      nonInteractive: true,
      async: false,
    };

    const originalLog = console.log;
    let output = '';
    console.log = (msg: string) => { output += msg; };

    try {
      await synthesizeCommand.execute(config, {
        text: 'Hello',
        quiet: false,
        verbose: false,
        noColor: true,
        yes: false,
        dryRun: true,
        help: false,
        nonInteractive: true,
        async: false,
      });

      const parsed = JSON.parse(output);
      expect(parsed.request.input).toBe('Hello');
      expect(parsed.request.voice).toBe('alloy');
    } finally {
      console.log = originalLog;
    }
  });

  it('uses provider default model when --model flag is not provided', async () => {
    const config = {
      apiKey: 'test-key',
      activeProvider: 'openai',
      baseUrl: 'https://api.openai.com',
      output: 'json' as const,
      timeout: 10,
      verbose: false,
      quiet: false,
      noColor: true,
      yes: false,
      dryRun: true,
      nonInteractive: true,
      async: false,
    };

    const originalLog = console.log;
    let output = '';
    console.log = (msg: string) => { output += msg; };

    try {
      await synthesizeCommand.execute(config, {
        text: 'Hello',
        quiet: false,
        verbose: false,
        noColor: true,
        yes: false,
        dryRun: true,
        help: false,
        nonInteractive: true,
        async: false,
      });

      const parsed = JSON.parse(output);
      expect(parsed.request.model).toBe('gpt-4o-mini-tts');
    } finally {
      console.log = originalLog;
    }
  });

  it('uses custom model when --model is provided', async () => {
    const config = {
      apiKey: 'test-key',
      activeProvider: 'openai',
      baseUrl: 'https://api.openai.com',
      output: 'json' as const,
      timeout: 10,
      verbose: false,
      quiet: false,
      noColor: true,
      yes: false,
      dryRun: true,
      nonInteractive: true,
      async: false,
    };

    const originalLog = console.log;
    let output = '';
    console.log = (msg: string) => { output += msg; };

    try {
      await synthesizeCommand.execute(config, {
        model: 'tts-1-hd',
        text: 'Hello',
        quiet: false,
        verbose: false,
        noColor: true,
        yes: false,
        dryRun: true,
        help: false,
        nonInteractive: true,
        async: false,
      });

      const parsed = JSON.parse(output);
      expect(parsed.request.model).toBe('tts-1-hd');
    } finally {
      console.log = originalLog;
    }
  });

  it('supports speed parameter', async () => {
    const config = {
      apiKey: 'test-key',
      activeProvider: 'openai',
      baseUrl: 'https://api.openai.com',
      output: 'json' as const,
      timeout: 10,
      verbose: false,
      quiet: false,
      noColor: true,
      yes: false,
      dryRun: true,
      nonInteractive: true,
      async: false,
    };

    const originalLog = console.log;
    let output = '';
    console.log = (msg: string) => { output += msg; };

    try {
      await synthesizeCommand.execute(config, {
        text: 'Hello',
        speed: 1.5,
        quiet: false,
        verbose: false,
        noColor: true,
        yes: false,
        dryRun: true,
        help: false,
        nonInteractive: true,
        async: false,
      });

      const parsed = JSON.parse(output);
      expect(parsed.request.speed).toBe(1.5);
    } finally {
      console.log = originalLog;
    }
  });
});
