# MAX CLI: Multi-Provider Architecture Plan

## mmx-cli → MAX CLI Transformation

---

## 0. Design Decisions (Confirmed)

| Decision | Choice | Rationale |
|----------|--------|-----------|
| Canonical API format | OpenAI Chat Completions (typed subset) | De facto standard; most providers are OpenAI-compatible |
| Phase 1 providers | OpenAI, Anthropic, Google | Covers ~90% usage; 3 structurally different APIs validate abstraction |
| Phase 1.5 providers | Ollama, Groq, Together | All OpenAI-compatible — near-zero marginal cost |
| Custom provider support | OpenAI-compatible `--base-url` only | Covers vLLM, LocalAI, TGI, any OpenAI gateway |
| Config directory | `~/.max/` with auto-migration from `~/.mmx/` | Clean rebrand + zero data loss |
| CLI name | `max` only; old `mmx` package prints redirect | Clean break, no dual-name confusion |

---

## 1. Architecture Overview

### 1.1 Provider Adapter Pattern

Each provider implements a common adapter interface that translates between
the internal **canonical format** (OpenAI Chat Completions subset) and the
provider's native API.

```
┌─────────────┐     ┌──────────────┐     ┌──────────────┐
│   Command    │────▶│  Canonical   │────▶│   Provider   │──▶ API
│   (flags)    │     │  Request     │     │   Adapter    │
│              │◀────│  (OpenAI)    │◀────│              │◀── Response
└─────────────┘     └──────────────┘     └──────────────┘
```

### 1.2 Key Interfaces

```typescript
// src/providers/types.ts

/** Capability tag */
type Capability = 'chat' | 'image' | 'speech' | 'video' | 'music' | 'search' | 'vision';

/** OpenAI Chat Completions — internal canonical format */
interface ChatRequest {
  model: string;
  messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }>;
  max_tokens?: number;
  temperature?: number;
  top_p?: number;
  stream?: boolean;
  tools?: Array<{ type: 'function'; function: { name: string; description: string; parameters: Record<string, unknown> } }>;
}

interface ChatResponse {
  id: string;
  model: string;
  choices: Array<{ message: { role: 'assistant'; content: string }; finish_reason: string }>;
  usage: { prompt_tokens: number; completion_tokens: number; total_tokens: number };
}

interface ChatChunk {
  id: string;
  model: string;
  choices: Array<{ delta: { content?: string; role?: string }; finish_reason: string | null }>;
}

/** Per-provider adapter */
interface Provider {
  readonly id: string;                    // 'openai', 'anthropic', 'minimax', ...
  readonly name: string;                  // Display name
  readonly capabilities: Capability[];    // Supported capabilities
  readonly defaultBaseUrl: string;

  /** Build auth headers for this provider */
  getAuthHeaders(apiKey: string): Record<string, string>;

  /** Build the full URL for a capability */
  getEndpoint(capability: Capability, baseUrl: string): string;

  /** Translate canonical request → provider-native request body */
  translateRequest(req: ChatRequest, capability: Capability): unknown;

  /** Translate provider-native response → canonical response */
  translateResponse(data: unknown, capability: Capability): ChatResponse;

  /** Parse a single SSE chunk → canonical chunk (null = skip) */
  parseStreamChunk?(data: string): ChatChunk | null;

  /** Map provider-specific error → generic error code */
  mapError(status: number, body: unknown, url: string): CLIError;
}
```

### 1.3 Provider Registry

```typescript
// src/providers/registry.ts

interface ProviderRegistry {
  register(provider: Provider): void;
  get(id: string): Provider | undefined;
  list(): Provider[];
  getByCapability(cap: Capability): Provider[];
}

// Commands resolve provider from config:
const provider = registry.get(config.activeProvider);
const url = provider.getEndpoint('chat', config.baseUrl);
const headers = provider.getAuthHeaders(config.apiKey);
const body = provider.translateRequest(canonicalReq, 'chat');
```

### 1.4 Config Schema Evolution

