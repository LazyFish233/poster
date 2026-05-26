import request from './request'

export interface Poster {
  id: number
  userId: number
  title: string
  canvasJSON: string
  width: number
  height: number
  createdAt: string
  updatedAt: string
}

export function getPosters() {
  return request.get('/posters') as Promise<{ code: number; data: Poster[] }>
}

export function getPoster(id: number) {
  return request.get(`/posters/${id}`) as Promise<{ code: number; data: Poster }>
}

export function createPoster(data: { title?: string; canvasJSON?: string; width?: number; height?: number }) {
  return request.post('/posters', data) as Promise<{ code: number; data: Poster }>
}

export function updatePoster(id: number, data: { title?: string; canvasJSON?: string; width?: number; height?: number }) {
  return request.put(`/posters/${id}`, data) as Promise<{ code: number; data: Poster }>
}
