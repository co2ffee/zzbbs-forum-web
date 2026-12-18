// 后端统一返回 { code, description, detail }，code=200 成功
export interface ApiResult<T = any> {
  code: number
  description: string
  detail: T
}

const TOKEN_KEY = 'zzbbs_token'
export const getToken = () => localStorage.getItem(TOKEN_KEY) || ''
export const setToken = (t: string | null) =>
  t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY)

// snake_case -> camelCase，兼容后端 map 返回的字段命名
const toCamel = (s: string) => s.replace(/_([a-z])/g, (_, c) => c.toUpperCase())
export function camelize(v: any): any {
  if (Array.isArray(v)) return v.map(camelize)
  if (v && typeof v === 'object') {
    return Object.fromEntries(Object.entries(v).map(([k, val]) => [toCamel(k), camelize(val)]))
  }
  return v
}

export const UNAUTHORIZED_EVENT = 'zzbbs:unauthorized'

export class ApiError extends Error {}

async function request<T>(method: string, url: string, body?: unknown): Promise<T> {
  const headers: Record<string, string> = {}
  const token = getToken()
  if (token) headers.token = token
  let payload: BodyInit | undefined
  if (body instanceof FormData) payload = body
  else if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
    payload = JSON.stringify(body)
  }
  // cache: 'no-store'：点赞等切换式操作是 GET 请求，不能让浏览器/代理缓存响应
  const res = await fetch(url, { method, headers, body: payload, credentials: 'include', cache: 'no-store' })
  // 后端对未登录/token 无效的请求返回 401：清掉本地登录态，通知 AuthProvider 跳登录页
  if (res.status === 401) {
    setToken(null)
    window.dispatchEvent(new Event(UNAUTHORIZED_EVENT))
    throw new ApiError('请先登录')
  }
  let data: ApiResult<T>
  try {
    data = await res.json()
  } catch {
    throw new ApiError(`请求失败 (${res.status})`)
  }
  if (data.code !== 200) {
    if (data.code === 201 && /token/.test(data.description || '')) setToken(null)
    throw new ApiError(data.description || '请求失败')
  }
  return camelize(data.detail) as T
}

export const api = {
  get: <T = any>(url: string) => request<T>('GET', url),
  post: <T = any>(url: string, body?: unknown) => request<T>('POST', url, body),
  put: <T = any>(url: string, body?: unknown) => request<T>('PUT', url, body),
  del: <T = any>(url: string) => request<T>('DELETE', url),
}

export interface Page<T> {
  records: T[]
  total: number
  size: number
  current: number
  pages?: number
}
export interface User {
  id: number
  username: string
  avatar?: string
  email?: string
  bio?: string
  website?: string
  score?: number
  inTime?: string
  active?: boolean
}
export interface Tag {
  id: number
  name: string
  description?: string
  icon?: string
  topicCount: number
}
export interface TopicItem {
  id: number
  title: string
  content?: string
  username: string
  avatar?: string
  inTime: string
  commentCount: number
  view: number
  top?: boolean
  good?: boolean
}
export interface CommentNode {
  id: number
  userId: number
  username: string
  avatar?: string
  content: string
  inTime: string
  commentId?: number | null
  upIds?: string
  layer?: number
  children?: Record<string, CommentNode[]>
}

export const avatarUrl = (a?: string) => (a ? a : '')
export const fmtTime = (s?: string | number) => {
  if (!s) return ''
  const d = new Date(s)
  return isNaN(d.getTime()) ? String(s) : d.toLocaleString()
}

interface PresignedUpload { uploadUrl: string; fileUrl: string }

/** 上传进度回调：0 ~ 100 */
export type OnProgress = (percent: number) => void

// 浏览器直接 PUT 到存储桶。用 XMLHttpRequest 而不是 fetch：fetch 拿不到上传进度
export function putFile(url: string, file: File, onProgress?: OnProgress): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open('PUT', url)
    xhr.setRequestHeader('Content-Type', file.type)
    xhr.upload.onprogress = (e) => { if (e.lengthComputable && onProgress) onProgress(Math.min(100, Math.round((e.loaded * 100) / e.total))) }
    xhr.onload = () => (xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new ApiError(`上传失败 (${xhr.status})`)))
    // 浏览器直传被拦截，最常见的原因是存储桶没有允许当前站点的跨域 PUT
    xhr.onerror = () => reject(new ApiError('上传失败，请检查网络，或联系管理员检查存储桶的跨域（CORS）设置'))
    xhr.onabort = () => reject(new ApiError('上传已取消'))
    xhr.send(file)
  })
}

// 上传图片/视频/头像/附件，type: topic | video | avatar | file；返回上传后的访问地址（fileUrl）。
// 流程和原来的页面一致：POST /api/getUploadUrl 拿到预签名的上传地址 → 浏览器直接 PUT 到存储桶 → 用 fileUrl。
// maxMB：单个文件大小上限（MB），超过直接提示，不发请求。onProgress：总进度 0 ~ 100（多个文件按个数平均）
export async function uploadFiles(files: File[], type: 'topic' | 'video' | 'avatar' | 'file', maxMB?: number, onProgress?: OnProgress): Promise<string[]> {
  const urls: string[] = []
  for (let i = 0; i < files.length; i++) {
    const file = files[i]
    if (maxMB && file.size > maxMB * 1024 * 1024) throw new ApiError(`文件不能超过 ${maxMB}MB`)
    // 附件（file）要带上扩展名和大小：后端保留扩展名、挡掉网页脚本类型、检查大小上限
    const dot = file.name.lastIndexOf('.')
    const extra = type === 'file' ? `&ext=${encodeURIComponent(dot > 0 ? file.name.slice(dot + 1) : '')}&size=${file.size}` : ''
    const r = await api.post<{ urls: (string | PresignedUpload)[] }>(`/api/getUploadUrl?type=${encodeURIComponent(type)}${extra}`)
    // 后端把预签名结果序列化成了 JSON 字符串放在 urls[0]
    const first = r.urls?.[0]
    const info: PresignedUpload = typeof first === 'string' ? JSON.parse(first) : (first as PresignedUpload)
    if (!info?.uploadUrl || !info?.fileUrl) throw new ApiError('获取上传地址失败')
    await putFile(info.uploadUrl, file, onProgress && ((p) => onProgress(Math.round((i * 100 + p) / files.length))))
    urls.push(info.fileUrl)
  }
  onProgress?.(100)
  return urls
}