```typescript
// BEFORE (minimax-only):
interface Config {
  apiKey?: string;
  region: 'global' | 'cn';
  baseUrl: string;
  defaultTextModel?: string;
}

// AFTER (multi-provider):
interface ProviderConfig {
  apiKey?: string;
  baseUrl?: string;
  defaultModel?: string;
  models?: Record<string, string>;  // capability → model mapping
}

interface Config {
  activeProvider: string;                    // 'minimax' | 'openai' | 'anthropic' | ...
  providers: Record<string, ProviderConfig>; // per-provider settings
  baseUrl: string;                           // resolved from active provider
  apiKey?: string;                           // resolved from active provider
  output: 'text' | 'json';
  timeout: number;
  // ... existing global flags
}

// Config file (~/.max/config.json):
interface ConfigFile {
  active_provider?: string;
  providers?: Record<string, {
    api_key?: string;
    base_url?: string;
    default_model?: string;
    default_chat_model?: string;
    default_image_model?: string;
    default_speech_model?: string;
  }>;
  output?: 'text' | 'json';
  timeout?: number;
}
```

### 1.5 CLI Flag Changes

```bash
# New: --provider flag (global)
max chat --provider openai --model gpt-4o --message "Hello"
max chat --provider anthropic --model claude-sonnet-4-5 --message "Hello"
max chat --provider minimax --model MiniMax-M2.7 --message "Hello"

# New: provider-scoped --base-url for custom endpoints
max chat --provider custom --base-url http://localhost:11434/v1 --model llama3

# Auth: per-provider env vars
OPENAI_API_KEY=sk-xxx
ANTHROPIC_API_KEY=sk-ant-xxx
GEMINI_API_KEY=xxx
MAX_API_KEY=sk-xxx  # fallback for any provider

# Config: per-provider defaults
max config set --key providers.openai.api_key --value sk-xxx
max config set --key providers.anthropic.default_model --value claude-sonnet-4-5
max config set --key active_provider --value openai
```

---

## 2. File Structure

### 2.1 New Files

```
src/
├── providers/
│   ├── types.ts              # Provider interface, canonical types
│   ├── registry.ts           # ProviderRegistry class
│   ├── factory.ts            # Provider factory from config
│   ├── minimax.ts            # MiniMax adapter (current API)
│   ├── openai.ts             # OpenAI adapter
│   ├── anthropic.ts          # Anthropic adapter
│   └── google.ts             # Google Gemini adapter
├── canonical/
│   ├── types.ts              # OpenAI-format canonical types
│   ├── chat.ts               # Chat request/response helpers
│   └── errors.ts             # Canonical error types
├── config/
│   └── migrate.ts            # ~/.mmx/ → ~/.max/ migration
```

### 2.2 Modified Files

```
src/
├── config/schema.ts          # Multi-provider Config interface
├── config/loader.ts          # Load provider-scoped config
├── config/paths.ts           # ~/.mmx → ~/.max
├── auth/resolver.ts          # Provider-aware credential resolution
├── client/http.ts            # Generic HTTP (remove base_resp check)
├── client/endpoints.ts       # DELETED (moved to provider adapters)
├── registry.ts               # Updated help text, --provider flag
├── command.ts                # Add --provider to GLOBAL_OPTIONS
├── types/api.ts              # DEPRECATED (replaced by canonical/ + providers/)
├── types/flags.ts            # Add provider field
├── errors/api.ts             # Provider-agnostic error mapping
├── commands/text/chat.ts     # Use provider abstraction
├── commands/image/generate.ts # Use provider abstraction
├── commands/speech/synthesize.ts # Use provider abstraction
├── commands/video/generate.ts # Use provider abstraction
├── commands/music/generate.ts # Use provider abstraction
├── commands/search/query.ts  # Use provider abstraction
├── commands/vision/describe.ts # Use provider abstraction
├── commands/auth/login.ts    # Provider-aware auth
├── commands/quota/show.ts    # Provider-aware quota
├── commands/config/show.ts   # Show all provider configs
├── commands/config/set.ts    # Support provider-scoped keys
└── main.ts                   # Provider resolution, migration
```

