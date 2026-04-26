import { createOpenAICompatibleProvider } from './openai-compat';

export const openaiProvider = createOpenAICompatibleProvider({
  id: 'openai',
  name: 'OpenAI',
  defaultBaseUrl: 'https://api.openai.com',
  capabilities: ['chat', 'image', 'speech'],
  defaultModels: { chat: 'gpt-5.4', image: 'gpt-image-2', speech: 'gpt-4o-mini-tts' },
});

export const groqProvider = createOpenAICompatibleProvider({
  id: 'groq',
  name: 'Groq',
  defaultBaseUrl: 'https://api.groq.com/openai',
  capabilities: ['chat', 'speech'],
  defaultModels: { speech: 'playai-tts' },
});

export const togetherProvider = createOpenAICompatibleProvider({
  id: 'together',
  name: 'Together AI',
  defaultBaseUrl: 'https://api.together.xyz/v1',
  capabilities: ['chat', 'image', 'video', 'speech'],
  defaultModels: { image: 'black-forest-labs/flux-1.1-pro', video: 'google/veo-3.0', speech: 'minimax/speech-2.6-turbo' },
});

export const deepseekProvider = createOpenAICompatibleProvider({
  id: 'deepseek',
  name: 'DeepSeek',
  defaultBaseUrl: 'https://api.deepseek.com',
  capabilities: ['chat'],
  defaultModels: { chat: 'deepseek-v4-pro' },
});

export const moonshotProvider = createOpenAICompatibleProvider({
  id: 'moonshot',
  name: 'Moonshot AI (Kimi)',
  defaultBaseUrl: 'https://api.moonshot.ai',
  capabilities: ['chat', 'vision'],
  defaultModels: { chat: 'kimi-k2.6' },
});

export const stepfunProvider = createOpenAICompatibleProvider({
  id: 'stepfun',
  name: 'StepFun',
  defaultBaseUrl: 'https://api.stepfun.ai',
  capabilities: ['chat', 'speech', 'vision'],
  defaultModels: { chat: 'step-3.5-flash', speech: 'step-tts-2' },
});

export const mistralProvider = createOpenAICompatibleProvider({
  id: 'mistral',
  name: 'Mistral AI',
  defaultBaseUrl: 'https://api.mistral.ai',
  capabilities: ['chat', 'speech'],
  defaultModels: { chat: 'mistral-large-2512', speech: 'voxtral-tts-26.03' },
});

export const xaiProvider = createOpenAICompatibleProvider({
  id: 'xai',
  name: 'xAI (Grok)',
  defaultBaseUrl: 'https://api.x.ai',
  capabilities: ['chat', 'image', 'video', 'speech'],
  defaultModels: { chat: 'grok-4.20', image: 'grok-imagine-image', video: 'grok-imagine-video', speech: 'grok-tts' },
});

export const openrouterProvider = createOpenAICompatibleProvider({
  id: 'openrouter',
  name: 'OpenRouter',
  defaultBaseUrl: 'https://openrouter.ai/api',
  capabilities: ['chat', 'image', 'video', 'speech'],
  defaultModels: { image: 'black-forest-labs/flux-2-pro', video: 'google/veo-3.1', speech: 'openai/gpt-4o-mini-tts' },
});

export const ollamaProvider = createOpenAICompatibleProvider({
  id: 'ollama',
  name: 'Ollama',
  defaultBaseUrl: 'http://localhost:11434',
  capabilities: ['chat'],
});

export const vllmProvider = createOpenAICompatibleProvider({
  id: 'vllm',
  name: 'vLLM',
  defaultBaseUrl: 'http://localhost:8000',
  capabilities: ['chat'],
});

export const zhipuProvider = createOpenAICompatibleProvider({
  id: 'zhipu',
  name: 'Zhipu AI (GLM)',
  defaultBaseUrl: 'https://api.z.ai/api/paas',
  capabilities: ['chat', 'image', 'video', 'speech', 'vision'],
  defaultModels: { chat: 'glm-5.1', image: 'glm-image', video: 'cogvideox-3', speech: 'glm-tts' },
});

export const dashscopeProvider = createOpenAICompatibleProvider({
  id: 'dashscope',
  name: 'Alibaba DashScope (Qwen)',
  defaultBaseUrl: 'https://dashscope-intl.aliyuncs.com/compatible-mode',
  capabilities: ['chat', 'image', 'video', 'speech', 'vision'],
  defaultModels: { chat: 'qwen3.6-plus', image: 'wan2.6-i2v', video: 'wan2.6-t2v', speech: 'qwen3-tts-flash' },
});

