import OSS from 'ali-oss'
import request from './request'

export interface UploadResult {
  id: number
  url: string
  thumbUrl?: string
  filename: string
  source: string
  objectKey?: string
  thumbObjectKey?: string
}

export interface PaginatedUploads {
  items: UploadResult[]
  total: number
  page: number
  pageSize: number
  hasMore: boolean
}

export type UploadSourceFilter = 'local' | 'oss' | 'ai-local' | 'ai-oss'

export function isUserUpload(source: string) {
  return source === 'local' || source === 'oss'
}

export function isLocalUpload(source: string) {
  return source === 'local'
}

export function isOssUpload(source: string) {
  return source === 'oss'
}

export function isAiImage(source: string) {
  return source === 'ai' || source === 'ai-local' || source === 'ai-oss'
}

export function isLocalAiImage(source: string) {
  return source === 'ai' || source === 'ai-local'
}

export function isOssAiImage(source: string) {
  return source === 'ai-oss'
}

export function isStoredOnOss(source: string) {
  return isOssUpload(source) || isOssAiImage(source)
}

export function canMigrateToOss(source: string) {
  return source === 'local' || source === 'ai' || source === 'ai-local'
}

export function getObjectKeyForUpload(upload: UploadResult) {
  return isStoredOnOss(upload.source) ? upload.objectKey : undefined
}

/** 列表缩略图；画布添加仍用 upload.url 原图 */
export function getThumbUrl(upload: UploadResult) {
  return upload.thumbUrl || upload.url
}

export function uploadImage(file: File) {
  const form = new FormData()
  form.append('file', file)
  return request.post('/upload', form) as Promise<{ code: number; data: UploadResult }>
}

export async function uploadImageToOss(file: File) {
  const { data: sts } = await getOssSts()
  const objectKey = `${sts.prefix}${Date.now()}-${crypto.randomUUID()}${getFileExt(file.name)}`
  const client = new OSS({
    region: sts.region,
    bucket: sts.bucket,
    accessKeyId: sts.accessKeyId,
    accessKeySecret: sts.accessKeySecret,
    stsToken: sts.securityToken,
    secure: true,
  })

  await client.put(objectKey, file)
  const { data: signed } = await getOssSignUrl(objectKey)
  return registerOssUpload({
    objectKey,
    url: signed.url,
    filename: file.name,
  })
}

export function getUserUploads(params?: { page?: number; pageSize?: number; source?: UploadSourceFilter }, signal?: AbortSignal) {
  const query = new URLSearchParams()
  if (params?.page) query.set('page', String(params.page))
  if (params?.pageSize) query.set('pageSize', String(params.pageSize))
  if (params?.source) query.set('source', params.source)
  const qs = query.toString()
  return request.get(`/uploads${qs ? `?${qs}` : ''}`, { signal }) as Promise<{ code: number; data: PaginatedUploads }>
}

export function getTrashedUploads(params?: { page?: number; pageSize?: number }, signal?: AbortSignal) {
  const query = new URLSearchParams()
  if (params?.page) query.set('page', String(params.page))
  if (params?.pageSize) query.set('pageSize', String(params.pageSize))
  const qs = query.toString()
  return request.get(`/uploads/trash${qs ? `?${qs}` : ''}`, { signal }) as Promise<{ code: number; data: PaginatedUploads }>
}

export function getOssSts() {
  return request.post('/oss/sts') as Promise<{
    code: number; data: {
      accessKeyId: string; accessKeySecret: string; securityToken: string;
      region: string; bucket: string; expiration: string; prefix: string
    }
  }>
}

export function getOssSignUrl(objectKey: string) {
  return request.post('/oss/sign-url', { objectKey }) as Promise<{ code: number; data: { url: string } }>
}

export function batchSignOssUrls(objectKeys: string[]) {
  return request.post('/oss/sign-urls', { objectKeys }) as Promise<{
    code: number
    data: Record<string, string>
  }>
}

export function registerOssUpload(payload: { objectKey: string; url: string; filename: string }) {
  return request.post('/uploads/oss', payload) as Promise<{ code: number; data: UploadResult }>
}

export function migrateUploadToOss(uploadId: number) {
  return request.post(`/uploads/${uploadId}/migrate-to-oss`) as Promise<{ code: number; data: UploadResult }>
}

export function deleteUpload(uploadId: number) {
  return request.delete(`/uploads/${uploadId}`) as Promise<{ code: number; msg: string }>
}

export function permanentDeleteUpload(uploadId: number) {
  return request.delete(`/uploads/${uploadId}/permanent`) as Promise<{ code: number; msg: string }>
}

export function restoreUpload(uploadId: number) {
  return request.post(`/uploads/${uploadId}/restore`) as Promise<{ code: number; data: UploadResult }>
}

function getFileExt(filename: string) {
  const idx = filename.lastIndexOf('.')
  return idx >= 0 ? filename.slice(idx) : ''
}