### 2.3 Deleted Files

```
src/client/endpoints.ts       # Moved to provider adapters
src/types/api.ts              # Replaced by canonical/ + provider-specific
src/commands/music/models.ts  # Provider-specific logic moved to minimax adapter
```

---

## 3. Provider Adapter Details

### 3.1 MiniMax Adapter

Preserves all current behavior. Maps canonical format to MiniMax's API.

```
Chat:     POST {baseUrl}/anthropic/v1/messages  (x-api-key header, Anthropic format)
Speech:   POST {baseUrl}/v1/t2a_v2              (Bearer, MiniMax format)
Image:    POST {baseUrl}/v1/image_generation     (Bearer, MiniMax format)
Video:    POST {baseUrl}/v1/video_generation     (Bearer, MiniMax format)
Music:    POST {baseUrl}/v1/music_generation     (Bearer, MiniMax format)
Search:   POST {baseUrl}/v1/coding_plan/search   (Bearer)
Vision:   POST {baseUrl}/v1/coding_plan/vlm      (Bearer)
Quota:    GET  {apiBaseUrl}/v1/token_plan/remains (Bearer)
```

Auth: Chat uses `x-api-key`; all others use `Bearer` token.
Error: `base_resp.status_code` mapping (1002, 1028, 1030, 2061).
Stream: SSE with Anthropic event types for chat; hex-encoded audio for speech.
Default models: MiniMax-M2.7 (chat), speech-2.8-hd (speech), image-01 (image), MiniMax-Hailuo-2.3 (video), music-2.6-free (music).

### 3.2 OpenAI Adapter

```
Chat:     POST {baseUrl}/v1/chat/completions    (Bearer)
Image:    POST {baseUrl}/v1/images/generations   (Bearer)
Speech:   POST {baseUrl}/v1/audio/speech         (Bearer)
```

Auth: `Authorization: Bearer {apiKey}`.
Error: Standard `{ error: { message, type, code } }`.
Stream: SSE with `data: {...}` chunks, `data: [DONE]` terminator.
Default models: gpt-4o (chat), dall-e-3 (image), tts-1-hd (speech).

### 3.3 Anthropic Adapter

```
Chat:     POST {baseUrl}/v1/messages             (x-api-key + anthropic-version)
```

Auth: `x-api-key` header + `anthropic-version: 2023-06-01`.
Error: `{ type: "error", error: { type, message } }`.
Stream: SSE with `content_block_start`, `content_block_delta`, `content_block_stop`, `message_stop`.
Default model: claude-sonnet-4-20250514.
Note: Anthropic only supports chat. Image/vision via base64 in messages.

### 3.4 Google Gemini Adapter

```
Chat:     POST {baseUrl}/v1beta/{model}:generateContent?key={apiKey}
Stream:   POST {baseUrl}/v1beta/{model}:streamGenerateContent?key={apiKey}
```

Auth: API key as URL query parameter `?key={apiKey}`.
Error: `{ error: { code, message, status } }`.
Stream: JSON array (not SSE) — each element is a `GenerateContentResponse`.
Default model: gemini-2.0-flash.
Note: Fundamentally different request shape (`contents` vs `messages`).

---

## 4. Implementation Phases

### Phase 1: Abstraction Layer + MiniMax Adapter (3-4 commits)

**Goal**: Introduce provider infrastructure without breaking existing behavior.

1. **`canonical/types.ts`** — OpenAI-format canonical types (ChatRequest, ChatResponse, ChatChunk)
2. **`providers/types.ts`** — Provider interface definition
3. **`providers/registry.ts`** — ProviderRegistry class
4. **`providers/minimax.ts`** — MiniMax adapter implementing Provider
   - Extracts logic from `client/endpoints.ts`, `commands/text/chat.ts` (Anthropic format translation), `errors/api.ts` (base_resp mapping), `commands/music/models.ts`
   - Maps canonical ChatRequest → Anthropic Messages format
   - Maps Anthropic SSE events → canonical ChatChunk
