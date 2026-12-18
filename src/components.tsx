import { ReactNode, useEffect, useState } from 'react'
import { Link as RouterLink } from 'react-router-dom'
import {
  Alert, Avatar, Box, Button, Chip, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, LinearProgress, List, ListItem, ListItemAvatar, ListItemText, Pagination, Paper, Stack, Typography,
} from '@mui/material'
import MarkdownIt from 'markdown-it'
import DOMPurify from 'dompurify'
import { api, fmtTime, Page, TopicItem, uploadFiles, User } from './api'
import { useAuth } from './auth'
import { useI18n } from './i18n'
import { useSite } from './site'

// html: true —— 话题里的视频是 <video> 标签（旧页面上传视频就是插入这种 HTML），需要保留原始 HTML。
// 安全完全靠下面的 DOMPurify 净化：只放行文章需要的标签，去掉脚本、事件属性、javascript: 链接、表单、样式等。
const md = new MarkdownIt({ html: true, linkify: true, breaks: true })

const PURIFY_CONFIG = {
  ADD_TAGS: ['video', 'source'],
  ADD_ATTR: ['controls', 'src', 'type', 'poster', 'target'],
  // 表单/输入框可以被用来做钓鱼；style 属性可以做遮罩层覆盖整个页面；其余是常见的注入载体
  FORBID_TAGS: ['form', 'input', 'button', 'textarea', 'select', 'option', 'style', 'iframe', 'object', 'embed', 'link', 'meta', 'base'],
  FORBID_ATTR: ['style'],
}

// 外链统一在新窗口打开，并且不把来源页面信息带过去
DOMPurify.addHook('afterSanitizeAttributes', (node) => {
  if (node.tagName === 'A' && node.getAttribute('href')) {
    node.setAttribute('target', '_blank')
    node.setAttribute('rel', 'noopener noreferrer')
  }
})

// @用户名 转成个人主页链接（跳过代码块里的内容太复杂，这里只处理行内普通文本）
const mention = (text: string) => text.replace(/(^|[\s>])@([A-Za-z0-9]{2,16})(?=$|[\s,.;:!?，。！？])/g, '$1[@$2](/user/$2)')

// 评论开头的“@某人 ”是回复时自动加的，显示成“回复 某人：”，名字是个人主页链接（蓝色）
const replyLabel = (text: string) => text.replace(/^@([A-Za-z0-9]{2,16})[ \t]+/, '回复 [$1](/user/$1)：')

// 附件链接：文字以“📎 ”开头（上传附件时自动插入）。存储桶里的文件名是随机的，下载时改回链接文字里的原文件名
export const ATTACHMENT_MARK = '📎 '

// 文件名放进 markdown 链接文字前，转义会被当成语法的字符
const escapeMd = (s: string) => s.replace(/[\\`*_[\]()<>#!|~]/g, (c) => `\\${c}`)

export const fmtSize = (n: number) => (n >= 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`)

// 上传附件后插入内容的片段：[📎 原文件名](地址) （大小）
export const attachmentSnippet = (name: string, size: number, url: string) => `[${ATTACHMENT_MARK}${escapeMd(name)}](${url}) (${fmtSize(size)})`

async function downloadAttachment(a: HTMLAnchorElement) {
  const name = (a.textContent || '').slice(ATTACHMENT_MARK.length).trim() || 'download'
  try {
    const res = await fetch(a.href)
    if (!res.ok) throw new Error(String(res.status))
    const blob = await res.blob()
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = name
    document.body.appendChild(link)
    link.click()
    link.remove()
    setTimeout(() => URL.revokeObjectURL(url), 60000)
  } catch {
    // 存储桶不允许跨域读取等情况：直接打开文件地址（文件名会是随机的）
    window.open(a.href, '_blank', 'noopener,noreferrer')
  }
}

const onMarkdownClick = (e: React.MouseEvent<HTMLElement>) => {
  const a = (e.target as HTMLElement).closest('a')
  if (!a || !(a.textContent || '').startsWith(ATTACHMENT_MARK) || !/^https?:/.test(a.href)) return
  e.preventDefault()
  downloadAttachment(a)
}

export function Markdown({ text, style, comment }: { text: string; style?: string; comment?: boolean }) {
  // style=RICH 的历史内容是 HTML，MD 是 markdown，统一消毒后渲染
  const src = comment ? replyLabel(text || '') : text || ''
  const html = style === 'RICH' ? text : md.render(mention(src))
  return <Box className="md" onClick={onMarkdownClick} sx={{ '& img, & video': { maxWidth: '100%' }, '& pre': { overflow: 'auto', p: 1, bgcolor: 'grey.100' }, '& a': { wordBreak: 'break-all' } }}
    dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(html, PURIFY_CONFIG) }} />
}

