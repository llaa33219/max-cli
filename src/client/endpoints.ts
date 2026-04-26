import { minimaxProvider } from '../providers/minimax';

export function chatEndpoint(baseUrl: string): string {
  return minimaxProvider.getEndpoint('chat', baseUrl);
}

export function speechEndpoint(baseUrl: string): string {
  return minimaxProvider.getEndpoint('speech', baseUrl);
}

export function voicesEndpoint(baseUrl: string): string {
  return `${baseUrl}/v1/get_voice`;
}

export function imageEndpoint(baseUrl: string): string {
  return minimaxProvider.getEndpoint('image', baseUrl);
}

export function videoGenerateEndpoint(baseUrl: string): string {
  return minimaxProvider.getEndpoint('video', baseUrl);
}

export function videoTaskEndpoint(baseUrl: string, taskId: string): string {
  return `${baseUrl}/v1/query/video_generation?task_id=${taskId}`;
}

export function fileRetrieveEndpoint(baseUrl: string, fileId: string): string {
  return `${baseUrl}/v1/files/retrieve?file_id=${fileId}`;
}

export function musicEndpoint(baseUrl: string): string {
  return minimaxProvider.getEndpoint('music', baseUrl);
}

export function searchEndpoint(baseUrl: string): string {
  return minimaxProvider.getEndpoint('search', baseUrl);
}

export function vlmEndpoint(baseUrl: string): string {
  return minimaxProvider.getEndpoint('vision', baseUrl);
}

export function quotaEndpoint(baseUrl: string): string {
  const host = baseUrl.includes('minimaxi.com') ? 'https://api.minimaxi.com' : 'https://api.minimax.io';
  return `${host}/v1/token_plan/remains`;
}

export function fileUploadEndpoint(baseUrl: string): string {
  return `${baseUrl}/v1/files`;
}

export function fileListEndpoint(baseUrl: string): string {
  return `${baseUrl}/v1/files`;
}

export function fileDeleteEndpoint(baseUrl: string, fileId: string): string {
  return `${baseUrl}/v1/files?file_id=${encodeURIComponent(fileId)}`;
}
