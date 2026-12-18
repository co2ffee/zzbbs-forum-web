import { createContext, ReactNode, useContext, useState } from 'react'

// 轻量中英文切换（对应旧前台的 changeLanguage）
const dict = {
  zh: {
    exchange: '积分兑换', myScore: '我的积分', exchangeBtn: '兑换', exchangeNeed: '需要 {0} 积分', exchangeStock: '剩余 {0} 件', soldOut: '已兑完', notEnough: '积分不足',
    exchangeConfirm: '用 {0} 积分兑换「{1}」？', exchangeGets: '兑换后可获得：{0}', rewardText: '文本', rewardImage: '图片', rewardVideo: '视频', viewReward: '查看兑换内容', hideReward: '收起', copy: '复制', copied: '已复制', exchangeDoneTitle: '兑换成功',
    exchangeOk: '兑换成功，花费 {0} 积分', exchangeEmpty: '暂时没有可以兑换的商品', myExchanges: '我的兑换', exchangeProducts: '商品', exchangeNoOrders: '还没有兑换记录',
    market: '集市', marketBrowse: '逛逛', marketMine: '我的商品', marketBought: '我买到的', marketSold: '我卖出的', marketEmpty: '集市里还没有商品，来上架第一件吧',
    marketSeller: '卖家：{0}', marketMineTag: '我的', marketBuy: '购买', marketBuyConfirm: '用 {0} 积分向 {2} 购买「{1}」？积分会直接转给卖家', marketBuyOk: '购买成功，花费 {0} 积分', marketBoughtTitle: '购买成功', marketSoldCount: '已卖 {0}',
    marketList: '上架商品', marketEdit: '编辑商品', marketName: '商品名称', marketPrice: '价格（积分）', marketStock: '库存', marketUnlimited: '不限量', marketDesc: '简介（选填）', marketCover: '商品图片（选填）', marketContent: '付款后买家能看到的内容（文本，或者图片/视频，至少一样）', marketContentText: '文本内容',
    marketUploadImage: '上传图片', marketUploadVideo: '上传视频', marketRemoveFile: '移除文件', marketOn: '重新上架', marketOff: '下架', marketStatusOn: '上架中', marketStatusOff: '已下架', marketStatusAdmin: '被管理员下架', marketNoMine: '你还没有上架过商品', marketNoBought: '还没有买过东西', marketNoSold: '还没有卖出过东西', marketIncome: '收入 {0} 积分', marketBuyer: '买家：{0}', marketSaved: '已保存', marketFilesHint: '图片和视频都可以传多个（一次可选多个），最多 {0} 个；买家付款后全部能看到', marketFilesLimit: '最多 {0} 个文件，多出来的没有上传',
    orderPending: '待处理', orderDone: '已兑换', orderCanceled: '已取消（积分已退还）', remark: '备注', confirm: '确定',
    checkin: '每日签到', checkinBtn: '签到', checkedInBtn: '今日已签到', checkinRange: '每天随机获得 {0}~{1} 积分', checkinFixed: '每天获得 {0} 积分',
    checkinGot: '签到成功，获得 {0} 积分', checkinToday: '今天获得 {0} 积分', checkinStreak: '连续签到 {0} 天',
    makeupTitle: '补签', makeupHint: '用补签卡补签最近 {0} 天内漏掉的签到，获得和签到一样的积分，并接上连续签到天数。',
    cardCount: '补签卡 {0} 张', cardBuy: '购买（{0} 积分）', cardBought: '购买成功，现在有 {0} 张补签卡',
    missedCount: '漏签 {0} 天', makeupNone: '最近 {0} 天没有漏签', makeupBtn: '补签', makeupDoing: '补签中…',
    makeupNeedCard: '没有补签卡了，先买一张吧', makeupDone: '{0} 补签成功，获得 {1} 积分', makeupClose: '关闭',
    weekday0: '星期日', weekday1: '星期一', weekday2: '星期二', weekday3: '星期三', weekday4: '星期四', weekday5: '星期五', weekday6: '星期六',
    tags: '标签', topTen: '积分榜', publish: '发布话题', login: '登录', register: '注册', logout: '退出登录',
    profile: '个人主页', settings: '个人设置', notifications: '通知', search: '搜索', searchPlaceholder: '搜索话题',
    all: '全部', good: '精华', newest: '最新', hot: '热门', noanswer: '无人问津',
    username: '用户名', password: '密码', email: '邮箱', invite: '邀请码', captcha: '验证码',
    mobile: '手机号', smsCode: '短信验证码', sendCode: '发送验证码', mobileLogin: '手机号登录', passwordLogin: '账号密码登录',
    noAccount: '没有账号？去注册', hasAccount: '已有账号？去登录', socialLogin: '通过 {0} 登录/注册',
    comments: '评论', views: '浏览', top: '置顶', essence: '精华', empty: '暂无内容',
    like: '赞', collect: '收藏', uncollect: '取消收藏', edit: '编辑', delete: '删除', reply: '回复', save: '保存', cancel: '取消',
    submitComment: '发表评论', loginToComment: '请登录后评论', commentPlaceholder: '写下你的评论（支持 Markdown）',
    otherTopics: '作者的其他话题', topics: '话题', collects: '收藏', score: '积分', rank: '排名',
    searchResult: '搜索结果', activated: '帐号激活成功', notActive: '你的帐号还没有激活',
    sendActiveEmail: '发送激活邮件', bio: '个人简介', website: '个人网站', emailNotify: '接收邮件通知',
    saved: '已保存', uploadAvatar: '上传头像', bindEmail: '绑定/修改邮箱', newEmail: '新邮箱', emailCode: '邮箱验证码',
    updatePassword: '修改密码', oldPassword: '旧密码', newPassword: '新密码', token: '我的 Token', refreshToken: '刷新 Token',
    unread: '未读', read: '已读', title: '标题', content: '内容（Markdown）', tagsHint: '标签（最多 5 个）',
    uploadImage: '上传图片', uploadVideo: '上传视频', uploadFile: '上传附件', uploadFileHint: '任意文件，最大 {n}MB', language: 'English',
    notifyComment: '{0} 评论了你的话题 {1}', notifyReply: '{0} 回复了你在话题 {1} 中的评论',
    notifyCollect: '{0} 收藏了你的话题 {1}', notifyOther: '{0} 与你的话题 {1} 有新动态', menu: '菜单', notFound: '页面不存在', backHome: '返回首页',
  },
  en: {
    exchange: 'Redeem', myScore: 'My points', exchangeBtn: 'Redeem', exchangeNeed: '{0} points', exchangeStock: '{0} left', soldOut: 'Sold out', notEnough: 'Not enough points',
    exchangeConfirm: 'Redeem "{1}" for {0} points?', exchangeGets: 'You get: {0}', rewardText: 'text', rewardImage: 'image', rewardVideo: 'video', viewReward: 'View what you got', hideReward: 'Hide', copy: 'Copy', copied: 'Copied', exchangeDoneTitle: 'Redeemed!',
    exchangeOk: 'Redeemed for {0} points', exchangeEmpty: 'Nothing to redeem yet', myExchanges: 'My redemptions', exchangeProducts: 'Products', exchangeNoOrders: 'No redemptions yet',
    market: 'Market', marketBrowse: 'Browse', marketMine: 'My items', marketBought: 'Bought', marketSold: 'Sold', marketEmpty: 'Nothing for sale yet. List the first item!',
    marketSeller: 'Seller: {0}', marketMineTag: 'Mine', marketBuy: 'Buy', marketBuyConfirm: 'Buy "{1}" from {2} for {0} points? The points go straight to the seller', marketBuyOk: 'Purchased for {0} points', marketBoughtTitle: 'Purchased', marketSoldCount: '{0} sold',
    marketList: 'List an item', marketEdit: 'Edit item', marketName: 'Name', marketPrice: 'Price (points)', marketStock: 'Stock', marketUnlimited: 'Unlimited', marketDesc: 'Description (optional)', marketCover: 'Cover image (optional)', marketContent: 'What the buyer gets after paying (text, or an image/video; at least one)', marketContentText: 'Text',
    marketUploadImage: 'Upload image', marketUploadVideo: 'Upload video', marketRemoveFile: 'Remove file', marketOn: 'Relist', marketOff: 'Take down', marketStatusOn: 'On sale', marketStatusOff: 'Off shelf', marketStatusAdmin: 'Removed by admin', marketNoMine: "You haven't listed anything yet", marketNoBought: 'Nothing bought yet', marketNoSold: 'Nothing sold yet', marketIncome: '+{0} points', marketBuyer: 'Buyer: {0}', marketSaved: 'Saved', marketFilesHint: 'You can add several images and videos (select many at once), up to {0}; the buyer gets all of them', marketFilesLimit: 'At most {0} files; the extra ones were not uploaded',
    orderPending: 'Pending', orderDone: 'Redeemed', orderCanceled: 'Canceled (points refunded)', remark: 'Note', confirm: 'OK',
    checkin: 'Daily check-in', checkinBtn: 'Check in', checkedInBtn: 'Checked in today', checkinRange: 'Earn {0}-{1} points at random every day', checkinFixed: 'Earn {0} points every day',
    checkinGot: 'Checked in! +{0} points', checkinToday: 'Earned {0} points today', checkinStreak: '{0}-day streak',
    makeupTitle: 'Make up', makeupHint: 'Use a make-up card to check in for a day you missed in the last {0} days. You get the usual points and keep your streak.',
    cardCount: '{0} make-up card(s)', cardBuy: 'Buy ({0} points)', cardBought: 'Bought! You now have {0} card(s)',
    missedCount: '{0} missed day(s)', makeupNone: 'No missed days in the last {0} days', makeupBtn: 'Make up', makeupDoing: 'Working…',
    makeupNeedCard: 'No cards left. Buy one first.', makeupDone: '{0} made up, +{1} points', makeupClose: 'Close',
    weekday0: 'Sunday', weekday1: 'Monday', weekday2: 'Tuesday', weekday3: 'Wednesday', weekday4: 'Thursday', weekday5: 'Friday', weekday6: 'Saturday',
    tags: 'Tags', topTen: 'Top 100', publish: 'New topic', login: 'Log in', register: 'Sign up', logout: 'Log out',
    profile: 'Profile', settings: 'Settings', notifications: 'Notifications', search: 'Search', searchPlaceholder: 'Search topics',
    all: 'All', good: 'Featured', newest: 'Newest', hot: 'Hot', noanswer: 'Unanswered',
    username: 'Username', password: 'Password', email: 'Email', invite: 'Invite code', captcha: 'Captcha',
    mobile: 'Mobile', smsCode: 'SMS code', sendCode: 'Send code', mobileLogin: 'Log in with mobile', passwordLogin: 'Log in with password',
    noAccount: 'No account? Sign up', hasAccount: 'Have an account? Log in', socialLogin: 'Continue with {0}',
    comments: 'Comments', views: 'views', top: 'Pinned', essence: 'Featured', empty: 'Nothing here yet',
    like: 'Like', collect: 'Collect', uncollect: 'Uncollect', edit: 'Edit', delete: 'Delete', reply: 'Reply', save: 'Save', cancel: 'Cancel',
    submitComment: 'Post comment', loginToComment: 'Log in to comment', commentPlaceholder: 'Write a comment (Markdown supported)',
    otherTopics: "Author's other topics", topics: 'Topics', collects: 'Collects', score: 'Score', rank: 'Rank',
    searchResult: 'Search results', activated: 'Account activated', notActive: 'Your account is not activated yet',
    sendActiveEmail: 'Send activation email', bio: 'Bio', website: 'Website', emailNotify: 'Email notifications',
    saved: 'Saved', uploadAvatar: 'Upload avatar', bindEmail: 'Bind / change email', newEmail: 'New email', emailCode: 'Email code',
    updatePassword: 'Change password', oldPassword: 'Old password', newPassword: 'New password', token: 'My token', refreshToken: 'Refresh token',
    unread: 'Unread', read: 'Read', title: 'Title', content: 'Content (Markdown)', tagsHint: 'Tags (up to 5)',
    uploadImage: 'Upload image', uploadVideo: 'Upload video', uploadFile: 'Upload file', uploadFileHint: 'Any file, up to {n}MB', language: '中文',
    notifyComment: '{0} commented on your topic {1}', notifyReply: '{0} replied to your comment in {1}',
    notifyCollect: '{0} collected your topic {1}', notifyOther: '{0} has new activity on your topic {1}', menu: 'Menu', notFound: 'Page not found', backHome: 'Back to home',
  },
} as const

export type Key = keyof typeof dict.zh
type Lang = 'zh' | 'en'
interface Ctx { lang: Lang; setLang: (l: Lang) => void; t: (k: Key, ...args: string[]) => string }
const I18n = createContext<Ctx>(null as any)
export const useI18n = () => useContext(I18n)

const LANG_KEY = 'zzbbs_lang'
export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => {
    try { return (localStorage.getItem(LANG_KEY) as Lang) || 'zh' } catch { return 'zh' }
  })
  const setLang = (l: Lang) => { setLangState(l); try { localStorage.setItem(LANG_KEY, l) } catch { /* ignore */ } }
  const t = (k: Key, ...args: string[]) => args.reduce((s: string, a, i) => s.replace(`{${i}}`, a), dict[lang][k] as string)
  return <I18n.Provider value={{ lang, setLang, t }}>{children}</I18n.Provider>
}
