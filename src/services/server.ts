// LX Server API client — verified against live server 10.0.0.1:9527
export interface SongItem {
  name: string;
  singer: string;
  source: string;
  songmid: string;
  albumId: string;
  interval: string;
  albumName?: string;
  lrc?: string | null;
  img?: string;
  hash?: string;
  otherSource?: unknown;
  types?: { type: string; size: string }[];
  _types?: Record<string, { size: string }>;
  typeUrl?: Record<string, string>;
  container?: string; // 媒体库源：音频容器（ape/wma 等无损需服务端转码，ExoPlayer 解不了）
}

export interface SongListMeta {
  play_count?: string;
  id: string;
  author?: string;
  name: string;
  time?: string;
  img?: string;
  total?: number;
  desc?: string;
  source?: string;
}

export interface ServerConfig {
  'player.enableAuth'?: boolean;
  'user.enablePublicRestriction'?: boolean;
  [k: string]: unknown;
}

export function normalizeBase(url: string): string {
  let u = url.trim().replace(/\/+$/, '');
  if (!u) return ''; // web 部署形态:空 base=同源相对路径(fetch('/api/...'))
  if (!/^https?:\/\//.test(u)) u = 'http://' + u;
  return u;
}

export async function req(path: string, init?: RequestInit & { base?: string; timeout?: number }) {
  // 服务器对并发请求返回 500（实测 6 并发 5 个 500），全局串行化 + 失败重试一次
  return enqueue(() => reqOnce(path, init, 0));
}

async function reqOnce(path: string, init: RequestInit & { base?: string; timeout?: number } | undefined, attempt: number): Promise<unknown> {
  const base = normalizeBase(init?.base || store.base);
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), init?.timeout ?? 12000);
  const headers: Record<string, string> = { ...(init?.headers as Record<string, string> | undefined) };
  if (store.token && !headers['x-user-token']) headers['x-user-token'] = store.token;
  // [Gate 2026-09-14] 补用户名:服务器音源接口按 token+用户名解析归属(未登录 401)
  if (store.username && !headers['x-user-name']) headers['x-user-name'] = store.username;
  try {
    const r = await fetch(base + path, { ...init, headers, signal: ctrl.signal });
    const text = await r.text();
    let data: unknown = text;
    try { data = JSON.parse(text); } catch { /* keep text */ }
    if (!r.ok) {
      // 500 多为服务端并发/上游抖动，退避后重试一次
      if (r.status >= 500 && attempt < 1) {
        await new Promise<void>(res => setTimeout(() => res(), 600));
        return reqOnce(path, init, attempt + 1);
      }
      // lx163g:401=token 失效(服务器重建/换密)——用存档凭据自动重登一次并重放(attempt 1→2,登录请求自身 attempt=5 不进)
      // [KAI 20260928 老板 16:43 指正]:仅**会话内 token 失效**才自动重登;未登录/已登出(store.token 空)的 401=匿名合法态(lx177)——
      // 存档凭据过期时每个 401 烧一次注定失败的 10s 重登 POST,全局串行队列被堵死=未登录时全 app 交互冻结(媒体库 + 点不动)
      if (r.status === 401 && attempt < 2 && !path.includes('/api/user/login') && store.token) {
        if (await tryRelogin()) return reqOnce(path, init, 2);
      }
      // lx177(老板 0923 08:20 登录非必须):未登录 401 不再广播跳登录页——
      // 浏览/本地音源/媒体库/匿名直链均合法匿名形态,自动跳转打断播放;
      // 需要登录的场景(在线取链失败弹窗)已有「去登录」按钮主动引导。
      throw Object.assign(new Error('HTTP ' + r.status), { status: r.status, data });
    }
    return data;
  } finally {
    clearTimeout(t);
  }
}