// 通用异步加载
export function useAsync<T>(fn: () => Promise<T>, deps: unknown[]) {
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    let alive = true
    setLoading(true)
    setError('')
    fn().then((d) => alive && setData(d)).catch((e) => alive && setError(e.message)).finally(() => alive && setLoading(false))
    return () => { alive = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
  return { data, error, loading, setData }
}

export function Status({ loading, error }: { loading: boolean; error: string }) {
  if (loading) return <Box sx={{ textAlign: 'center', py: 6 }}><CircularProgress /></Box>
  if (error) return <Alert severity="error">{error}</Alert>
  return null
}

export function TopicList({ page, onPage }: { page: Page<TopicItem>; onPage: (n: number) => void }) {
  const pages = Math.max(1, Math.ceil(page.total / page.size))
  return (
    <Paper>
      <List disablePadding>
        {page.records.map((t) => (
          <ListItem key={t.id} divider component={RouterLink} to={`/topic/${t.id}`} sx={{ color: 'inherit' }}>
            <ListItemAvatar><Avatar src={t.avatar}>{t.username?.[0]}</Avatar></ListItemAvatar>
            <ListItemText
              primary={<Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
                {t.top && <Chip size="small" color="warning" label="置顶" />}
                {t.good && <Chip size="small" color="success" label="精华" />}
                <span>{t.title}</span>
              </Stack>}
              secondary={`${t.username} · ${fmtTime(t.inTime)} · ${t.commentCount} 评论 · ${t.view} 浏览`}
            />
          </ListItem>
        ))}
        {page.records.length === 0 && <ListItem><ListItemText secondary="暂无内容" /></ListItem>}
      </List>
      {pages > 1 && (
        <Box sx={{ display: 'flex', justifyContent: 'center', p: 2 }}>
          <Pagination count={pages} page={page.current} onChange={(_, n) => onPage(n)} />
        </Box>
      )}
    </Paper>
  )
}

export function Captcha({ onRefresh }: { onRefresh?: () => void }) {
  const [k, setK] = useState(Date.now())
  void onRefresh
  return <img src={`/common/captcha?${k}`} alt="captcha" style={{ height: 40, cursor: 'pointer' }} onClick={() => setK(Date.now())} title="点击刷新" />
}

export const Title = ({ children }: { children: ReactNode }) => <Typography variant="h5" sx={{ mb: 2 }}>{children}</Typography>

// 上传进度条：显示百分比（上传完成、服务器处理时停在 100%）
export function UploadProgress({ value }: { value: number }) {
  return (
    <Stack direction="row" spacing={1} sx={{ alignItems: 'center', minWidth: 120, flexGrow: 1, maxWidth: 260 }}>
      <LinearProgress variant="determinate" value={value} sx={{ flexGrow: 1, height: 6, borderRadius: 3 }} />
      <Typography variant="caption" color="text.secondary" sx={{ minWidth: 36, textAlign: 'right' }}>{value}%</Typography>
    </Stack>
  )
}

// 上传图片/视频按钮：话题、评论的输入框共用。上传成功后把 markdown 图片 / <video> 标签交给 onInsert，由调用方追加到内容末尾。
export function UploadButtons({ onInsert }: { onInsert: (snippet: string) => void }) {
  const { t } = useI18n()
  const site = useSite()
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState(0)
  const [err, setErr] = useState('')
  // 后端没开放附件（旧版本后端没有这个配置，或者设成了 0）就不显示“上传附件”
  const fileLimit = Number(site.uploadFileSizeLimit) || 0
  const upload = async (file: File | undefined, type: 'topic' | 'video' | 'file') => {
    if (!file) return
    setErr('')
    setProgress(0)
    setBusy(true)
    try {
      const limit = type === 'file' ? fileLimit : Number(type === 'video' ? site.uploadVideoSizeLimit : site.uploadImageSizeLimit) || undefined
      const [url] = await uploadFiles([file], type, limit, setProgress)
      onInsert(type === 'video' ? `<video controls src="${url}"></video>` : type === 'file' ? attachmentSnippet(file.name, file.size, url) : `![](${url})`)
    } catch (e: any) { setErr(e.message) } finally { setBusy(false) }
  }
  return (
    <Stack spacing={1}>
      <Stack direction="row" spacing={1} useFlexGap sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
        <Button component="label" size="small" variant="outlined" disabled={busy}>{t('uploadImage')}
          <input hidden type="file" accept="image/*" onChange={(e) => { upload(e.target.files?.[0], 'topic'); e.target.value = '' }} />
        </Button>
        <Button component="label" size="small" variant="outlined" disabled={busy}>{t('uploadVideo')}
          <input hidden type="file" accept="video/mp4" onChange={(e) => { upload(e.target.files?.[0], 'video'); e.target.value = '' }} />
        </Button>
        {fileLimit > 0 && (
          <Button component="label" size="small" variant="outlined" disabled={busy} title={t('uploadFileHint').replace('{n}', String(fileLimit))}>{t('uploadFile')}
            <input hidden type="file" onChange={(e) => { upload(e.target.files?.[0], 'file'); e.target.value = '' }} />
          </Button>
        )}
        {busy && <UploadProgress value={progress} />}
      </Stack>
      {err && <Alert severity="error" onClose={() => setErr('')}>{err}</Alert>}
    </Stack>
  )
}

// 把片段追加到内容末尾（前面不是换行就先换一行）
export const appendSnippet = (content: string, snippet: string) =>
  `${content}${content && !content.endsWith('\n') ? '\n' : ''}${snippet}\n`

// 积分榜：电脑端放在首页话题列表右边（compact），窄屏仍然是 /top100 单独页面
export function ScoreBoard({ compact = false, refreshKey = 0 }: { compact?: boolean; refreshKey?: number }) {
  const { t } = useI18n()
  const { data, loading, error } = useAsync(() => api.get<User[]>('/api/top100'), [refreshKey])
  return (
    // compact 时由外层容器负责固定在右侧（和签到卡片一起），这里只负责在剩余高度里滚动
    <Paper sx={compact ? { flex: 1, minHeight: 0, overflowY: 'auto' } : undefined}>
      {compact && <Typography variant="subtitle1" sx={{ px: 2, py: 1.5, fontWeight: 600 }}>{t('topTen')}</Typography>}
      <Status loading={loading} error={error} />
      {data && (
        <List disablePadding dense={compact}>
          {data.map((u, i) => (
            <ListItem key={u.id} divider={i < data.length - 1} component={RouterLink} to={`/user/${u.username}`} sx={{ color: 'inherit', gap: 1 }}
              secondaryAction={<Typography variant={compact ? 'caption' : 'body1'} color="text.secondary">{t('score')} {u.score ?? 0}</Typography>}>
              <Typography sx={{ width: compact ? 24 : 36, flexShrink: 0 }} color={i < 3 ? 'primary' : 'text.secondary'} variant={compact ? 'body2' : 'body1'}>{i + 1}</Typography>
              <ListItemAvatar sx={{ minWidth: 0 }}><Avatar src={u.avatar} sx={compact ? { width: 28, height: 28 } : undefined}>{u.username[0]}</Avatar></ListItemAvatar>
              <ListItemText primary={u.username} slotProps={{ primary: { noWrap: true } }} sx={{ minWidth: 0, pr: compact ? 5 : 0 }} />
            </ListItem>
          ))}
        </List>
      )}
    </Paper>
  )
}

interface CheckinStatus {
  enabled: boolean; checkedIn: boolean; todayScore?: number | null; streak: number; scoreMin: number; scoreMax: number
  // 补签卡（后端新版本才有；没有这些字段时不显示补签入口）
  cards?: number; cardPrice?: number; makeupDays?: number; missedDays?: string[]
}

// 补签：用补签卡补最近几天漏掉的签到；卡用积分购买
function MakeupDialog({ open, st, onClose, onChanged }: {
  open: boolean; st: CheckinStatus; onClose: () => void; onChanged: (totalScore?: number) => void
}) {
  const { t } = useI18n()
  const [busy, setBusy] = useState('')
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  useEffect(() => { if (open) setMsg(null) }, [open])
  const cards = st.cards ?? 0
  const missed = st.missedDays ?? []
  const run = async (key: string, fn: () => Promise<string>) => {
    if (busy) return
    setBusy(key); setMsg(null)
    try { setMsg({ ok: true, text: await fn() }) } catch (e: any) { setMsg({ ok: false, text: e.message }) } finally { setBusy('') }
  }
  const buy = () => run('buy', async () => {
    const r = await api.post<{ cards: number; totalScore: number }>('/api/checkin/card/buy')
    onChanged(r.totalScore)
    return t('cardBought', String(r.cards))
  })
  const makeup = (date: string) => run(date, async () => {
    const r = await api.post<{ score: number; streak: number; totalScore: number }>('/api/checkin/makeup', { date })
    onChanged(r.totalScore)
    return t('makeupDone', date, String(r.score))
  })
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs">
      <DialogTitle>{t('makeupTitle')}</DialogTitle>
      <DialogContent>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>{t('makeupHint', String(st.makeupDays ?? 0))}</Typography>
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 2 }}>
          <Typography sx={{ flex: 1 }}>{t('cardCount', String(cards))}</Typography>
          {(st.cardPrice ?? 0) > 0 && (
            <Button size="small" variant="outlined" disabled={!!busy} onClick={buy}>{t('cardBuy', String(st.cardPrice))}</Button>
          )}
        </Stack>
        {missed.length === 0 ? (
          <Typography color="text.secondary">{t('makeupNone', String(st.makeupDays ?? 0))}</Typography>
        ) : (
          <List dense disablePadding>
            {missed.map((d) => (
              <ListItem key={d} disableGutters secondaryAction={
                <Button size="small" variant="contained" disabled={!!busy || cards <= 0} onClick={() => makeup(d)}>
                  {busy === d ? t('makeupDoing') : t('makeupBtn')}
                </Button>
              }>
                <ListItemText primary={d} secondary={t('weekday' + new Date(d + 'T00:00:00').getDay() as any)} />
              </ListItem>
            ))}
          </List>
        )}
        {cards <= 0 && missed.length > 0 && <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>{t('makeupNeedCard')}</Typography>}
        {msg && <Alert severity={msg.ok ? 'success' : 'error'} sx={{ mt: 1.5 }} onClose={() => setMsg(null)}>{msg.text}</Alert>}
      </DialogContent>
      <DialogActions><Button onClick={onClose}>{t('makeupClose')}</Button></DialogActions>
    </Dialog>
  )
}

