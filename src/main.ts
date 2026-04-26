import { scanCommandPath, parseFlags } from './args';
import { registry } from './registry';
import { GLOBAL_OPTIONS } from './command';
import { handleError } from './errors/handler';
import { loadConfig } from './config/loader';

const CLI_VERSION = process.env.CLI_VERSION ?? '2.0.0';

process.on('SIGINT', () => {
  process.stderr.write('\nInterrupted. Exiting.\n');
  process.exit(130);
});

process.stdout.on('error', (e: NodeJS.ErrnoException) => {
  if (e.code === 'EPIPE') process.exit(0);
  else throw e;
});

const NO_AUTH_COMMANDS = [
  ['auth', 'login'],
  ['auth', 'logout'],
  ['config', 'show'],
  ['config', 'set'],
  ['config', 'export-schema'],
  ['update'],
  ['help'],
];

async function main() {
  const argv = process.argv.slice(2);

  if (argv.includes('--version') || argv.includes('-v')) {
    console.log(`max ${CLI_VERSION}`);
    process.exit(0);
  }

  const commandPath = scanCommandPath(argv, GLOBAL_OPTIONS);

  if (argv.includes('--help') || argv.includes('-h')) {
    registry.printHelp(commandPath, process.stderr);
    process.exit(0);
  }

  if (commandPath.length === 0) {
    registry.printHelp([], process.stderr);
    process.exit(0);
  }

  const { command, extra } = registry.resolve(commandPath);
  const flags = parseFlags(argv, [...GLOBAL_OPTIONS, ...(command.options ?? [])]);

  if (extra.length > 0) (flags as Record<string, unknown>)._positional = extra;

  const config = loadConfig(flags);

  const needsAuth = !NO_AUTH_COMMANDS.some(
    (cmd) => cmd.every((c, i) => commandPath[i] === c),
  );

  if (needsAuth && !config.apiKey) {
    process.stderr.write('No API key configured.\n');
    process.stderr.write('  max auth login --provider <name> --api-key <key>\n');
    process.stderr.write('  max config set --key providers.<name>.api_key --value <key>\n');
    process.exit(1);
  }

  await command.execute(config, flags);
}

main().catch(handleError);
