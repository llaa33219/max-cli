import { describe, it, expect } from 'bun:test';
import { resolveCredential } from '../../src/auth/resolver';
import type { Config } from '../../src/config/schema';

function makeConfig(overrides: Partial<Config> = {}): Config {
  return {
    activeProvider: 'minimax',
    baseUrl: 'https://api.minimax.io',
    output: 'text',
    timeout: 300,
    verbose: false,
    quiet: false,
    noColor: false,
    yes: false,
    dryRun: false,
    nonInteractive: false,
    async: false,
    ...overrides,
  };
}

describe('resolveCredential', () => {
  it('resolves from config apiKey', async () => {
    const config = makeConfig({ apiKey: 'sk-from-config' });
    const cred = await resolveCredential(config);
    expect(cred.token).toBe('sk-from-config');
    expect(cred.method).toBe('api-key');
  });

  it('throws when no credentials found', async () => {
    const config = makeConfig();
    await expect(resolveCredential(config)).rejects.toThrow('No credentials found');
  });
});
