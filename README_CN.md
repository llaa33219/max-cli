<img src="img.jpg" alt="MAX CLI" width="100%" />

<p align="center">
  <strong>通用 AI 命令行工具 — 40+ 供应商，一个命令</strong><br>
  支持 OpenAI、Anthropic、MiniMax 等 40+ 供应商，生成文字、图像、视频、语音和音乐。
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/max-cli"><img src="https://img.shields.io/npm/v/max-cli.svg" alt="npm version" /></a>
  <a href="https://opensource.org/licenses/MIT"><img src="https://img.shields.io/badge/license-MIT-blue.svg" alt="License: MIT" /></a>
  <a href="https://nodejs.org"><img src="https://img.shields.io/badge/node-%3E%3D18-brightgreen.svg" alt="Node.js >= 18" /></a>
</p>

<p align="center">
  <a href="README.md">English</a>
</p>

> **关于 MAX CLI**：本项目基于 MiniMax 的 [mmx-cli](https://github.com/MiniMax-AI/cli) 开发。我们非常喜欢 mmx-cli 简洁的命令行界面和强大功能，但希望能支持除 MiniMax 之外的更多 AI 供应商。MAX CLI 保持了相同的命令结构和格式，同时添加了对 40+ 供应商的支持，包括 OpenAI、Anthropic、DeepSeek 等。

## 功能特性

- **多供应商支持** — 一个 CLI 支持 40+ AI 供应商（OpenAI、Anthropic、MiniMax、DeepSeek 等）
- **文本对话** — 多轮对话、流式输出、系统提示词、JSON 格式输出
- **图像生成** — DALL-E、FLUX、Grok Imagine、MiniMax Image 等
- **视频生成** — MiniMax Hailuo、xAI Grok Video、Replicate、Together AI
- **语音合成** — OpenAI TTS、MiniMax Speech、Mistral Voxtral、TTS.ai
- **音乐生成** — MiniMax Music（歌词、纯音乐、翻唱生成）
- **图像理解** — 通过对话进行图像理解（OpenAI、Anthropic、MiniMax）
- **网络搜索** — MiniMax 搜索集成
- **自定义供应商** — 添加任何 OpenAI 兼容端点

## 支持的供应商 (40+)

| 供应商 | 对话 | 图像 | 语音 | 视频 | 音乐 |
|--------|------|------|------|------|------|
| **MiniMax** | ✅ | ✅ | ✅ | ✅ | ✅ |
| **OpenAI** | ✅ | ✅ | ✅ | ❌ | ❌ |
| **Anthropic** | ✅ | ❌ | ❌ | ❌ | ❌ |
| **xAI (Grok)** | ✅ | ✅ | ✅ | ✅ | ❌ |
| **DeepSeek** | ✅ | ❌ | ❌ | ❌ | ❌ |
| **Moonshot (Kimi)** | ✅ | ❌ | ❌ | ❌ | ❌ |
| **智谱 (GLM)** | ✅ | ✅ | ✅ | ✅ | ❌ |
| **阿里 (Qwen)** | ✅ | ✅ | ✅ | ✅ | ❌ |
| **腾讯** | ✅ | ✅ | ✅ | ✅ | ❌ |
| **Mistral AI** | ✅ | ❌ | ✅ | ❌ | ❌ |
| **Groq** | ✅ | ❌ | ✅ | ❌ | ❌ |
| **Together AI** | ✅ | ✅ | ✅ | ✅ | ❌ |
| **OpenRouter** | ✅ | ✅ | ✅ | ✅ | ❌ |
| **Hugging Face** | ✅ | ✅ | ✅ | ✅ | ❌ |
| **Replicate** | ✅ | ✅ | ❌ | ✅ | ✅ |
| **Cohere** | ✅ | ❌ | ❌ | ❌ | ❌ |
| **Perplexity** | ✅ | ✅ | ❌ | ❌ | ❌ |
| **Cerebras** | ✅ | ❌ | ❌ | ❌ | ❌ |
| **Ollama** | ✅ | ❌ | ❌ | ❌ | ❌ |
| **...20+ 更多** | ✅ | varies | varies | varies | varies |

## 安装

```bash
# AI Agent 使用（OpenClaw、Cursor、Claude Code 等）：添加 Skill 到你的 Agent
npx skills add @llaa33219/max-cli -y -g

# 或全局安装 CLI 在终端中使用
npm install -g @llaa33219/max-cli

# 验证安装
max --version
```

> 需要 [Node.js](https://nodejs.org) 18+

## 快速开始

```bash
# 使用任意供应商对话
max text chat --provider openai --message "你好！"
max text chat --provider anthropic --model claude-sonnet-4-6 --message "你好！"
max text chat --provider deepseek --message "你好！"

# 生成图像
max image generate --provider openai --prompt "日落"
max image generate --provider xai --prompt "一只猫"

# 生成语音
max speech synthesize --provider openai --text "你好！" --out hello.mp3
max speech synthesize --provider minimax --text "你好！" --out hello.mp3

# 生成视频（MiniMax、xAI、Together AI）
max video generate --provider minimax --prompt "海浪"

# 生成音乐（仅 MiniMax）
max music generate --provider minimax --prompt "欢快流行乐" --lyrics "啦啦啦"
```

## 命令参考

### `max text chat`

```bash
max text chat --provider <名称> --message <文本>
max text chat --provider openai --model gpt-5.4 --message "你好" --stream
max text chat --provider anthropic --system "你是助手" --message "写个程序"
max text chat --provider deepseek --message "user:你好" --message "assistant:嗨！"
```

### `max image generate`

```bash
max image generate --provider openai --prompt "穿宇航服的猫"
max image generate --provider xai --prompt "日落" --n 3
max image generate --provider minimax --prompt "Logo" --out-dir ./out/
```

### `max video generate`

```bash
max video generate --provider minimax --prompt "海浪" --download sunset.mp4
max video generate --provider xai --prompt "机器人作画" --async
```

### `max speech synthesize`

```bash
max speech synthesize --provider openai --text "你好！" --out hello.mp3
max speech synthesize --provider minimax --text "你好！" --voice English_expressive_narrator
max speech synthesize --provider ttsai --model kokoro --text "你好！" --out hello.mp3
```

### `max music generate`

```bash
max music generate --provider minimax --prompt "欢快流行乐" --lyrics "[主歌] 啦啦啦"
max music generate --provider minimax --prompt "史诗管弦乐" --instrumental --out bgm.mp3
max music cover --provider minimax --prompt "爵士" --audio-file original.mp3 --out cover.mp3
```

### `max auth`

```bash
max auth login --provider openai --api-key sk-xxxxx
max auth login --provider anthropic --api-key sk-ant-xxxxx
max auth status
max auth logout
```

### `max config`

```bash
max config show
max config set --key active_provider --value openai
max config set --key providers.openai.api_key --value sk-xxxxx
max config set --key providers.minimax.default_chat_model --value MiniMax-M2.7
```

## 供应商特定功能

### MiniMax（完整套件）
- 对话、图像、视频、语音、音乐、搜索、视觉
- 模型：MiniMax-M2.7、image-01、MiniMax-Hailuo-2.3、music-2.6
- 区域支持：国际版 (`api.minimax.io`) 和国内版 (`api.minimaxi.com`)

### OpenAI
- 对话、图像（DALL-E/GPT Image）、语音（TTS）
- 模型：gpt-5.4、gpt-image-2、gpt-4o-mini-tts

### Anthropic
- 仅对话（Claude）
- 模型：claude-sonnet-4-6、claude-opus-4-7

### xAI (Grok)
- 对话、图像、视频、语音
- 模型：grok-4.20、grok-imagine-image、grok-imagine-video

### 中国供应商
- **DeepSeek**: deepseek-v4-pro
- **Moonshot (Kimi)**: kimi-k2.6
- **智谱 (GLM)**: glm-5.1、cogview-4、cogvideox-3
- **阿里 (Qwen)**: qwen3.6-plus、wan2.6
- **小米 MiMo**: mimo-v2.5-pro、mimo-v2.5-tts

### 自定义供应商
```bash
# 任何 OpenAI 兼容端点
max text chat --base-url https://my-api.example.com/v1 --api-key <key> --model <model> --message "你好"
```

## 全局参数

| 参数 | 说明 |
|------|------|
| `--provider <名称>` | AI 供应商（openai、anthropic、minimax 等） |
| `--api-key <key>` | API 密钥（覆盖供应商配置） |
| `--base-url <url>` | API 基础 URL（覆盖供应商默认值） |
| `--model <model>` | 模型 ID |
| `--output <format>` | 输出格式：text、json |
| `--quiet` | 抑制非必要输出 |
| `--verbose` | 打印 HTTP 请求/响应详情 |
| `--timeout <seconds>` | 请求超时（默认：300） |
| `--stream` | 流式输出响应 |
| `--non-interactive` | 禁用交互式提示 |
| `--dry-run` | 预览将要执行的操作 |

## 配置

配置存储在 `~/.max/config.json`：

```json
{
  "active_provider": "openai",
  "providers": {
    "openai": {
      "api_key": "sk-xxxxx",
      "default_chat_model": "gpt-5.4"
    },
    "minimax": {
      "api_key": "sk-xxxxx",
      "default_chat_model": "MiniMax-M2.7"
    }
  }
}
```

## 许可证

[MIT](LICENSE)
