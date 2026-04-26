import type { CLIError } from '../errors/base';
import type {
  Capability,
  ChatRequest,
  ChatResponse,
  ChatChunk,
  ImageRequest,
  ImageResponse,
  SpeechRequest,
} from '../canonical/types';

export interface Provider {
  readonly id: string;
  readonly name: string;
  readonly capabilities: Capability[];
  readonly defaultBaseUrl: string;

  getAuthHeaders(apiKey: string): Record<string, string>;

  getEndpoint(capability: Capability, baseUrl: string): string;

  getDefaultModel(capability: Capability): string | undefined;

  translateRequest(req: ChatRequest | ImageRequest | SpeechRequest, capability: Capability): unknown;

  translateResponse(data: unknown, capability: Capability): ChatResponse | ImageResponse;

  parseStreamChunk?(data: string): ChatChunk | null;

  mapError(status: number, body: unknown, url: string): CLIError;
}
