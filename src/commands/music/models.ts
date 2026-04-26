import type { Config } from '../../config/schema';

export function isCodingPlan(config: Config): boolean {
  const key = config.apiKey ?? '';
  return key.startsWith('sk-cp-');
}

export function musicGenerateModel(config: Config): string {
  if (config.defaultMusicModel) return config.defaultMusicModel;
  return isCodingPlan(config) ? 'music-2.6' : 'music-2.6-free';
}

const VALID_COVER_MODELS = new Set(['music-cover', 'music-cover-free']);

export function musicCoverModel(config: Config): string {
  if (config.defaultMusicModel && VALID_COVER_MODELS.has(config.defaultMusicModel)) {
    return config.defaultMusicModel;
  }
  return isCodingPlan(config) ? 'music-cover' : 'music-cover-free';
}