// 每日签到：每天随机获得积分，范围由后台设置。后端没开启、接口还没上线、请求失败时整块隐藏，不影响首页。
export function CheckinCard({ onCheckedIn }: { onCheckedIn?: () => void }) {
  const { t } = useI18n()
  const { updateUser } = useAuth()
  const [st, setSt] = useState<CheckinStatus | null>(null)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [makeupOpen, setMakeupOpen] = useState(false)

  useEffect(() => {
    let alive = true
    api.get<CheckinStatus>('/api/checkin/status').then((d) => alive && setSt(d)).catch(() => {})
    return () => { alive = false }
  }, [])

  const refresh = (totalScore?: number) => {
    if (totalScore !== undefined) updateUser({ score: totalScore })
    api.get<CheckinStatus>('/api/checkin/status').then(setSt).catch(() => {})
    onCheckedIn?.()
  }

  if (!st || !st.enabled) return null

  const doCheckin = async () => {
    if (busy || st.checkedIn) return
    setBusy(true)
    setMsg(null)
    try {
      const r = await api.post<{ score: number; streak: number; totalScore: number }>('/api/checkin')
      setSt({ ...st, checkedIn: true, todayScore: r.score, streak: r.streak })
      updateUser({ score: r.totalScore })
      setMsg({ ok: true, text: t('checkinGot', String(r.score)) })
      onCheckedIn?.()
    } catch (e: any) {
      setMsg({ ok: false, text: e.message })
      // 可能是别处已经签过了：刷新一下状态
      api.get<CheckinStatus>('/api/checkin/status').then(setSt).catch(() => {})
    } finally { setBusy(false) }
  }

  const range = st.scoreMin === st.scoreMax
    ? t('checkinFixed', String(st.scoreMin))
    : t('checkinRange', String(st.scoreMin), String(st.scoreMax))
  return (
    <Paper sx={{ p: 2, flexShrink: 0 }}>
      <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>{t('checkin')}</Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
        {st.checkedIn ? t('checkinToday', String(st.todayScore ?? 0)) : range}
        {st.streak > 0 && ` · ${t('checkinStreak', String(st.streak))}`}
      </Typography>
      <Button fullWidth variant="contained" disabled={busy || st.checkedIn} onClick={doCheckin}>
        {st.checkedIn ? t('checkedInBtn') : t('checkinBtn')}
      </Button>
      {(st.makeupDays ?? 0) > 0 && (
        <Stack direction="row" sx={{ mt: 1, alignItems: 'center', justifyContent: 'space-between' }}>
          <Typography variant="body2" color="text.secondary">
            {t('cardCount', String(st.cards ?? 0))}
            {(st.missedDays?.length ?? 0) > 0 && ` · ${t('missedCount', String(st.missedDays!.length))}`}
          </Typography>
          <Button size="small" onClick={() => setMakeupOpen(true)}>{t('makeupTitle')}</Button>
        </Stack>
      )}
      {msg && <Alert severity={msg.ok ? 'success' : 'error'} sx={{ mt: 1 }} onClose={() => setMsg(null)}>{msg.text}</Alert>}
      <MakeupDialog open={makeupOpen} st={st} onClose={() => setMakeupOpen(false)} onChanged={refresh} />
    </Paper>
  )
}
