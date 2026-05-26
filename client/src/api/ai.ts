import request from './request'
import type { UploadResult } from './upload'

export interface AiGenerateParams {
  prompt: string
  style?: string
  size?: string
}

export function generateImage(params: AiGenerateParams) {
  return request.post('/ai/generate', params, { timeout: 180000 }) as Promise<{
    code: number; data: { url?: string; status?: string; upload?: UploadResult }
  }>
}