5. **`config/schema.ts`** — Extend Config for multi-provider
6. **`config/loader.ts`** — Load provider-aware config
7. **`command.ts`** — Add `--provider` to GLOBAL_OPTIONS
8. **`commands/text/chat.ts`** — Refactor to use provider abstraction
9. **Tests** — MiniMax adapter unit tests, integration test with chat command

**Verification**: `max text chat --provider minimax --message "Hello"` works identically to current `mmx text chat --message "Hello"`.

### Phase 2: OpenAI + Anthropic Adapters (2-3 commits)

1. **`providers/openai.ts`** — OpenAI adapter
   - Canonical format is identity for OpenAI (no translation needed for chat)
   - Image: `{prompt, n, size, response_format}` → `{url: string}`
   - Speech: POST to `/v1/audio/speech` returns raw binary
2. **`providers/anthropic.ts`** — Anthropic adapter
   - Chat: Canonical messages → Anthropic Messages format
   - Stream: Anthropic SSE events → canonical ChatChunk
3. **Update commands** — image, speech, vision to use provider abstraction
4. **Tests** — OpenAI and Anthropic adapter unit tests

**Verification**: `max chat --provider openai --model gpt-4o --message "Hello"` and `max chat --provider anthropic --model claude-sonnet-4-5 --message "Hello"` both work.

### Phase 3: Google + Config Migration (2-3 commits)

1. **`providers/google.ts`** — Google Gemini adapter
   - Chat: Canonical messages → Gemini `contents` format
   - Stream: JSON array → canonical ChatChunk
2. **`config/migrate.ts`** — ~/.mmx/ → ~/.max/ auto-migration
3. **`config/paths.ts`** — Change from `~/.mmx/` to `~/.max/`
4. **`commands/config/set.ts`** — Support `providers.openai.api_key` etc.
5. **`commands/auth/login.ts`** — Provider-aware login
   - `max auth login --provider openai --api-key sk-xxx`
   - `max auth login --provider anthropic --api-key sk-ant-xxx`
6. **Update help text** — Reflect multi-provider in all help output
7. **Tests** — Google adapter, config migration

**Verification**: Config migration works; `max chat --provider google --model gemini-2.0-flash --message "Hello"` works.

### Phase 4: OpenAI-Compatible Providers (1-2 commits)

1. **`providers/openai.ts`** — Already handles OpenAI-compatible endpoints
   - Ollama: `--provider ollama --base-url http://localhost:11434/v1 --model llama3`
   - Groq: `--provider groq` (uses api.groq.com, OpenAI format)
   - Together: `--provider together` (uses api.together.xyz, OpenAI format)
2. **Register Ollama, Groq, Together as OpenAI-compatible aliases**
   - Each just sets default base URL; adapter is identical to OpenAI
3. **`commands/video/generate.ts`** — Refactor to provider abstraction
4. **`commands/music/generate.ts`** — Refactor to provider abstraction (MiniMax-only)
5. **`commands/search/query.ts`** — Refactor (MiniMax-only)
6. **`commands/quota/show.ts`** — Provider-aware quota
7. **Tests** — Ollama integration test (if local)

**Verification**: `max chat --provider ollama --model llama3 --message "Hello"` works against local Ollama.

### Phase 5: Polish + Release (1-2 commits)

1. **`commands/config/show.ts`** — Show all configured providers
2. **`commands/help.ts`** — Updated API docs links per provider
3. **Error messages** — Provider-aware error hints
4. **README + docs** — Multi-provider documentation
5. **Package rename** — `mmx-cli` → `max-cli`, bin `mmx` → `max`
6. **Final `mmx-cli` publish** — Deprecation notice + redirect to `max-cli`
7. **End-to-end tests** — Full provider matrix

---

## 5. Migration Strategy

### 5.1 Config File Migration

