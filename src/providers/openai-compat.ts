import type { Provider } from './types';
import type {
  Capability,
  ChatRequest,
  ChatResponse,
  ChatChunk,
  ImageRequest,
  ImageResponse,
  SpeechRequest,
} from '../canonical/types';
import { CLIError } from '../errors/base';
import { ExitCode } from '../errors/codes';

interface ProviderError {
  error?: {
    message: string;
    type?: string;
    code?: string;
  };
}

export function createOpenAICompatibleProvider(config: {
  id: string;
  name: string;
  defaultBaseUrl: string;
  capabilities?: Capability[];
  chatPath?: string;
  imagePath?: string;
  speechPath?: string;
  defaultModels?: {
    chat?: string;
    image?: string;
    speech?: string;
    video?: string;
    music?: string;
  };
}): Provider {
  const capabilities = config.capabilities ?? ['chat'];
  const chatPath = config.chatPath ?? '/v1/chat/completions';
  const imagePath = config.imagePath ?? '/v1/images/generations';
  const speechPath = config.speechPath ?? '/v1/audio/speech';

  return {
    id: config.id,
    name: config.name,
    capabilities,
    defaultBaseUrl: config.defaultBaseUrl,

    getAuthHeaders(apiKey: string): Record<string, string> {
      return { 'Authorization': `Bearer ${apiKey}` };
    },

    getEndpoint(capability: Capability, baseUrl: string): string {
      switch (capability) {
        case 'chat': return `${baseUrl}${chatPath}`;
        case 'image': return `${baseUrl}${imagePath}`;
        case 'speech': return `${baseUrl}${speechPath}`;
        default:
          throw new CLIError(`${capability} not supported for ${config.name}`, ExitCode.USAGE);
      }
    },

    getDefaultModel(capability: Capability): string | undefined {
      return config.defaultModels?.[capability as keyof typeof config.defaultModels];
    },

    translateRequest(req: ChatRequest | ImageRequest | SpeechRequest, capability: Capability): unknown {
      if (capability === 'chat') {
        const chatReq = req as ChatRequest;
        return {
          model: chatReq.model,
          messages: chatReq.messages,
          max_tokens: chatReq.max_tokens,
          temperature: chatReq.temperature,
          top_p: chatReq.top_p,
          stream: chatReq.stream,
          stop: chatReq.stop,
          tools: chatReq.tools,
          tool_choice: chatReq.tool_choice,
          response_format: chatReq.response_format,
        };
      }
      if (capability === 'image') {
        const imgReq = req as ImageRequest;
        return {
          model: imgReq.model || config.defaultModels?.image || 'dall-e-3',
          prompt: imgReq.prompt,
          n: imgReq.n ?? 1,
          size: imgReq.size || '1024x1024',
          quality: imgReq.quality,
          response_format: imgReq.response_format || 'url',
        };
      }
      if (capability === 'speech') {
        const speechReq = req as SpeechRequest;
        return {
          model: speechReq.model || config.defaultModels?.speech || 'tts-1',
          input: speechReq.input,
          voice: speechReq.voice,
          response_format: speechReq.response_format || 'mp3',
          speed: speechReq.speed,
        };
      }
      return req;
    },

    translateResponse(data: unknown, _capability: Capability): ChatResponse | ImageResponse {
      const errData = data as ProviderError;
      if (errData.error) {
        throw new CLIError(
          `${config.name}: ${errData.error.message}`,
          ExitCode.GENERAL,
        );
      }
      return data as ChatResponse | ImageResponse;
    },

    parseStreamChunk(data: string): ChatChunk | null {
      if (data === '[DONE]') return null;
      try {
        const parsed = JSON.parse(data) as ChatChunk;
        if (parsed.choices && parsed.choices.length > 0) {
          return parsed;
        }
        return null;
      } catch {
        return null;
      }
    },

    mapError(status: number, body: unknown, _url: string): CLIError {
      const errData = body as ProviderError;
      if (errData.error) {
        const { message, type, code } = errData.error;
        if (code === 'invalid_api_key' || type === 'authentication_error') {
          return new CLIError(`Auth failed: ${message}`, ExitCode.AUTH);
        }
        if (code === 'rate_limit_exceeded' || type === 'rate_limit_error') {
          return new CLIError(`Rate limit: ${message}`, ExitCode.QUOTA);
        }
        return new CLIError(`${config.name}: ${message}`, ExitCode.GENERAL);
      }
      if (status === 401) return new CLIError('Invalid API key', ExitCode.AUTH);
      if (status === 429) return new CLIError('Rate limit exceeded', ExitCode.QUOTA);
      if (status === 408 || status === 504) return new CLIError('Request timeout', ExitCode.TIMEOUT);
      return new CLIError(`HTTP ${status}`, ExitCode.GENERAL);
    },
  };
}