// 全局串行队列：同一时刻只发 1 个请求
let queueTail: Promise<unknown> = Promise.resolve();
function enqueue<T>(job: () => Promise<T>): Promise<T> {
  const run = queueTail.then(job, job as (v: unknown) => Promise<T>);
  queueTail = run.catch(() => undefined);
  return run;
}

// Tiny module-level store so req() can run before React mounts
export const store = {
  base: '',
  token: '',
  username: '',
};

// lx163g:登录凭据持久化(可选)——服务器重建/换 token 后 401 自动重登,歌单不再集体蒸发
import { createMMKV } from 'react-native-mmkv';
const credKv = createMMKV({ id: 'nextmusic-creds' });
// lx164:服务器音源列表缓存——不可达时回退,列表不再清空(仅 disconnectServer 可清)
const csKv = createMMKV({ id: 'nextmusic-cs-cache' });
export type CsItem = { id: string; name: string; version: string; enabled: boolean; channels: string[] };
export const csCache = {
  save(list: CsItem[]): void { try { csKv.set('list', JSON.stringify(list)); } catch { /* ignore */ } },
  read(): CsItem[] { try { return JSON.parse(csKv.getString('list') || '[]') as CsItem[]; } catch { return []; } },
  clear(): void { csKv.remove('list'); },
};
export function saveCreds(username: string, password: string) {
  if (username && password) credKv.set('c', JSON.stringify({ username, password }));
}
export function clearCreds() { credKv.set('c', ''); }
function readCreds(): { username: string; password: string } | null {
  try { return JSON.parse(credKv.getString('c') || 'null'); } catch { return null; }
}
let reloginInFlight: Promise<boolean> | null = null;
/** 会话过期时用本地存档凭据静默续登，返回最新 token/username/avatar（供 AppState 同步头像与会话） */
export async function refreshSession(): Promise<{ token: string; username?: string; avatar?: string | null } | null> {
  const c = readCreds();
  if (!c || !store.base) return null;
  try {
    const r = (await reqOnce('/api/user/login', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(c), timeout: 10000,
    }, 5)) as { token?: string; username?: string; avatar?: string | null };
    if (!r?.token) return null;
    store.token = r.token;
    return { token: r.token, username: r.username, avatar: r.avatar ?? null };
  } catch { return null; }
}
async function tryRelogin(): Promise<boolean> {
  const c = readCreds();
  if (!c || !store.base) return false;
  if (reloginInFlight) return reloginInFlight;
  reloginInFlight = (async () => {
    try {
      const r = (await reqOnce('/api/user/login', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(c), timeout: 10000,
      }, 5)) as { token?: string }; // attempt=5:绕过 500 重试分支直达
      if (r?.token) { store.token = r.token; return true; }
      return false;
    } catch { return false; }
    finally { setTimeout(() => { reloginInFlight = null; }, 1000); }
  })();
  return reloginInFlight;
}