```typescript
// src/config/migrate.ts
export function migrateFromMmx(): void {
  const oldDir = resolve(homedir(), '.mmx');
  const newDir = resolve(homedir(), '.max');

  if (existsSync(newDir) || !existsSync(oldDir)) return;

  copySync(oldDir, newDir);

  // Transform old config to new format
  const oldConfig = JSON.parse(readFileSync(join(newDir, 'config.json'), 'utf-8'));
  const newConfig = {
    active_provider: 'minimax',
    providers: {
      minimax: {
        api_key: oldConfig.api_key,
        base_url: oldConfig.base_url,
        default_chat_model: oldConfig.default_text_model,
        default_speech_model: oldConfig.default_speech_model,
        default_video_model: oldConfig.default_video_model,
      }
    },
    output: oldConfig.output,
    timeout: oldConfig.timeout,
  };
  writeFileSync(join(newDir, 'config.json'), JSON.stringify(newConfig, null, 2));
}
```

### 5.2 Backward Compatibility

| Aspect | Strategy |
|--------|----------|
| Config file | Auto-migrate `~/.mmx/` → `~/.max/` on first run |
| Environment vars | `MINIMAX_API_KEY` still works (mapped to providers.minimax.api_key) |
| Default behavior | `max chat --message "Hello"` defaults to `active_provider` (minimax if migrated) |
| Commands | All existing commands work identically with `--provider minimax` |
| Package | Final `mmx-cli` release prints deprecation + redirect to `max-cli` |
| Bin name | `mmx` command removed; `max` is the new binary |

### 5.3 Breaking Changes

- Binary name: `mmx` → `max` (mitigated by deprecation notice)
- Config path: `~/.mmx/` → `~/.max/` (mitigated by auto-migration)
- Package name: `mmx-cli` → `max-cli` (mitigated by npm deprecation notice)
- Config schema: `api_key` at root → `providers.minimax.api_key` (mitigated by migration)

---

## 6. Command Updates

### 6.1 Before (Direct API calls)

```typescript
// src/commands/text/chat.ts (current)
const url = chatEndpoint(config.baseUrl);          // hardcoded minimax path
const response = await requestJson<ChatResponse>(config, {
  url,
  method: 'POST',
  body: { model, messages, max_tokens },           // Anthropic format
  authStyle: 'x-api-key',                          // hardcoded
});
const text = extractText(response.content);         // Anthropic response shape
```

### 6.2 After (Provider abstraction)

```typescript
// src/commands/text/chat.ts (after)
const provider = getProvider(config);               // resolves from --provider / config
const canonicalReq: ChatRequest = { model, messages, max_tokens, stream };
const nativeBody = provider.translateRequest(canonicalReq, 'chat');
const url = provider.getEndpoint('chat', config.baseUrl);
const headers = provider.getAuthHeaders(config.apiKey);

if (shouldStream) {
  const res = await request(config, { url, method: 'POST', body: nativeBody, headers });
  for await (const event of parseSSE(res)) {
    const chunk = provider.parseStreamChunk(event.data);
    if (chunk?.choices[0]?.delta.content) process.stdout.write(chunk.choices[0].delta.content);
  }
} else {
  const res = await fetch(url, { method: 'POST', headers, body: JSON.stringify(nativeBody) });
  const data = await res.json();
  const response = provider.translateResponse(data, 'chat');
  console.log(response.choices[0].message.content);
}
```

### 6.3 Command-Specific Notes

| Command | Providers | Notes |
|---------|-----------|-------|
| `chat` | All | Universal; provider handles format differences |
| `image` | OpenAI, MiniMax, Google | Different response shapes (URLs vs base64) |
| `speech` | OpenAI, MiniMax | Different audio formats (raw binary vs hex SSE) |
| `video` | MiniMax only | Keep as-is; warn if provider doesn't support it |
| `music` | MiniMax only | Keep as-is; warn if provider doesn't support it |
| `search` | MiniMax only | Keep as-is |
| `vision` | All (via chat) | Vision = chat with image content; provider handles format |
| `quota` | MiniMax, OpenAI | Provider-specific |
| `auth login` | All | Provider-aware credential storage |

