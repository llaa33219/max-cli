---
name: max-cli
description: Use max to generate text, images, video, speech, and music via 40+ AI providers (OpenAI, Anthropic, MiniMax, DeepSeek, etc.). Use when the user wants to create media content, chat with AI models, or manage multi-provider AI resources from the terminal.
---

# MAX CLI — Agent Skill Guide

Use `max` to generate text, images, video, speech, music via 40+ AI providers.

## Prerequisites

```bash
# Install
npm install -g @llaa33219/max-cli

# Auth for any provider
max auth login --provider openai --api-key sk-xxxxx
max auth login --provider anthropic --api-key sk-ant-xxxxx
max auth login --provider minimax --api-key sk-xxxxx

# Or pass per-call
max text chat --provider openai --api-key sk-xxxxx --message "Hello"
```

## Provider Selection

Always specify `--provider` for multi-provider support:

```bash
max text chat --provider openai --message "Hello"
max text chat --provider anthropic --message "Hello"
max text chat --provider deepseek --message "Hello"
```

---

## Agent Flags

Always use these flags in non-interactive (agent/CI) contexts:

| Flag | Purpose |
|---|---|
| `--provider <name>` | AI provider (required for multi-provider) |
| `--model <model>` | Model ID (provider-specific) |
| `--non-interactive` | Fail fast on missing args instead of prompting |
| `--quiet` | Suppress spinners/progress; stdout is pure data |
| `--output json` | Machine-readable JSON output |
| `--async` | Return task ID immediately (video generation) |
| `--dry-run` | Preview the API request without executing |

---

## Commands

### text chat

Chat completion with any provider.

```bash
max text chat --provider <name> --message <text> [flags]
```

| Flag | Type | Description |
|---|---|---|
| `--provider <name>` | string, **required** | Provider: openai, anthropic, minimax, deepseek, etc. |
| `--message <text>` | string, **required**, repeatable | Message text. Prefix with `role:` to set role |
| `--messages-file <path>` | string | JSON file with messages array. Use `-` for stdin |
| `--system <text>` | string | System prompt |
| `--model <model>` | string | Model ID (provider-specific) |
| `--max-tokens <n>` | number | Max tokens (default: 4096) |
| `--temperature <n>` | number | Sampling temperature |
| `--stream` | boolean | Stream tokens |

**Provider-specific defaults:**
- OpenAI: `gpt-5.4`
- Anthropic: `claude-sonnet-4-6`
- MiniMax: `MiniMax-M2.7`
- DeepSeek: `deepseek-v4-pro`
- Moonshot: `kimi-k2.6`
- Zhipu: `glm-5.1`
- Alibaba: `qwen3.6-plus`
- xAI: `grok-4.20`

```bash
# OpenAI
max text chat --provider openai --message "Hello" --output json --quiet

# Anthropic
max text chat --provider anthropic --model claude-sonnet-4-6 --message "Hello"

# DeepSeek
max text chat --provider deepseek --message "Hello"

# Multi-turn
max text chat --provider openai \
  --system "You are a coding assistant." \
  --message "user:Write fizzbuzz in Python" \
  --output json
```

---

### image generate

Generate images (supports: OpenAI, xAI, MiniMax, Replicate, Together AI).

```bash
max image generate --provider <name> --prompt <text> [flags]
```

| Provider | Default Model |
|----------|---------------|
| OpenAI | `gpt-image-2` |
| xAI | `grok-imagine-image` |
| MiniMax | `image-01` |
| Replicate | `black-forest-labs/flux-1.1-pro` |

```bash
max image generate --provider openai --prompt "A cat" --output json --quiet
max image generate --provider xai --prompt "A sunset"
max image generate --provider minimax --prompt "Logo" --out-dir ./gen/ --quiet
```

---

### video generate

Generate video (supports: MiniMax, xAI, Together AI, Replicate).

```bash
max video generate --provider <name> --prompt <text> [flags]
```

| Provider | Default Model |
|----------|---------------|
| MiniMax | `MiniMax-Hailuo-2.3` |
| xAI | `grok-imagine-video` |
| Together AI | `google/veo-3.0` |

```bash
max video generate --provider minimax --prompt "Ocean waves" --async --quiet
max video generate --provider xai --prompt "A robot" --download robot.mp4
```

---

### speech synthesize

Text-to-speech (supports: OpenAI, MiniMax, Mistral, Groq, TTS.ai, Xiaomi).

```bash
max speech synthesize --provider <name> --text <text> [flags]
```

| Provider | Default Model |
|----------|---------------|
| OpenAI | `gpt-4o-mini-tts` |
| MiniMax | `speech-2.8-hd` |
| Mistral | `voxtral-tts-26.03` |
| Groq | `playai-tts` |
| TTS.ai | `kokoro` |
| Xiaomi | `mimo-v2.5-tts` |

```bash
max speech synthesize --provider openai --text "Hello" --out hello.mp3
max speech synthesize --provider minimax --text "Hello" --out hello.mp3
max speech synthesize --provider ttsai --model kokoro --text "Hello" --out hello.mp3
```

---

### music generate

Generate music (MiniMax only).

```bash
max music generate --provider minimax --prompt <text> [--lyrics <text>] [flags]
```

```bash
max music generate --provider minimax --prompt "Upbeat pop" --lyrics "La la la" --out song.mp3
max music generate --provider minimax --prompt "Cinematic" --instrumental --out bgm.mp3
max music cover --provider minimax --prompt "Jazz" --audio-file original.mp3 --out cover.mp3
```

---

### search query

Web search (MiniMax only).

```bash
max search query --provider minimax --q <query>
```

---

### vision describe

Image understanding (supports: MiniMax, or use chat with vision-capable models).

```bash
# Via dedicated command (MiniMax)
max vision describe --provider minimax --image photo.jpg --prompt "What breed?"

# Via chat (OpenAI, Anthropic, etc.)
max text chat --provider openai --message "Describe this image: [image]"
```

---

## Multi-Provider Workflow

```bash
# Compare responses from different providers
max text chat --provider openai --message "Explain quantum computing" --quiet
max text chat --provider anthropic --message "Explain quantum computing" --quiet
max text chat --provider deepseek --message "Explain quantum computing" --quiet

# Use fastest provider for each task
max text chat --provider groq --message "Quick answer" --quiet
max image generate --provider openai --prompt "A sunset" --quiet
max speech synthesize --provider ttsai --text "Hello" --out hello.mp3 --quiet
```

---

## Configuration

```bash
# Set default provider
max config set --key active_provider --value openai

# Set provider API keys
max config set --key providers.openai.api_key --value sk-xxxxx
max config set --key providers.anthropic.api_key --value sk-ant-xxxxx

# Set default models
max config set --key providers.openai.default_chat_model --value gpt-5.4
max config set --key providers.minimax.default_chat_model --value MiniMax-M2.7

# View config
max config show
```

---

## Exit Codes

| Code | Meaning |
|---|---|
| 0 | Success |
| 1 | General error |
| 2 | Usage error |
| 3 | Authentication error |
| 4 | Quota exceeded |
| 5 | Timeout |
| 10 | Content filter triggered |

---

## Environment Variables

```bash
# Per-provider API keys
export OPENAI_API_KEY=sk-xxxxx
export ANTHROPIC_API_KEY=sk-ant-xxxxx
export MINIMAX_API_KEY=sk-xxxxx
export DEEPSEEK_API_KEY=sk-xxxxx

# Global settings
export MAX_OUTPUT=json
export MAX_TIMEOUT=60
```
