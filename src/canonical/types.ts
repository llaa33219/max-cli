export type MessageRole = 'system' | 'user' | 'assistant';

export interface Message {
  role: MessageRole;
  content: string;
}

export interface ToolFunction {
  name: string;
  description: string;
  parameters: Record<string, unknown>;
}

export interface Tool {
  type: 'function';
  function: ToolFunction;
}

export interface ToolChoiceFunction {
  type: 'function';
  function: { name: string };
}

export type ToolChoice = 'auto' | 'none' | 'required' | ToolChoiceFunction;

export interface ChatRequest {
  model: string;
  messages: Message[];
  max_tokens?: number;
  temperature?: number;
  top_p?: number;
  stream?: boolean;
  stop?: string | string[];
  tools?: Tool[];
  tool_choice?: ToolChoice;
  response_format?: { type: 'text' | 'json_object' };
}

export interface ChatChoice {
  index: number;
  message: Message;
  finish_reason: 'stop' | 'length' | 'tool_calls' | 'content_filter' | null;
}

export interface Usage {
  prompt_tokens: number;
  completion_tokens: number;
  total_tokens: number;
}

export interface ChatResponse {
  id: string;
  object: 'chat.completion';
  created: number;
  model: string;
  choices: ChatChoice[];
  usage: Usage;
}



export interface ChatChunkChoice {
  index: number;
  delta: {
    role?: MessageRole;
    content?: string;
    tool_calls?: Array<{
      index: number;
      id?: string;
      type?: 'function';
      function?: {
        name?: string;
        arguments?: string;
      };
    }>;
  };
  finish_reason: 'stop' | 'length' | 'tool_calls' | null;
}

export interface ChatChunk {
  id: string;
  object: 'chat.completion.chunk';
  created: number;
  model: string;
  choices: ChatChunkChoice[];
  usage?: Usage;
}

export interface ImageRequest {
  model: string;
  prompt: string;
  n?: number;
  size?: string;
  quality?: 'standard' | 'hd';
  response_format?: 'url' | 'b64_json';
}

export interface ImageData {
  url?: string;
  b64_json?: string;
  revised_prompt?: string;
}

export interface ImageResponse {
  created: number;
  data: ImageData[];
}

export interface SpeechRequest {
  model: string;
  input: string;
  voice: string;
  response_format?: 'mp3' | 'opus' | 'aac' | 'flac' | 'wav' | 'pcm';
  speed?: number;
}

export interface ProviderError {
  provider: string;
  code: string;
  message: string;
  status?: number;
  raw?: unknown;
}

export type Capability = 'chat' | 'image' | 'speech' | 'video' | 'music' | 'search' | 'vision';

export interface ProviderConfig {
  api_key?: string;
  base_url?: string;
  default_model?: string;
  default_chat_model?: string;
  default_image_model?: string;
  default_speech_model?: string;
  default_video_model?: string;
  default_music_model?: string;
}

export interface ConfigFile {
  active_provider?: string;
  providers?: Record<string, ProviderConfig>;
  output?: 'text' | 'json';
  timeout?: number;
}