---

## 7. Atomic Commit Strategy

Each commit is self-contained, passes lint + typecheck + tests.

```
Phase 1 — Abstraction Layer:
  1. feat(providers): add canonical types and provider interface
  2. feat(providers): add provider registry
  3. feat(providers): add minimax provider adapter
  4. feat(config): extend config schema for multi-provider
  5. feat(chat): refactor text chat to use provider abstraction
  6. test(providers): minimax adapter unit tests + chat integration test

Phase 2 — OpenAI + Anthropic:
  7. feat(providers): add openai provider adapter
  8. feat(providers): add anthropic provider adapter
  9. feat(image): refactor image generate to use provider abstraction
  10. feat(speech): refactor speech synthesize to use provider abstraction
  11. test(providers): openai + anthropic adapter unit tests

Phase 3 — Google + Migration:
  12. feat(providers): add google gemini provider adapter
  13. feat(config): add ~/.mmx/ → ~/.max/ auto-migration
  14. feat(config): change config path to ~/.max/
  15. feat(auth): provider-aware auth login
  16. test(providers): google adapter unit tests, migration tests

Phase 4 — Compat Providers:
  17. feat(providers): add ollama/groq/together as openai-compatible aliases
  18. feat(video): refactor video generate to use provider abstraction
  19. feat(music): refactor music generate to use provider abstraction
  20. feat(search): refactor search query to use provider abstraction
  21. feat(quota): provider-aware quota display

Phase 5 — Polish:
  22. feat(config): show all configured providers in config show
  23. feat(help): update help text for multi-provider
  24. chore: package rename mmx-cli → max-cli
  25. chore: publish final mmx-cli with deprecation notice
  26. docs: multi-provider README + usage guide
  27. test(e2e): full provider matrix end-to-end tests
```

---

## 8. TDD Strategy

### 8.1 Test Categories

| Category | What | When |
|----------|------|------|
| **Unit: Provider adapters** | `translateRequest`, `translateResponse`, `parseStreamChunk`, `mapError` | Each adapter commit |
| **Unit: Registry** | Register, get, list, getByCapability | Commit 2 |
| **Unit: Config** | Schema parsing, migration, provider resolution | Commits 4, 13 |
| **Integration: Commands** | Chat/image/speech with each provider (mock HTTP) | After each provider |
| **E2E: Provider matrix** | Real API calls with test keys (CI secrets) | Phase 5 |

### 8.2 Test Structure

```
test/
├── providers/
│   ├── minimax.test.ts       # MiniMax adapter: request/response translation
│   ├── openai.test.ts        # OpenAI adapter: request/response translation
│   ├── anthropic.test.ts     # Anthropic adapter: request/response translation
│   ├── google.test.ts        # Google adapter: request/response translation
│   ├── registry.test.ts      # Registry: register/get/list
│   └── factory.test.ts       # Factory: config → provider resolution
├── canonical/
│   └── chat.test.ts          # Canonical type validation
├── config/
│   ├── schema.test.ts        # Multi-provider config parsing
│   └── migrate.test.ts       # ~/.mmx → ~/.max migration
├── commands/
│   ├── chat.test.ts          # Chat command with mock providers
│   ├── image.test.ts         # Image command with mock providers
│   └── speech.test.ts        # Speech command with mock providers
└── fixtures/
    ├── openai-responses.json   # OpenAI API response samples
    ├── anthropic-responses.json # Anthropic API response samples
    ├── google-responses.json   # Google API response samples
    └── minimax-responses.json  # MiniMax API response samples
```

### 8.3 Example Test: MiniMax Adapter