export const tencentProvider = createOpenAICompatibleProvider({
  id: 'tencent',
  name: 'Tencent Hunyuan',
  defaultBaseUrl: 'https://hunyuan.intl.tencentcloudapi.com',
  capabilities: ['chat', 'image', 'video', 'speech'],
  defaultModels: { chat: 'hunyuan-hy3-preview', image: 'hunyuan-image-3.0', video: 'hunyuan-video', speech: 'hunyuan-tts' },
});

export const upstageProvider = createOpenAICompatibleProvider({
  id: 'upstage',
  name: 'Upstage',
  defaultBaseUrl: 'https://api.upstage.ai',
  capabilities: ['chat'],
  defaultModels: { chat: 'solar-pro-3' },
});

export const huggingfaceProvider = createOpenAICompatibleProvider({
  id: 'huggingface',
  name: 'Hugging Face',
  defaultBaseUrl: 'https://router.huggingface.co',
  capabilities: ['chat', 'image', 'video', 'speech'],
  chatPath: '/v1/chat/completions',
  defaultModels: { image: 'black-forest-labs/FLUX.1-dev', video: 'Wan-AI/Wan2.1-T2V-14B', speech: 'coqui/xtts-v2' },
});

export const xiaomiProvider = createOpenAICompatibleProvider({
  id: 'xiaomi',
  name: 'Xiaomi MiMo',
  defaultBaseUrl: 'https://api.xiaomimimo.com',
  capabilities: ['chat', 'speech', 'vision'],
  defaultModels: { chat: 'mimo-v2.5-pro', speech: 'mimo-v2.5-tts' },
});

export const cerebrasProvider = createOpenAICompatibleProvider({
  id: 'cerebras',
  name: 'Cerebras',
  defaultBaseUrl: 'https://api.cerebras.ai',
  capabilities: ['chat'],
});

export const cohereProvider = createOpenAICompatibleProvider({
  id: 'cohere',
  name: 'Cohere',
  defaultBaseUrl: 'https://api.cohere.ai/v1',
  capabilities: ['chat', 'vision'],
});

export const deepinfraProvider = createOpenAICompatibleProvider({
  id: 'deepinfra',
  name: 'DeepInfra',
  defaultBaseUrl: 'https://api.deepinfra.com/v1/openai',
  capabilities: ['chat', 'image', 'speech'],
  defaultModels: { image: 'black-forest-labs/FLUX.1-dev', speech: 'Qwen/Qwen3-TTS' },
});

export const fireworksProvider = createOpenAICompatibleProvider({
  id: 'fireworks',
  name: 'Fireworks AI',
  defaultBaseUrl: 'https://api.fireworks.ai/inference',
  capabilities: ['chat', 'image'],
  defaultModels: { image: 'accounts/fireworks/models/flux-1-dev-fp8' },
});

export const nvidiaProvider = createOpenAICompatibleProvider({
  id: 'nvidia',
  name: 'NVIDIA NIM',
  defaultBaseUrl: 'https://integrate.api.nvidia.com',
  capabilities: ['chat', 'image'],
  defaultModels: { image: 'black-forest-labs/flux-1-dev' },
});

export const siliconflowProvider = createOpenAICompatibleProvider({
  id: 'siliconflow',
  name: 'SiliconFlow',
  defaultBaseUrl: 'https://api.siliconflow.cn',
  capabilities: ['chat', 'image', 'video', 'speech'],
  defaultModels: { image: 'black-forest-labs/FLUX.2-pro', video: 'Wan-AI/Wan2.2-T2V-A14B', speech: 'fishaudio/fish-speech-1.5' },
});

export const nebiusProvider = createOpenAICompatibleProvider({
  id: 'nebius',
  name: 'Nebius AI',
  defaultBaseUrl: 'https://api.nebius.ai/v1',
  capabilities: ['chat'],
});

export const sambanovaProvider = createOpenAICompatibleProvider({
  id: 'sambanova',
  name: 'SambaNova',
  defaultBaseUrl: 'https://api.sambanova.ai/v1',
  capabilities: ['chat'],
});

export const anyscaleProvider = createOpenAICompatibleProvider({
  id: 'anyscale',
  name: 'Anyscale',
  defaultBaseUrl: 'https://api.endpoints.anyscale.com/v1',
  capabilities: ['chat'],
});

