import type { Provider } from './types';
import type {
  Capability,
  ChatRequest,
  ChatResponse,
  ChatChunk,
  ImageRequest,
  ImageResponse,
  SpeechRequest,
  Message,
} from '../canonical/types';
import { CLIError } from '../errors/base';
import { ExitCode } from '../errors/codes';

interface AnthropicMessage {
  role: 'user' | 'assistant';
  content: string | Array<{ type: string; text?: string; [key: string]: unknown }>;
}

interface AnthropicRequest {
  model: string;
  messages: AnthropicMessage[];
  max_tokens: number;
  system?: string;
  stream?: boolean;
  temperature?: number;
  top_p?: number;
  tools?: Array<{
    name: string;
    description?: string;
    input_schema: Record<string, unknown>;
  }>;
}

interface AnthropicResponse {
  id: string;
  type: 'message';
  role: 'assistant';
  content: Array<{ type: string; text?: string; thinking?: string; [key: string]: unknown }>;
  model: string;
  stop_reason: string;
  usage: { input_tokens: number; output_tokens: number };
}

interface MiniMaxBaseResp {
  status_code: number;
  status_msg: string;
}

interface MiniMaxResponseWrapper {
  base_resp?: MiniMaxBaseResp;
}

function extractSystemPrompt(messages: Message[]): { system?: string; messages: Message[] } {
  const systemMsgs = messages.filter(m => m.role === 'system');
  const nonSystemMsgs = messages.filter(m => m.role !== 'system');
  const system = systemMsgs.length > 0
    ? systemMsgs.map(m => m.content).join('\n')
    : undefined;
  return { system, messages: nonSystemMsgs };
}

function toAnthropicMessages(messages: Message[]): AnthropicMessage[] {
  return messages.map(m => ({
    role: m.role as 'user' | 'assistant',
    content: m.content,
  }));
}

function fromAnthropicContent(content: AnthropicResponse['content']): string {
  return content
    .filter((b): b is { type: 'text'; text: string } => b.type === 'text')
    .map(b => b.text)
    .join('');
}