```typescript
import { describe, it, expect } from 'bun:test';
import { minimaxProvider } from '../../src/providers/minimax';
import type { ChatRequest } from '../../src/canonical/types';

describe('minimax adapter', () => {
  it('should translate canonical chat request to Anthropic format', () => {
    const canonical: ChatRequest = {
      model: 'MiniMax-M2.7',
      messages: [{ role: 'user', content: 'Hello' }],
      max_tokens: 100,
      stream: false,
    };
    const native = minimaxProvider.translateRequest(canonical, 'chat');
    expect(native).toEqual({
      model: 'MiniMax-M2.7',
      messages: [{ role: 'user', content: 'Hello' }],
      max_tokens: 100,
      stream: false,
    });
  });

  it('should use x-api-key header for auth', () => {
    const headers = minimaxProvider.getAuthHeaders('sk-test123');
    expect(headers['x-api-key']).toBe('sk-test123');
    expect(headers['Authorization']).toBeUndefined();
  });

  it('should parse Anthropic SSE chunk to canonical format', () => {
    const sse = JSON.stringify({
      type: 'content_block_delta',
      index: 0,
      delta: { type: 'text_delta', text: 'Hello' },
    });
    const chunk = minimaxProvider.parseStreamChunk(sse);
    expect(chunk?.choices[0].delta.content).toBe('Hello');
  });

  it('should map base_resp status_code 1002 to CONTENT_FILTER', () => {
    const error = minimaxProvider.mapError(200, {
      base_resp: { status_code: 1002, status_msg: 'Sensitive content' },
    });
    expect(error.exitCode).toBe(10); // CONTENT_FILTER
  });
});
```

### 8.4 Example Test: OpenAI Adapter

```typescript
describe('openai adapter', () => {
  it('should use Bearer auth', () => {
    const headers = openaiProvider.getAuthHeaders('sk-test123');
    expect(headers['Authorization']).toBe('Bearer sk-test123');
  });

  it('should return canonical request as-is (identity)', () => {
    const canonical: ChatRequest = {
      model: 'gpt-4o',
      messages: [{ role: 'user', content: 'Hello' }],
      max_tokens: 100,
    };
    const native = openaiProvider.translateRequest(canonical, 'chat');
    expect(native).toEqual(canonical); // No translation needed
  });

  it('should parse SSE chunk to canonical format', () => {
    const sse = JSON.stringify({
      id: 'chatcmpl-123',
      model: 'gpt-4o',
      choices: [{ delta: { content: 'Hello' }, finish_reason: null }],
    });
    const chunk = openaiProvider.parseStreamChunk(sse);
    expect(chunk?.choices[0].delta.content).toBe('Hello');
  });
});
```

---

## 9. Risk Assessment

| Risk | Impact | Mitigation |
|------|--------|------------|
| Anthropic format drift from canonical | Medium | Pin `anthropic-version` header; adapter absorbs changes |
| Google streaming is non-SSE (JSON array) | Medium | Google adapter handles both SSE and JSON array in `parseStreamChunk` |
| Config migration data loss | High | Copy first, then transform; keep `~/.mmx/` untouched |
| MiniMax chat uses Anthropic format, not OpenAI | Medium | MiniMax adapter translates Anthropic↔OpenAI in adapter |
| Provider-specific features (music, video) | Medium | Capability system; commands check `provider.capabilities` before executing |
| Breaking change for existing users | High | Auto-migration + deprecation notice + 6-month `mmx-cli` support window |

---

## 10. Success Criteria

1. `max chat --provider openai --model gpt-4o --message "Hello"` works
2. `max chat --provider anthropic --model claude-sonnet-4-5 --message "Hello"` works
3. `max chat --provider google --model gemini-2.0-flash --message "Hello"` works
4. `max chat --provider minimax --model MiniMax-M2.7 --message "Hello"` works (backward compat)
5. `max chat --provider ollama --base-url http://localhost:11434/v1 --model llama3 --message "Hello"` works
6. All existing `mmx` commands work under `max` with `--provider minimax`
7. Config auto-migrates from `~/.mmx/` to `~/.max/` without data loss
8. `max auth login --provider openai --api-key sk-xxx` stores provider-scoped credentials
9. `max config show` displays all configured providers
10. `bun run lint && bun run typecheck && bun test` all pass after each commit
