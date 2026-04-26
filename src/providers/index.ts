import { ProviderRegistry } from './registry';
import { minimaxProvider } from './minimax';
import { anthropicProvider } from './anthropic';
import {
  openaiProvider,
  groqProvider,
  togetherProvider,
  deepseekProvider,
  moonshotProvider,
  mistralProvider,
  xaiProvider,
  openrouterProvider,
  ollamaProvider,
  vllmProvider,
  zhipuProvider,
  dashscopeProvider,
  tencentProvider,
  upstageProvider,
  huggingfaceProvider,
  xiaomiProvider,
  cerebrasProvider,
  cohereProvider,
  deepinfraProvider,
  fireworksProvider,
  nvidiaProvider,
  siliconflowProvider,
  stepfunProvider,
  nebiusProvider,
  sambanovaProvider,
  anyscaleProvider,
  replicateProvider,
  cloudflareProvider,
  baiduProvider,
  perplexityProvider,
  novitaiProvider,
  modelscopeProvider,
  baichuanProvider,
  iflytekProvider,
  zerooneProvider,
  sensetimeProvider,
  ai21Provider,
  lambdaProvider,
  ttsaiProvider,
} from './openai-providers';
import { createOpenAICompatibleProvider } from './openai-compat';
import type { Provider } from './types';
import type { Capability } from '../canonical/types';
import { CLIError } from '../errors/base';
import { ExitCode } from '../errors/codes';

export const providerRegistry = new ProviderRegistry();

providerRegistry.register(minimaxProvider);
providerRegistry.register(anthropicProvider);
providerRegistry.register(openaiProvider);
providerRegistry.register(groqProvider);
providerRegistry.register(togetherProvider);
providerRegistry.register(deepseekProvider);
providerRegistry.register(moonshotProvider);
providerRegistry.register(mistralProvider);
providerRegistry.register(xaiProvider);
providerRegistry.register(openrouterProvider);
providerRegistry.register(ollamaProvider);
providerRegistry.register(vllmProvider);
providerRegistry.register(zhipuProvider);
providerRegistry.register(dashscopeProvider);
providerRegistry.register(tencentProvider);
providerRegistry.register(upstageProvider);
providerRegistry.register(huggingfaceProvider);
providerRegistry.register(xiaomiProvider);
providerRegistry.register(cerebrasProvider);
providerRegistry.register(cohereProvider);
providerRegistry.register(deepinfraProvider);
providerRegistry.register(fireworksProvider);
providerRegistry.register(nvidiaProvider);
providerRegistry.register(siliconflowProvider);
providerRegistry.register(stepfunProvider);
providerRegistry.register(nebiusProvider);
providerRegistry.register(sambanovaProvider);
providerRegistry.register(anyscaleProvider);
providerRegistry.register(replicateProvider);
providerRegistry.register(cloudflareProvider);
providerRegistry.register(baiduProvider);
providerRegistry.register(perplexityProvider);
providerRegistry.register(novitaiProvider);
providerRegistry.register(modelscopeProvider);
providerRegistry.register(baichuanProvider);
providerRegistry.register(iflytekProvider);
providerRegistry.register(zerooneProvider);
providerRegistry.register(sensetimeProvider);
providerRegistry.register(ai21Provider);
providerRegistry.register(lambdaProvider);
providerRegistry.register(ttsaiProvider);

export function getProvider(id: string): Provider {
  const provider = providerRegistry.get(id);
  if (!provider) {
    const available = providerRegistry.list().map(p => p.id).join(', ');
    throw new CLIError(
      `Unknown provider: ${id}`,
      ExitCode.USAGE,
      `Available: ${available}`,
    );
  }
  return provider;
}

export function getProviderForCapability(id: string, capability: Capability): Provider {
  const provider = getProvider(id);
  if (!provider.capabilities.includes(capability)) {
    const caps = provider.capabilities.join(', ');
    throw new CLIError(
      `${provider.name} does not support ${capability}`,
      ExitCode.USAGE,
      `Supported: ${caps}`,
    );
  }
  return provider;
}

export function createCustomProvider(baseUrl: string, name?: string): Provider {
  return createOpenAICompatibleProvider({
    id: 'custom',
    name: name || 'Custom',
    defaultBaseUrl: baseUrl,
    capabilities: ['chat'],
  });
}

export type { Provider } from './types';
