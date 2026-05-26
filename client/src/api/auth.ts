import request from './request'

export function login(username: string, password: string) {
  return request.post('/login', { username, password }) as Promise<{
    code: number; msg: string; data: { token: string; user: { id: number; username: string } }
  }>
}

export function register(username: string, password: string) {
  return request.post('/register', { username, password }) as Promise<{
    code: number; msg: string; data: { token: string; user: { id: number; username: string } }
  }>
}
