import type { Provider } from './types';
import type {
  Capability,
  ChatRequest,
  ChatResponse,
  ChatChunk,
  Message,
} from '../canonical/types';
import { CLIError } from '../errors/base';
import { ExitCode } from '../errors/codes';

interface AnthropicMessage {
  role: 'user' | 'assistant';
  content: string | Array<{ type: string; text?: string }>;
}

interface AnthropicRequest {
  model: string;
  messages: AnthropicMessage[];
  max_tokens: number;
  system?: string;
  stream?: boolean;
  temperature?: number;
  top_p?: number;
}

interface AnthropicResponse {
  id: string;
  type: 'message';
  role: 'assistant';
  content: Array<{ type: string; text?: string }>;
  model: string;
  stop_reason: string;
  usage: { input_tokens: number; output_tokens: number };
}

interface AnthropicError {
  type?: string;
  error?: { type?: string; message: string };
}

function extractSystemPrompt(messages: Message[]): { system?: string; messages: Message[] } {
  const systemMsgs = messages.filter(m => m.role === 'system');
  const nonSystemMsgs = messages.filter(m => m.role !== 'system');
  const system = systemMsgs.length > 0
    ? systemMsgs.map(m => m.content).join('\n')
    : undefined;
  return { system, messages: nonSystemMsgs };
}

function fromAnthropicContent(content: AnthropicResponse['content']): string {
  return content
    .filter((b): b is { type: 'text'; text: string } => b.type === 'text')
    .map(b => b.text)
    .join('');
}

export const anthropicProvider: Provider = {
  id: 'anthropic',
  name: 'Anthropic',
  capabilities: ['chat'],
  defaultBaseUrl: 'https://api.anthropic.com',

  getAuthHeaders(apiKey: string): Record<string, string> {
    return {
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
    };
  },

  getEndpoint(capability: Capability, baseUrl: string): string {
    if (capability === 'chat') return `${baseUrl}/v1/messages`;
    throw new CLIError(`${capability} not supported for Anthropic`, ExitCode.USAGE);
  },

  getDefaultModel(capability: Capability): string | undefined {
    if (capability === 'chat') return 'claude-sonnet-4-6';
    return undefined;
  },

  translateRequest(req: ChatRequest, capability: 'chat'): unknown {
    const { system, messages } = extractSystemPrompt(req.messages);
    const body: AnthropicRequest = {
      model: req.model,
      messages: messages.map(m => ({ role: m.role as 'user' | 'assistant', content: m.content })),
      max_tokens: req.max_tokens ?? 4096,
      stream: req.stream ?? false,
    };
    if (system) body.system = system;
    if (req.temperature !== undefined) body.temperature = req.temperature;
    if (req.top_p !== undefined) body.top_p = req.top_p;
    return body;
  },

  translateResponse(data: unknown, _capability: 'chat'): ChatResponse {
    const errData = data as AnthropicError;
    if (errData.error) {
      throw new CLIError(`Anthropic: ${errData.error.message}`, ExitCode.GENERAL);
    }
    const resp = data as AnthropicResponse;
    return {
      id: resp.id,
      object: 'chat.completion',
      created: Math.floor(Date.now() / 1000),
      model: resp.model,
      choices: [{
        index: 0,
        message: { role: 'assistant', content: fromAnthropicContent(resp.content) },
        finish_reason: resp.stop_reason === 'end_turn' ? 'stop'
          : resp.stop_reason === 'max_tokens' ? 'length'
          : 'stop',
      }],
      usage: {
        prompt_tokens: resp.usage.input_tokens,
        completion_tokens: resp.usage.output_tokens,
        total_tokens: resp.usage.input_tokens + resp.usage.output_tokens,
      },
    };
  },

  parseStreamChunk(data: string): ChatChunk | null {
    if (data === '[DONE]') return null;
    try {
      const parsed = JSON.parse(data) as { type?: string; delta?: { type?: string; text?: string } };
      if (parsed.type === 'content_block_delta' && parsed.delta?.type === 'text_delta') {
        return {
          id: 'stream',
          object: 'chat.completion.chunk',
          created: Math.floor(Date.now() / 1000),
          model: '',
          choices: [{
            index: 0,
            delta: { content: parsed.delta.text },
            finish_reason: null,
          }],
        };
      }
      if (parsed.type === 'message_stop') {
        return {
          id: 'stream',
          object: 'chat.completion.chunk',
          created: Math.floor(Date.now() / 1000),
          model: '',
          choices: [{ index: 0, delta: {}, finish_reason: 'stop' }],
        };
      }
      return null;
    } catch {
      return null;
    }
  },

  mapError(status: number, body: unknown, _url: string): CLIError {
    const errData = body as AnthropicError;
    if (errData.error) {
      const { type, message } = errData.error;
      if (type === 'authentication_error') return new CLIError(`Auth failed: ${message}`, ExitCode.AUTH);
      if (type === 'rate_limit_error') return new CLIError(`Rate limit: ${message}`, ExitCode.QUOTA);
      if (type === 'invalid_request_error') return new CLIError(`Invalid request: ${message}`, ExitCode.USAGE);
      return new CLIError(`Anthropic: ${message}`, ExitCode.GENERAL);
    }
    if (status === 401) return new CLIError('Invalid API key', ExitCode.AUTH);
    if (status === 429) return new CLIError('Rate limit exceeded', ExitCode.QUOTA);
    return new CLIError(`HTTP ${status}`, ExitCode.GENERAL);
  },
};