export const minimaxProvider: Provider = {
  id: 'minimax',
  name: 'MiniMax',
  capabilities: ['chat', 'image', 'speech', 'video', 'music', 'search', 'vision'],
  defaultBaseUrl: 'https://api.minimax.io',

  getAuthHeaders(_apiKey: string): Record<string, string> {
    return { 'x-api-key': _apiKey };
  },

  getEndpoint(capability: Capability, baseUrl: string): string {
    switch (capability) {
      case 'chat': return `${baseUrl}/anthropic/v1/messages`;
      case 'image': return `${baseUrl}/v1/image_generation`;
      case 'speech': return `${baseUrl}/v1/t2a_v2`;
      case 'video': return `${baseUrl}/v1/video_generation`;
      case 'music': return `${baseUrl}/v1/music_generation`;
      case 'search': return `${baseUrl}/v1/coding_plan/search`;
      case 'vision': return `${baseUrl}/v1/coding_plan/vlm`;
      default:
        throw new CLIError(`Unsupported capability: ${capability}`, ExitCode.USAGE);
    }
  },

  getDefaultModel(capability: Capability): string | undefined {
    const defaults: Record<string, string> = {
      chat: 'MiniMax-M2.7',
      image: 'image-01',
      speech: 'speech-2.8-hd',
      video: 'MiniMax-Hailuo-2.3',
      music: 'music-2.6',
    };
    return defaults[capability];
  },

  translateRequest(req: ChatRequest | ImageRequest | SpeechRequest, capability: Capability): unknown {
    if (capability === 'chat') {
      const chatReq = req as ChatRequest;
      const { system, messages } = extractSystemPrompt(chatReq.messages);
      const body: AnthropicRequest = {
        model: chatReq.model,
        messages: toAnthropicMessages(messages),
        max_tokens: chatReq.max_tokens ?? 4096,
        stream: chatReq.stream ?? false,
      };
      if (system) body.system = system;
      if (chatReq.temperature !== undefined) body.temperature = chatReq.temperature;
      if (chatReq.top_p !== undefined) body.top_p = chatReq.top_p;
      if (chatReq.tools) {
        body.tools = chatReq.tools.map(t => ({
          name: t.function.name,
          description: t.function.description,
          input_schema: t.function.parameters,
        }));
      }
      return body;
    }

    if (capability === 'image') {
      const imgReq = req as ImageRequest;
      return {
        model: imgReq.model || 'image-01',
        prompt: imgReq.prompt,
        n: imgReq.n ?? 1,
      };
    }

    if (capability === 'speech') {
      const speechReq = req as SpeechRequest;
      return {
        model: speechReq.model,
        text: speechReq.input,
        voice_setting: { voice_id: speechReq.voice },
        audio_setting: { format: speechReq.response_format ?? 'mp3' },
      };
    }

    return req;
  },

  translateResponse(data: unknown, capability: Capability): ChatResponse | ImageResponse {
    const wrapper = data as MiniMaxResponseWrapper;

    if (wrapper.base_resp && wrapper.base_resp.status_code !== 0) {
      throw this.mapError(200, data, '');
    }

    if (capability === 'chat') {
      const anthropicResp = data as AnthropicResponse;
      return {
        id: anthropicResp.id,
        object: 'chat.completion',
        created: Math.floor(Date.now() / 1000),
        model: anthropicResp.model,
        choices: [{
          index: 0,
          message: { role: 'assistant', content: fromAnthropicContent(anthropicResp.content) },
          finish_reason: anthropicResp.stop_reason === 'end_turn' ? 'stop'
            : anthropicResp.stop_reason === 'max_tokens' ? 'length'
            : 'stop',
        }],
        usage: {
          prompt_tokens: anthropicResp.usage.input_tokens,
          completion_tokens: anthropicResp.usage.output_tokens,
          total_tokens: anthropicResp.usage.input_tokens + anthropicResp.usage.output_tokens,
        },
      };
    }

    return data as ImageResponse;
  },

  parseStreamChunk(data: string): ChatChunk | null {
    if (data === '[DONE]') return null;

    let parsed: { type?: string; delta?: { type?: string; text?: string }; content_block?: { type?: string; text?: string } };
    try {
      parsed = JSON.parse(data);
    } catch {
      return null;
    }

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

    if (parsed.type === 'content_block_start' && parsed.content_block?.type === 'text') {
      return {
        id: 'stream',
        object: 'chat.completion.chunk',
        created: Math.floor(Date.now() / 1000),
        model: '',
        choices: [{
          index: 0,
          delta: { role: 'assistant', content: '' },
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
  },

  mapError(status: number, body: unknown, _url: string): CLIError {
    const wrapper = body as MiniMaxResponseWrapper;
    const baseResp = wrapper.base_resp;

    if (baseResp) {
      switch (baseResp.status_code) {
        case 1002:
        case 1039:
          return new CLIError(
            `Content filtered: ${baseResp.status_msg}`,
            ExitCode.CONTENT_FILTER,
          );
        case 1028:
        case 1030:
          return new CLIError(
            `Quota exhausted: ${baseResp.status_msg}`,
            ExitCode.QUOTA,
            'Check your plan at platform.minimax.io',
          );
        case 2061:
          return new CLIError(
            `Model not available: ${baseResp.status_msg}`,
            ExitCode.QUOTA,
            'This model requires a different plan',
          );
        default:
          return new CLIError(
            `API error: ${baseResp.status_msg} (code: ${baseResp.status_code})`,
            ExitCode.GENERAL,
          );
      }
    }

    if (status === 401 || status === 403) {
      return new CLIError('API key rejected', ExitCode.AUTH, 'max auth login --provider minimax');
    }
    if (status === 429) {
      return new CLIError('Rate limit exceeded', ExitCode.QUOTA);
    }
    if (status === 408 || status === 504) {
      return new CLIError('Request timed out', ExitCode.TIMEOUT);
    }

    return new CLIError(`HTTP ${status} error`, ExitCode.GENERAL);
  },
};
