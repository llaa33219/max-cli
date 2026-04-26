import { defineCommand } from '../../command';
import { request, requestJson } from '../../client/http';
import { parseSSE } from '../../client/stream';
import { formatOutput, detectOutputFormat } from '../../output/formatter';
import { CLIError } from '../../errors/base';
import { ExitCode } from '../../errors/codes';
import { getProviderForCapability } from '../../providers';
import type { Config } from '../../config/schema';
import type { GlobalFlags } from '../../types/flags';
import type { ChatRequest, ChatResponse, Message } from '../../canonical/types';
import { readFileSync } from 'fs';
import { isInteractive } from '../../utils/env';
import { promptText, failIfMissing } from '../../utils/prompt';

function parseMessages(flags: GlobalFlags): { system?: string; messages: Message[] } {
  const messages: Message[] = [];
  let system: string | undefined;

  if (flags.system) {
    system = flags.system as string;
  }

  if (flags.messagesFile) {
    const filePath = flags.messagesFile as string;
    const raw = filePath === '-'
      ? readFileSync('/dev/stdin', 'utf-8')
      : readFileSync(filePath, 'utf-8');
    const parsed = JSON.parse(raw) as Array<{ role: string; content: string }>;
    for (const m of parsed) {
      if (m.role === 'system') {
        system = typeof m.content === 'string' ? m.content : '';
      } else {
        messages.push({ role: m.role as 'user' | 'assistant', content: m.content });
      }
    }
  }

  if (!flags.message && flags.prompt) {
    flags.message = Array.isArray(flags.prompt) ? flags.prompt : [flags.prompt as string];
  }

  if (flags.message) {
    const validRoles = new Set(['system', 'user', 'assistant']);
    const msgs = flags.message as string[];
    for (const m of msgs) {
      const colonIdx = m.indexOf(':');
      const maybeRole = colonIdx !== -1 ? m.slice(0, colonIdx) : '';

      if (validRoles.has(maybeRole)) {
        const content = m.slice(colonIdx + 1);
        if (maybeRole === 'system') {
          system = content;
        } else {
          messages.push({ role: maybeRole as 'user' | 'assistant', content });
        }
      } else {
        messages.push({ role: 'user', content: m });
      }
    }
  }

  return { system, messages };
}

export default defineCommand({
  name: 'text chat',
  description: 'Send a chat completion',
  usage: 'max text chat --message <text> [flags]',
  options: [
    { flag: '--model <model>', description: 'Model ID' },
    { flag: '--message <text>',        description: 'Message text (repeatable, prefix role: to set role)', required: true, type: 'array' },
    { flag: '--messages-file <path>',  description: 'JSON file with messages array (use - for stdin)' },
    { flag: '--system <text>',         description: 'System prompt' },
    { flag: '--max-tokens <n>',        description: 'Maximum tokens to generate (default: 4096)', type: 'number' },
    { flag: '--temperature <n>',       description: 'Sampling temperature (0.0, 2.0]', type: 'number' },
    { flag: '--top-p <n>',             description: 'Nucleus sampling threshold', type: 'number' },
    { flag: '--stream',                description: 'Stream response tokens (default: on in TTY)' },
  ],
  examples: [
    'max text chat --provider minimax --message "What is MiniMax?"',
    'max text chat --provider openai --model gpt-4o --message "Hello"',
    'max text chat --provider anthropic --model claude-sonnet-4-5 --system "You are a coding assistant." --message "Write fizzbuzz in Python"',
    'cat conversation.json | max text chat --messages-file - --stream',
    'max text chat --message "Hello" --output json',
  ],
  async run(config: Config, flags: GlobalFlags) {
    const provider = getProviderForCapability(config.activeProvider, 'chat');
    const { system, messages: parsedMessages } = parseMessages(flags);
    let messages = parsedMessages;

    if (messages.length === 0) {
      if (isInteractive({ nonInteractive: config.nonInteractive })) {
        const hint = await promptText({ message: 'Enter your message:' });
        if (!hint) {
          process.stderr.write('Chat cancelled.\n');
          process.exit(1);
        }
        messages = [{ role: 'user', content: hint }];
      } else {
        failIfMissing('message', 'max text chat --message <text>');
      }
    }

    if (system) {
      messages = [{ role: 'system', content: system }, ...messages];
    }

    const PROVIDER_DEFAULTS: Record<string, string> = {
      minimax: 'MiniMax-M2.7',
      openai: 'gpt-4o',
      anthropic: 'claude-sonnet-4-5',
      google: 'gemini-2.0-flash',
    };

    const model = (flags.model as string)
      || config.defaultChatModel
      || config.defaultModel
      || PROVIDER_DEFAULTS[config.activeProvider]
      || '';
    if (!model) {
      throw new CLIError(
        'No model specified. Use --model or set default_chat_model in config.',
        ExitCode.USAGE,
      );
    }

    const shouldStream = flags.stream === true || (flags.stream === undefined && process.stdout.isTTY);
    const format = detectOutputFormat(config.output);

    const canonicalReq: ChatRequest = {
      model,
      messages,
      max_tokens: (flags.maxTokens as number) ?? 4096,
      stream: shouldStream,
    };

    if (flags.temperature !== undefined) canonicalReq.temperature = flags.temperature as number;
    if (flags.topP !== undefined) canonicalReq.top_p = flags.topP as number;

    if (config.dryRun) {
      console.log(formatOutput({ request: canonicalReq }, format));
      return;
    }

    const url = provider.getEndpoint('chat', config.baseUrl);
    const headers = provider.getAuthHeaders(config.apiKey || '');
    const body = provider.translateRequest(canonicalReq, 'chat');

    if (shouldStream) {
      if (!provider.parseStreamChunk) {
        throw new CLIError(
          `Provider ${provider.name} does not support streaming`,
          ExitCode.USAGE,
        );
      }

      const res = await request(config, {
        url,
        method: 'POST',
        body,
        headers,
        stream: true,
        noAuth: true,
      });

      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('text/event-stream') && !contentType.includes('stream')) {
        throw new CLIError(
          `Expected SSE stream but got content-type "${contentType}"`,
          ExitCode.GENERAL,
        );
      }

      let textContent = '';
      for await (const event of parseSSE(res)) {
        if (event.data === '[DONE]') break;
        try {
          const chunk = provider.parseStreamChunk(event.data);
          if (chunk?.choices[0]?.delta.content) {
            textContent += chunk.choices[0].delta.content;
            process.stdout.write(chunk.choices[0].delta.content);
          }
        } catch {
        }
      }
      process.stdout.write('\n');

      if (format === 'json') {
        console.log(formatOutput({ content: textContent }, format));
      }
    } else {
      const data = await requestJson<unknown>(config, {
        url,
        method: 'POST',
        body,
        headers,
        noAuth: true,
      });

      const response = provider.translateResponse(data, 'chat') as ChatResponse;
      const text = response.choices[0]?.message?.content || '';

      if (config.quiet || format === 'text') {
        console.log(text);
      } else {
        console.log(formatOutput(response, format));
      }
    }
  },
});
