import { defineCommand } from '../../command';
import { clearCredentials, loadCredentials } from '../../auth/credentials';
import { readConfigFile, writeConfigFile } from '../../config/loader';
import type { Config } from '../../config/schema';
import type { GlobalFlags } from '../../types/flags';

export default defineCommand({
  name: 'auth logout',
  description: 'Revoke tokens and clear stored credentials',
  usage: 'max auth logout [--yes] [--dry-run]',
  options: [
    { flag: '--yes', description: 'Skip confirmation prompt' },
  ],
  examples: [
    'max auth logout',
    'max auth logout --dry-run',
    'max auth logout --yes',
  ],
  async run(config: Config, _flags: GlobalFlags) {
    const creds = await loadCredentials();
    const fileConfig = readConfigFile();
    const hasProviders = fileConfig.providers && Object.keys(fileConfig.providers).length > 0;

    if (config.dryRun) {
      if (creds) console.log('Would remove ~/.max/credentials.json');
      if (hasProviders) console.log('Would clear providers from ~/.max/config.json');
      if (!creds && !hasProviders) console.log('No credentials to clear.');
      console.log('No changes made.');
      return;
    }

    if (creds) {
      await clearCredentials();
      process.stderr.write('Removed ~/.max/credentials.json\n');
    }

    if (hasProviders) {
      try {
        const updated = { ...fileConfig, providers: {} };
        await writeConfigFile(updated as Record<string, unknown>);
        process.stderr.write('Cleared providers from ~/.max/config.json\n');
      }       catch { }
    }

    if (!creds && !hasProviders) {
      process.stderr.write('No credentials to clear.\n');
    }
  },
});