export const api = {
  async probe(base: string): Promise<ServerConfig> {
    return req('/api/music/config', { base, timeout: 6000 }) as Promise<ServerConfig>;
  },
  async search(kw: string, source = 'kw'): Promise<SongItem[]> {
    const q = `?name=${encodeURIComponent(kw)}&source=${encodeURIComponent(source)}`;
    return (await req('/api/music/search' + q)) as SongItem[];
  },
  async hotSearch(): Promise<string[]> {
    try {
      const d = await req('/api/music/hotSearch');
      if (Array.isArray(d)) return d.slice(0, 30) as string[];
      if (d && Array.isArray((d as { source?: { data?: string[] } }).source?.data)) {
        return (d as { source: { data: string[] } }).source.data.slice(0, 30);
      }
      if (d && Array.isArray((d as { source?: unknown[] }).source)) {
        return ((d as { source: unknown[] }).source as { name?: string }[]).map(x => x.name || '').filter(Boolean).slice(0, 30);
      }
      return [];
    } catch { return []; }
  },
  async musicUrl(songInfo: SongItem, type = '128k'): Promise<{ url: string; type: string; sourceName?: string }> {
    return req('/api/music/url', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ songInfo, type, source: songInfo.source }),
      timeout: 20000,
    }) as Promise<{ url: string; type: string; sourceName?: string }>;
  },
  async lyric(songInfo: SongItem): Promise<{ lyric?: string; tlyric?: string; rlyric?: string; lxlyric?: string; lrc?: string }> {
    try {
      // lxserver: GET with query params (not POST)
      const q = `?source=${encodeURIComponent(songInfo.source)}&songmid=${encodeURIComponent(songInfo.songmid)}&name=${encodeURIComponent(songInfo.name)}&singer=${encodeURIComponent(songInfo.singer)}&hash=${encodeURIComponent(songInfo.hash || '')}&interval=${encodeURIComponent(songInfo.interval || '')}`;
      return (await req('/api/music/lyric' + q)) as { lyric?: string; tlyric?: string; rlyric?: string; lxlyric?: string; lrc?: string };
    } catch { return {}; }
  },



  // ===== 服务器端自定义音源(原版三态鉴权对齐) =====
  // 原版语义: 公共源(owner=open)管理需管理员密码;登录用户管理自己名下私有源;开了 enablePublicRestriction 全部要求登录
  // auth: 已登录 → req() 自动带 x-user-token(私有源); 管理员 → 额外带 x-frontend-auth(公共源)
  csAdminAuth: '' as string | null, // 管理员密码(会话内存,不持久化)
  csHeaders(): Record<string, string> {
    const h: Record<string, string> = { 'Content-Type': 'application/json' };
    if (api.csAdminAuth) h['x-frontend-auth'] = api.csAdminAuth;
    return h;
  },
  async csList(): Promise<{ id: string; name: string; version: string; enabled: boolean; channels: string[] }[]> {
    // 0922:不再内部吞错——拉取失败要让 UI 显式报错(老板实锤:静默空列表=「看不到后台配置的音源」无从排查)
    const q = store.token && store.username ? `?username=${encodeURIComponent(store.username)}` : '';
    return (await req('/api/custom-source/list' + q, { headers: api.csHeaders() })) as never;
  },
  /** share=true 公共源(全端共享,服务端 username 缺省→_open, 需管理员); false=登录用户私有源 */
  async csUpload(filename: string, script: string, share = true): Promise<void> {
    const body: Record<string, unknown> = { filename, content: script };
    if (!share && store.username) body.username = store.username;
    await req('/api/custom-source/upload', { method: 'POST', headers: api.csHeaders(), body: JSON.stringify(body) });
  },
  async csAddUrl(url: string, share = true): Promise<void> {
    const body: Record<string, unknown> = { url };
    if (!share && store.username) body.username = store.username;
    await req('/api/custom-source/upload', { method: 'POST', headers: api.csHeaders(), body: JSON.stringify(body) });
  },
  /** 管理员密码验证(/api/admin/verify), 通过则缓存到会话供后续公共源操作 */
  async csVerifyAdmin(password: string): Promise<boolean> {
    try {
      const r = (await req('/api/admin/verify', { method: 'POST', headers: { 'x-frontend-auth': password } })) as { success?: boolean };
      const ok = !!r?.success;
      api.csAdminAuth = ok ? password : null;
      return ok;
    } catch { api.csAdminAuth = null; return false; }
  },
  async csToggle(id: string, enabled: boolean): Promise<void> {
    await req('/api/custom-source/toggle', { method: 'POST', headers: api.csHeaders(), body: JSON.stringify({ id, enabled, username: store.username || undefined }) });
  },
  async csDelete(id: string): Promise<void> {
    await req('/api/custom-source/delete', { method: 'POST', headers: api.csHeaders(), body: JSON.stringify({ id, username: store.username || undefined }) });
  },
  async csReorder(ids: string[]): Promise<void> {
    await req('/api/custom-source/reorder', { method: 'POST', headers: api.csHeaders(), body: JSON.stringify({ ids, username: store.username || undefined }) });
  },
  // ===== 播放器设置云同步(v2 对齐: /api/user/settings) =====
  async settingsPush(data: unknown): Promise<void> {
    await req('/api/user/settings', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  },
  async settingsPull(): Promise<Record<string, unknown> | null> {
    try {
      const d = (await req('/api/user/settings')) as Record<string, unknown> | '';
      return (d && typeof d === 'object' && Object.keys(d).length) ? d : null;
    } catch { return null; }
  },
  // ===== 服务器缓存管理(v2 web 功能对齐) =====
  async cacheStats(): Promise<{ totalSize: number; fileCount: number }> {
    try { return ((await req('/api/music/cache/stats')) as { data?: { totalSize: number; fileCount: number } }).data || { totalSize: 0, fileCount: 0 }; }
    catch { return { totalSize: 0, fileCount: 0 }; }
  },
  async cacheList(): Promise<{ name: string; size: number }[]> {
    try { return ((await req('/api/music/cache/list')) as { data?: { name: string; size: number }[] }).data || []; }
    catch { return []; }
  },
  async cacheClear(): Promise<void> {
    await req('/api/music/cache/clear', { method: 'POST' });
  },
  async cacheDownload(songInfo: SongItem, url: string, quality = '320k'): Promise<void> {
    await req('/api/music/cache/download', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ songInfo, url, quality }),
    });
  },
  async songListTags(): Promise<{ tags: { name: string; list: { id: string; name: string }[] }[] }> {
    try {
      const r = await req('/api/music/songList/tags') as unknown as { tags?: { name: string; list: { id: string; name: string }[] } };
      return { tags: Array.isArray(r?.tags) ? r.tags : [] };
    } catch { return { tags: [] }; }
  },
  async songListList(tagId: string, sortId = '5', page = 1, limit = 20): Promise<{ list?: SongListMeta[]; total?: number; limit?: number; allPage?: number }> {
    try {
      const q = `?tagId=${encodeURIComponent(tagId)}&sort=${sortId}&page=${page}&limit=${limit}`;
      return (await req('/api/music/songList/list' + q)) as { list?: SongListMeta[]; total?: number };
    } catch { return {}; }
  },
  async comment(songInfo: SongItem, type: 'hot' | 'new' = 'hot', page = 1, limit = 20): Promise<{ source?: string; comments?: { id: string; text: string; time?: string; timeStr?: string; userName?: string; avatar?: string; likedCount?: number; location?: string }[]; total?: number; allPage?: number; limit?: number }> {
    try {
      return (await req('/api/music/comment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ songInfo, type, page, limit }),
      })) as { source?: string; comments?: { id: string; text: string; timeStr?: string }[] };
    } catch { return {}; }
  },
  async songListDetail(id: string, page = 1, source = 'wy'): Promise<{ list?: SongItem[]; page?: number; limit?: number; total?: number; source?: string; info?: SongListMeta }> {
    try {
      const q = `?id=${encodeURIComponent(id)}&page=${page}&source=${source}`;
      return (await req('/api/music/songList/detail' + q)) as { list?: SongItem[]; source?: string; info?: SongListMeta };
    } catch { return {}; }
  },
  async leaderboardBoards(source = ''): Promise<{ id: string; name: string; bangid: string }[]> {
    try {
      const d = (await req('/api/music/leaderboard/boards' + (source ? `?source=${source}` : ''))) as { list?: { id: string; name: string; bangid: string }[] };
      return d.list || [];
    } catch { return []; }
  },
  async leaderboardList(bangid: string, source = ''): Promise<SongItem[]> {
    try {
      const d = (await req(`/api/music/leaderboard/list?bangid=${encodeURIComponent(bangid)}` + (source ? `&source=${source}` : ''))) as { list?: SongItem[] };
      return d.list || [];
    } catch { return []; }
  },
  async artistSongs(id: string, source = 'wy'): Promise<SongItem[]> {
    try { return (await req(`/api/music/artistSongs?id=${encodeURIComponent(id)}&source=${source}`)) as SongItem[]; } catch { return []; }
  },
  async albumSongs(id: string, source = 'wy'): Promise<SongItem[]> {
    // lx163:服务器 albumSongs 实测返回 {list} 包装(与 artistSongs 裸数组不同),兼容双形态
    try {
      const d = (await req(`/api/music/albumSongs?id=${encodeURIComponent(id)}&source=${source}`)) as SongItem[] | { list?: SongItem[] };
      return Array.isArray(d) ? d : (d.list || []);
    } catch { return []; }
  },
  // lx163:歌手/专辑搜索(服务器 type=singer/album;仅 wy/tx 支持,失败自动换源兑底)
  async searchSingers(kw: string, source = 'kw', page = 1, limit = 30): Promise<{ id: string; name: string; img?: string; source?: string }[]> {
    const trySrc = async (src: string) => {
      // lx163:服务器 type=singer 返回裸数组(wy/tx 实测),兼容 {list} 包装形态
      const d = (await req(`/api/music/search?name=${encodeURIComponent(kw)}&source=${src}&type=singer&page=${page}&limit=${limit}`)) as { list?: { id?: string | number; name: string; picUrl?: string; avatar?: string; img?: string; source?: string }[] } | { id?: string | number; name: string; picUrl?: string; avatar?: string; img?: string; source?: string }[];
      const arr = Array.isArray(d) ? d : (d.list || []);
      return arr.map(a => ({ id: String(a.id ?? a.name), name: a.name, img: a.picUrl || a.avatar || a.img, source: a.source || src }));
    };
    for (const src of [source, 'wy', 'tx']) {
      try { const r = await trySrc(src); if (r.length) return r; } catch { /* 该源不支持/失败,换下一个 */ }
    }
    return [];
  },
  async searchAlbums(kw: string, source = 'kw', page = 1, limit = 30): Promise<{ id: string; name: string; singer?: string; img?: string; source?: string }[]> {
    const trySrc = async (src: string) => {
      // lx163:同 singer,album 也是裸数组
      const d = (await req(`/api/music/search?name=${encodeURIComponent(kw)}&source=${src}&type=album&page=${page}&limit=${limit}`)) as { list?: { id?: string | number; name: string; singer?: string; artistName?: string; picUrl?: string; img?: string; source?: string }[] } | { id?: string | number; name: string; singer?: string; artistName?: string; picUrl?: string; img?: string; source?: string }[];
      const arr = Array.isArray(d) ? d : (d.list || []);
      return arr.map(a => ({ id: String(a.id ?? a.name), name: a.name, singer: a.singer || a.artistName, img: a.picUrl || a.img, source: a.source || src }));
    };
    for (const src of [source, 'wy', 'tx']) {
      try { const r = await trySrc(src); if (r.length) return r; } catch { /* 同上 */ }
    }
    return [];
  },
  async artistAlbums(id: string, source = 'wy'): Promise<{ id: string; name: string; img?: string; publishTime?: string }[]> {
    try {
      const d = (await req(`/api/music/artistAlbums?id=${encodeURIComponent(id)}&source=${source}`)) as { list?: { id?: string | number; name: string; img?: string; picUrl?: string; publishTime?: string }[] };
      return (d.list || []).map(a => ({ id: String(a.id ?? a.name), name: a.name, img: a.img || a.picUrl, publishTime: a.publishTime }));
    } catch { return []; }
  },
  async login(username: string, password: string): Promise<{ success: boolean; token: string; username: string; avatar?: string | null }> {
    const r = (await req('/api/user/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    })) as { success: boolean; token: string; username: string; avatar?: string | null };
    if (r?.token) saveCreds(username, password); // lx163g:登录成功即存档(供 401 自动重登)
    return r;
  },
  // 创建服务器用户（需服务器 frontend 授权码，对应控制台 x-frontend-auth）
  // [老板令1121] 第三方媒体库配置服务端同步(与 web 同端点;存/删即推,启动拉平)
  async providersPull(): Promise<unknown[] | null> {
    try { return (await req('/api/user/providers', { timeout: 8000 })) as unknown[]; } catch { return null; }
  },
  async providersPush(list: unknown[]): Promise<void> {
    try { await req('/api/user/providers', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(list || []) }); } catch { /* 离线静默,下次变更再推 */ }
  },
  async createUser(name: string, password: string, frontendAuth: string, base?: string): Promise<true> {
    await req('/api/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-frontend-auth': frontendAuth },
      body: JSON.stringify({ name, password }),
      base,
    });
    return true;
  },
  async verifyUser(): Promise<boolean> {
    try {
      await req('/api/user/auth/verify', { headers: { 'x-user-token': store.token } });
      return true;
    } catch { return false; }
  },
  /** 会话校验 + 拉取当前用户资料(含头像相对路径)；对应后端 GET /api/user/auth/verify */
  async verifyMe(): Promise<{ valid: boolean; username: string | null; avatar: string | null }> {
    try {
      const r = (await req('/api/user/auth/verify', { headers: { 'x-user-token': store.token } })) as { valid?: boolean; username?: string | null; avatar?: string | null };
      return { valid: !!r?.valid, username: r?.username || null, avatar: r?.avatar || null };
    } catch { return { valid: false, username: null, avatar: null }; }
  },
  /** 上传头像：data:image/png|jpeg|webp|gif;base64,...（后端限 1MB）；返回头像相对 URL */
  async uploadAvatar(avatarDataUrl: string): Promise<{ success: boolean; avatarUrl?: string; message?: string }> {
    const r = (await req('/api/user/avatar', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ avatar: avatarDataUrl }),
      timeout: 15000,
    })) as { success?: boolean; avatarUrl?: string; message?: string };
    return { success: !!r?.success, avatarUrl: r?.avatarUrl, message: r?.message };
  },
  /** 删除当前用户头像（回退首字母兜底） */
  async deleteAvatar(): Promise<void> {
    await req('/api/user/avatar', { method: 'DELETE' });
  },
};

