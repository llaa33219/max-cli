import type { Config } from '../../src/config/schema';

export const TEST_BASE_URL = 'https://api.minimax.io';

export function createTestConfig(overrides: Partial<Config> = {}): Config {
  return {
    activeProvider: 'minimax',
    baseUrl: TEST_BASE_URL,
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
