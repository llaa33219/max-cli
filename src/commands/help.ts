import { defineCommand } from '../command';
import type { Config } from '../config/schema';
import type { GlobalFlags } from '../types/flags';

export default defineCommand({
  name: 'help',
  description: 'Show help and documentation links',
  usage: 'max help',
  async run(_config: Config, _flags: GlobalFlags) {
    process.stdout.write(`
MAX CLI - Multi-provider AI CLI

Usage: max <resource> <command> [flags]

Resources:
  provider    Provider management (list, add, remove)
  auth        Authentication (login, status, logout)
  text        Text generation (chat)
  speech      Speech synthesis (synthesize, voices)
  image       Image generation (generate)
  video       Video generation (generate, task get, download)
  music       Music generation (generate, cover)
  search      Web search (query)
  vision      Image understanding (describe)
  quota       Usage quotas (show)
  config      CLI configuration (show, set, export-schema)
  update      Update max to a newer version

Getting Started:
  max auth login --provider minimax --api-key <key>
  max chat --provider minimax --message "Hello!"
  max chat --provider openai --model gpt-4o --message "Hello!"

Global Flags:
  --provider <name>     AI provider: minimax, openai, anthropic, etc.
  --api-key <key>       API key (overrides provider config)
  --base-url <url>      API base URL (overrides provider config)
  --output <format>     Output format: text, json
  --quiet               Suppress non-essential output
  --verbose             Print HTTP request/response details
  --timeout <seconds>   Request timeout (default: 300)
  --no-color            Disable ANSI colors and spinners
  --dry-run             Show what would happen without executing
  --non-interactive     Disable interactive prompts (CI/agent mode)
  --version             Print version and exit
  --help                Show help

Run max --help for the full list.
`);
  },
});