/**
 * 解析后台管理面板地址（对齐 Docker Web admin-entry.js）：
 * origin 取当前连接服务器；拉取 {origin}/js/config.js 读 window.CONFIG['admin.path']，
 * 非法路径兜底 /admin/，空路径为 /；拉取失败同样兜底 {origin}/admin/。
 * 未连接服务器（origin 为空）返回相对 /admin/。
 */
export async function resolveAdminUrl(base?: string): Promise<string> {
  const origin = normalizeBase(base ?? store.base);
  if (!origin) return '/admin/';
  let path = '/admin/';
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 5000);
    const txt = await fetch(origin + '/js/config.js', { credentials: 'omit', cache: 'no-store', signal: ctrl.signal })
      .then((r) => (r.ok ? r.text() : ''));
    clearTimeout(t);
    const m = txt.match(/window\.CONFIG\s*=\s*(\{[\s\S]*\})\s*;?\s*$/);
    if (m) {
      const cfg = JSON.parse(m[1]) as Record<string, unknown>;
      const p = cfg && cfg['admin.path'];
      if (typeof p === 'string') {
        if (p === '') path = '/';
        else if (p.charAt(0) !== '/' || p.indexOf('//') === 0 || /[\\\r\n?#]/.test(p)) path = '/admin/';
        else path = p.replace(/\/+$/, '') + '/';
      }
    }
  } catch { /* 兜底 /admin/ */ }
  return origin + path;
}
