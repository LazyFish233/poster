import { batchSignOssUrls } from '../api/upload'

export const CANVAS_CUSTOM_PROPS = ['ossObjectKey'] as const

interface CanvasObjectJSON {
  ossObjectKey?: string
  src?: string
  objects?: CanvasObjectJSON[]
  [key: string]: unknown
}

interface CanvasJSON {
  objects?: CanvasObjectJSON[]
  backgroundImage?: CanvasObjectJSON
  [key: string]: unknown
}

const signedUrlCache = new Map<string, { url: string; expires: number }>()
const CACHE_TTL_MS = 60 * 60 * 1000

function getCachedUrl(key: string): string | undefined {
  const entry = signedUrlCache.get(key)
  if (!entry) return undefined
  if (Date.now() > entry.expires) {
    signedUrlCache.delete(key)
    return undefined
  }
  return entry.url
}

function cacheSignedUrls(urlMap: Record<string, string>) {
  const expires = Date.now() + CACHE_TTL_MS
  for (const [key, url] of Object.entries(urlMap)) {
    signedUrlCache.set(key, { url, expires })
  }
}

function tryExtractObjectKeyFromSrc(src?: string): string | undefined {
  if (!src || !src.includes('aliyuncs.com/')) return undefined
  try {
    const pathname = new URL(src).pathname.replace(/^\//, '')
    return pathname || undefined
  } catch {
    return undefined
  }
}

function collectFromObject(obj: CanvasObjectJSON | undefined, keys: Set<string>) {
  if (!obj) return
  if (obj.ossObjectKey) {
    keys.add(obj.ossObjectKey)
  } else {
    const extracted = tryExtractObjectKeyFromSrc(obj.src)
    if (extracted?.startsWith('uploads/')) {
      obj.ossObjectKey = extracted
      keys.add(extracted)
    }
  }
  for (const child of obj.objects || []) {
    collectFromObject(child, keys)
  }
}

function applySignedUrls(objects: CanvasObjectJSON[] = [], urlMap: Record<string, string>) {
  for (const obj of objects) {
    if (obj.ossObjectKey && urlMap[obj.ossObjectKey]) {
      obj.src = urlMap[obj.ossObjectKey]
    }
    if (obj.objects?.length) {
      applySignedUrls(obj.objects, urlMap)
    }
  }
}

function applyBackgroundSignedUrl(canvasData: CanvasJSON, urlMap: Record<string, string>) {
  const bg = canvasData.backgroundImage
  if (!bg) return
  if (bg.ossObjectKey && urlMap[bg.ossObjectKey]) {
    bg.src = urlMap[bg.ossObjectKey]
  }
}

function collectOssObjectKeys(canvasData: CanvasJSON): string[] {
  const keys = new Set<string>()
  for (const obj of canvasData.objects || []) {
    collectFromObject(obj, keys)
  }
  collectFromObject(canvasData.backgroundImage, keys)
  return Array.from(keys)
}

export async function refreshOssUrlsInCanvasJSON(canvasJSON: string): Promise<string> {
  if (!canvasJSON.includes('ossObjectKey') && !canvasJSON.includes('aliyuncs.com/')) {
    return canvasJSON
  }

  let canvasData: CanvasJSON
  try {
    canvasData = JSON.parse(canvasJSON)
  } catch {
    return canvasJSON
  }

  const ossKeys = collectOssObjectKeys(canvasData)
  if (ossKeys.length === 0) {
    return canvasJSON
  }

  const urlMap: Record<string, string> = {}
  const missingKeys: string[] = []
  for (const key of ossKeys) {
    const cached = getCachedUrl(key)
    if (cached) urlMap[key] = cached
    else missingKeys.push(key)
  }

  if (missingKeys.length > 0) {
    try {
      const { data: signed } = await batchSignOssUrls(missingKeys)
      if (Object.keys(signed).length === 0) {
        console.warn('OSS sign-urls returned empty map; check OSS settings and AccessKey Secret')
      }
      cacheSignedUrls(signed)
      Object.assign(urlMap, signed)
    } catch (err) {
      console.warn('Failed to refresh OSS signed URLs in canvas JSON:', err)
    }
  }

  applySignedUrls(canvasData.objects, urlMap)
  applyBackgroundSignedUrl(canvasData, urlMap)

  return JSON.stringify(canvasData)
}