export const replicateProvider = createOpenAICompatibleProvider({
  id: 'replicate',
  name: 'Replicate',
  defaultBaseUrl: 'https://api.replicate.com/v1',
  capabilities: ['chat', 'image', 'video', 'music'],
  defaultModels: { image: 'black-forest-labs/flux-1.1-pro', video: 'google/veo-3.1', music: 'minimax/music-2.5' },
});

export const cloudflareProvider = createOpenAICompatibleProvider({
  id: 'cloudflare',
  name: 'Cloudflare Workers AI',
  defaultBaseUrl: 'https://api.cloudflare.com/client/v4/accounts/{account_id}/ai',
  capabilities: ['chat'],
});

export const baiduProvider = createOpenAICompatibleProvider({
  id: 'baidu',
  name: 'Baidu Qianfan (ERNIE)',
  defaultBaseUrl: 'https://qianfan.baidubce.com/v1',
  capabilities: ['chat', 'image', 'video', 'speech', 'vision'],
  defaultModels: { chat: 'ernie-5.0-0110', image: 'ernie-image', video: 'ernie-video', speech: 'ernie-sat' },
});

export const perplexityProvider = createOpenAICompatibleProvider({
  id: 'perplexity',
  name: 'Perplexity',
  defaultBaseUrl: 'https://api.perplexity.ai',
  capabilities: ['chat', 'image'],
  defaultModels: { chat: 'sonar-pro', image: 'seedream-4.5' },
});

export const novitaiProvider = createOpenAICompatibleProvider({
  id: 'novita',
  name: 'Novita AI',
  defaultBaseUrl: 'https://api.novita.ai/v3/openai',
  capabilities: ['chat', 'image', 'video'],
  defaultModels: { image: 'black-forest-labs/flux-1-schnell', video: 'Wan-AI/Wan2.1-T2V-14B' },
});

export const modelscopeProvider = createOpenAICompatibleProvider({
  id: 'modelscope',
  name: 'ModelScope',
  defaultBaseUrl: 'https://api.modelscope.cn/v1',
  capabilities: ['chat'],
});

export const baichuanProvider = createOpenAICompatibleProvider({
  id: 'baichuan',
  name: 'Baichuan AI',
  defaultBaseUrl: 'https://api.baichuan-ai.com/v1',
  capabilities: ['chat'],
  defaultModels: { chat: 'baichuan-inc/Baichuan-M3-235B' },
});

export const iflytekProvider = createOpenAICompatibleProvider({
  id: 'iflytek',
  name: 'iFlyTek Spark',
  defaultBaseUrl: 'https://spark-api-open.xf-yun.com/v1',
  capabilities: ['chat', 'speech', 'image'],
  defaultModels: { chat: 'spark-x2', speech: 'spark-tts', image: 'spark-image' },
});

export const zerooneProvider = createOpenAICompatibleProvider({
  id: 'zeroone',
  name: '01.AI (Yi)',
  defaultBaseUrl: 'https://api.lingyiwanwu.com/v1',
  capabilities: ['chat'],
  defaultModels: { chat: 'yi-lightning' },
});

export const sensetimeProvider = createOpenAICompatibleProvider({
  id: 'sensetime',
  name: 'SenseTime',
  defaultBaseUrl: 'https://api.sensenova.cn/v1',
  capabilities: ['chat', 'image', 'vision'],
  defaultModels: { chat: 'SenseChat-V6.5', image: 'senseNova-6.5-miaohua' },
});

export const ai21Provider = createOpenAICompatibleProvider({
  id: 'ai21',
  name: 'AI21 Labs',
  defaultBaseUrl: 'https://api.ai21.com/v1',
  capabilities: ['chat'],
  defaultModels: { chat: 'jamba-large' },
});

export const lambdaProvider = createOpenAICompatibleProvider({
  id: 'lambda',
  name: 'Lambda AI',
  defaultBaseUrl: 'https://api.lambda.ai/v1',
  capabilities: ['chat'],
});

export const ttsaiProvider = createOpenAICompatibleProvider({
  id: 'ttsai',
  name: 'TTS.ai',
  defaultBaseUrl: 'https://api.tts.ai',
  capabilities: ['speech'],
  speechPath: '/v1/audio/speech',
  defaultModels: { speech: 'kokoro' },
});
