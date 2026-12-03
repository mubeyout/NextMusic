// 第三方媒体库接入：Subsonic(Navidrome/道理鱼/Subsonic) · Emby · Jellyfin · WebDAV · 听风(RoCeOS 网易云)
// 账号持久化在 MMKV；对外统一输出 SongItem（provider 系 source = provider 类型，songmid = "pid:itemId"；听风 source='tf'）
// 播放/下载统一走 streamUrlFor() + authHeadersFor()（听风除外：直链需异步现取，PlayerProvider 前置分支处理）
import { createMMKV } from 'react-native-mmkv';
import type { SongItem } from './server';
import { tfLogin, tfCall, tfToSongItem, tfUserLib, type TfSess, type TfSongList, type TfPlaylist, type TfListSong, tfThumbOf } from './tingfeng';
import { V2, V2_ENGINES, isV2Type, plexManual, type StreamResult } from './providers-v2';

const kv = createMMKV({ id: 'nextmusic-providers' });

export type ProviderType = 'subsonic' | 'navidrome' | 'daoliyu' | 'emby' | 'jellyfin' | 'webdav' | 'tingfeng'
  | 'plex' | 'audiobookshelf' | 'audiostation' | 'mstream' | 'songloft' | 'feiniu';

// 协议映射：navidrome / 道理鱼 走 Subsonic 协议；v2 五引擎（老板 2026-09-18：对齐 Amcfy 平台）各自成协议
export const PROTOCOL: Record<ProviderType, 'subsonic' | 'emby' | 'jellyfin' | 'webdav' | 'tingfeng'
  | 'plex' | 'audiobookshelf' | 'audiostation' | 'mstream' | 'songloft' | 'feiniu' | 'daoliyu'> = {
  subsonic: 'subsonic', navidrome: 'subsonic',
  emby: 'emby', jellyfin: 'jellyfin', webdav: 'webdav',
  tingfeng: 'tingfeng',
  plex: 'plex', audiobookshelf: 'audiobookshelf', audiostation: 'audiostation', mstream: 'mstream', songloft: 'songloft',
  feiniu: 'feiniu',
  daoliyu: 'daoliyu',
};

export interface ProviderAcct {
  id: string;
  type: ProviderType;
  name: string;        // 显示名（如 "客厅 Navidrome"）
  base: string;        // 服务器地址
  user: string;
  pass: string;
  // 运行时缓存（登录后获得）
  token?: string;      // emby/jellyfin AccessToken
  userId?: string;     // emby/jellyfin User.Id
  root?: string;       // 探测出的 API 根路径（emby 可能带 /emby）
  tfRefresh?: string;  // 听风 refreshToken（token 轮换/刷新用；accessToken 在 token 字段）；Songloft 也存这
  clientId?: string;   // Plex 客户端标识（PIN 授权轮询需要，跨会话保持稳定）
  quality?: number;    // [批5a] 账号级音质档(128/192/256/320 kbps；缺省=无损原始流)——取链时优先于全局设置，qrow 点选持久化
}

export const PROVIDER_META: Record<ProviderType, { label: string; hint: string; placeholder: string }> = {
  subsonic: { label: 'Subsonic', hint: 'Subsonic 服务器（原生）', placeholder: 'http://192.168.1.10:4040' },
  navidrome: { label: 'Navidrome', hint: 'Navidrome 音乐服务器（Subsonic 兼容）', placeholder: 'http://192.168.1.10:4533' },
  daoliyu: { label: '道理鱼音乐', hint: '道理鱼官方服务器（daoliyu-music-server，JWT 登录，默认端口 4000）', placeholder: 'http://192.168.1.10:4000' },
  emby: { label: 'Emby', hint: 'Emby 媒体服务器（音乐库）', placeholder: 'http://192.168.1.10:8096' },
  jellyfin: { label: 'Jellyfin', hint: 'Jellyfin 媒体服务器（音乐库）', placeholder: 'http://192.168.1.10:8096' },
  webdav: { label: 'WebDAV', hint: 'NAS / 飞牛 fnOS / Alist 等 WebDAV 共享目录，直接浏览音频文件', placeholder: 'http://192.168.1.10:5244/dav' },
  tingfeng: { label: '听风音乐', hint: 'RoCeOS / iStoreOS 路由器内置网易云服务（推荐歌单/排行榜/新歌）', placeholder: 'http://192.168.1.1 或 op.example.com:88' },
  plex: { label: 'Plex', hint: 'Plex 媒体服务器（网页授权自动发现服务器；也支持填地址+Token）', placeholder: 'http://192.168.1.10:32400' },
  audiobookshelf: { label: 'Audiobookshelf', hint: '自托管有声书/播客服务器（专辑=书目）', placeholder: 'http://192.168.1.10:13378' },
  audiostation: { label: 'Audio Station', hint: '群晖 DSM 内置音乐服务器（需账号有 Audio Station 权限）', placeholder: 'http://192.168.1.10:5000' },
  mstream: { label: 'mStream', hint: 'mStream v5 音乐服务器（JWT 登录，按目录库组织）', placeholder: 'http://192.168.1.10:3000' },
  songloft: { label: 'Songloft', hint: 'Songloft 自托管音乐服务器（Go，JWT 双 token）', placeholder: 'http://192.168.1.10:58091' },
  feiniu: { label: '飞牛音乐', hint: '飞牛 fnOS 内置音乐服务（应用内账号登录；支持安全码）', placeholder: 'http://192.168.1.10:5666' },
};

// 判断歌曲是否来自第三方媒体库（source ∈ 协议表 keys；subsonic 系歌实际 source 为 'subsonic'；听风歌 source='tf' 不在此列——它走独立取链分支）
export function isProviderSongSource(src?: string): boolean {
  return !!src && !!PROTOCOL[src as ProviderType];
}

/** v2 引擎分发：新五协议的方法调用统一走这里 */
function v2<T>(a: ProviderAcct, fn: (e: typeof V2[keyof typeof V2]) => Promise<T>): Promise<T> {
  const e = V2[V2_ENGINES[a.type] as keyof typeof V2];
  if (!e) throw new Error('不支持的协议 ' + a.type);
  return fn(e);
}

// ---------- accounts CRUD ----------
function readAll(): ProviderAcct[] {
  try { return JSON.parse(kv.getString('accounts') || '[]'); } catch { return []; }
}
function writeAll(list: ProviderAcct[]) { kv.set('accounts', JSON.stringify(list)); }

export const providers = {
  all: readAll,
  get(id: string) { return readAll().find(p => p.id === id); },
  save(acct: ProviderAcct) {
    const list = readAll();
    const i = list.findIndex(p => p.id === acct.id);
    if (i >= 0) list[i] = acct; else list.push(acct);
    writeAll(list);
    return acct;
  },
  remove(id: string) { writeAll(readAll().filter(p => p.id !== id)); },
  /** Plex 客户端标识：PIN 授权轮询需要，设备级稳定（首次生成后落盘） */
  plexClientId(): string {
    let id = kv.getString('plex-client-id');
    if (!id) {
      id = 'nm-' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
      kv.set('plex-client-id', id);
    }
    return id;
  },
};

// ---------- helpers ----------
function norm(base: string): string { return base.trim().replace(/\/+$/, ''); }
/** 安全解码：含原生 % 的文件名（如 "100%.mp3"）decodeURIComponent 会 throw，需兜底 */
function safeDec(s: string): string { try { return decodeURIComponent(s); } catch { return s; } }

// 稳定身份 id：同一「服务器+账号」重复添加得到相同 id——删除后重连，已导入歌曲（songmid=pid:itemId）全部自动复活
// djb2 哈希足够：个人使用场景碰撞概率可忽略；同服务器同账号重复添加会被 upsert 去重（合理语义）
export function providerIdentityId(type: ProviderType, base: string, user: string): string {
  const key = `${norm(base).toLowerCase()}|${user.toLowerCase()}`;
  let h = 5381;
  for (let i = 0; i < key.length; i++) h = ((h * 33) ^ key.charCodeAt(i)) >>> 0;
  return `pv-${type}-${h.toString(16)}`;
}

export function basicAuth(a: { user: string; pass: string }): Record<string, string> {
  return { Authorization: 'Basic ' + btoaUtf8(`${a.user}:${a.pass}`) };
}

// RN 无 btoa；手写 UTF-8 base64
function btoaUtf8(s: string): string {
  const bytes: number[] = [];
  for (const ch of s) {
    let cp = ch.codePointAt(0)!;
    if (cp < 0x80) bytes.push(cp);
    else if (cp < 0x800) bytes.push(0xC0 | (cp >> 6), 0x80 | (cp & 63));
    else if (cp < 0x10000) bytes.push(0xE0 | (cp >> 12), 0x80 | ((cp >> 6) & 63), 0x80 | (cp & 63));
    else { bytes.push(0xF0 | (cp >> 18), 0x80 | ((cp >> 12) & 63), 0x80 | ((cp >> 6) & 63), 0x80 | (cp & 63)); cp = 0; }
  }
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const b0 = bytes[i], b1 = bytes[i + 1], b2 = bytes[i + 2];
    out += chars[b0 >> 2] + chars[((b0 & 3) << 4) | ((b1 ?? 0) >> 4)];
    out += b1 == null ? '=' : chars[((b1 & 15) << 2) | ((b2 ?? 0) >> 6)];
    out += b2 == null ? '=' : chars[b2 & 63];
  }
  return out;
}

function md5(input: string): string {
  // Subsonic token = md5(password + salt)；用引擎内已有的 md5？简化：引 react-native-quick-md5 不现实。
  // 这里用纯 JS 实现（小数据量，性能足够）
  return jsMd5(input);
}

function jsMd5(str: string): string {
  function rl(n: number, c: number) { return (n << c) | (n >>> (32 - c)); }
  function cmn(q: number, a: number, b: number, x: number, s: number, t: number) {
    a = (((a + q) | 0) + ((x + t) | 0)) | 0;
    return ((rl(a, s) + b) | 0);
  }
  function ff(a: number, b: number, c: number, d: number, x: number, s: number, t: number) { return cmn((b & c) | (~b & d), a, b, x, s, t); }
  function gg(a: number, b: number, c: number, d: number, x: number, s: number, t: number) { return cmn((b & d) | (c & ~d), a, b, x, s, t); }
  function hh(a: number, b: number, c: number, d: number, x: number, s: number, t: number) { return cmn(b ^ c ^ d, a, b, x, s, t); }
  function ii(a: number, b: number, c: number, d: number, x: number, s: number, t: number) { return cmn(c ^ (b | ~d), a, b, x, s, t); }
  // to UTF-8 bytes
  const msg: number[] = [];
  for (const ch of str) {
    const cp = ch.codePointAt(0)!;
    if (cp < 0x80) msg.push(cp);
    else if (cp < 0x800) msg.push(0xC0 | (cp >> 6), 0x80 | (cp & 63));
    else if (cp < 0x10000) msg.push(0xE0 | (cp >> 12), 0x80 | ((cp >> 6) & 63), 0x80 | (cp & 63));
    else msg.push(0xF0 | (cp >> 18), 0x80 | ((cp >> 12) & 63), 0x80 | ((cp >> 6) & 63), 0x80 | (cp & 63));
  }
  const nblk = ((msg.length + 8) >> 6) + 1;
  const blks: number[] = new Array(nblk * 16).fill(0);
  for (let i = 0; i < msg.length; i++) blks[i >> 2] |= msg[i] << ((i % 4) * 8);
  blks[msg.length >> 2] |= 0x80 << ((msg.length % 4) * 8);
  blks[nblk * 16 - 2] = msg.length * 8;
  let a = 1732584193, b = -271733879, c = -1732584194, d = 271733878;
  for (let i = 0; i < blks.length; i += 16) {
    const [oa, ob, oc, od] = [a, b, c, d];
    a = ff(a, b, c, d, blks[i + 0], 7, -680876936);
    d = ff(d, a, b, c, blks[i + 1], 12, -389564586);
    c = ff(c, d, a, b, blks[i + 2], 17, 606105819);
    b = ff(b, c, d, a, blks[i + 3], 22, -1044525330);
    a = ff(a, b, c, d, blks[i + 4], 7, -176418897);
    d = ff(d, a, b, c, blks[i + 5], 12, 1200080426);
    c = ff(c, d, a, b, blks[i + 6], 17, -1473231341);
    b = ff(b, c, d, a, blks[i + 7], 22, -45705983);
    a = ff(a, b, c, d, blks[i + 8], 7, 1770035416);
    d = ff(d, a, b, c, blks[i + 9], 12, -1958414417);
    c = ff(c, d, a, b, blks[i + 10], 17, -42063);
    b = ff(b, c, d, a, blks[i + 11], 22, -1990404162);
    a = ff(a, b, c, d, blks[i + 12], 7, 1804603682);
    d = ff(d, a, b, c, blks[i + 13], 12, -40341101);
    c = ff(c, d, a, b, blks[i + 14], 17, -1502002290);
    b = ff(b, c, d, a, blks[i + 15], 22, 1236535329);
    a = gg(a, b, c, d, blks[i + 1], 5, -165796510);
    d = gg(d, a, b, c, blks[i + 6], 9, -1069501632);
    c = gg(c, d, a, b, blks[i + 11], 14, 643717713);
    b = gg(b, c, d, a, blks[i + 0], 20, -373897302);
    a = gg(a, b, c, d, blks[i + 5], 5, -701558691);
    d = gg(d, a, b, c, blks[i + 10], 9, 38016083);
    c = gg(c, d, a, b, blks[i + 15], 14, -660478335);
    b = gg(b, c, d, a, blks[i + 4], 20, -405537848);
    a = gg(a, b, c, d, blks[i + 9], 5, 568446438);
    d = gg(d, a, b, c, blks[i + 14], 9, -1019803690);
    c = gg(c, d, a, b, blks[i + 3], 14, -187363961);
    b = gg(b, c, d, a, blks[i + 8], 20, 1163531501);
    a = gg(a, b, c, d, blks[i + 13], 5, -1444681467);
    d = gg(d, a, b, c, blks[i + 2], 9, -51403784);
    c = gg(c, d, a, b, blks[i + 7], 14, 1735328473);
    b = gg(b, c, d, a, blks[i + 12], 20, -1926607734);
    a = hh(a, b, c, d, blks[i + 5], 4, -378558);
    d = hh(d, a, b, c, blks[i + 8], 11, -2022574463);
    c = hh(c, d, a, b, blks[i + 11], 16, 1839030562);
    b = hh(b, c, d, a, blks[i + 14], 23, -35309556);
    a = hh(a, b, c, d, blks[i + 1], 4, -1530992060);
    d = hh(d, a, b, c, blks[i + 4], 11, 1272893353);
    c = hh(c, d, a, b, blks[i + 7], 16, -155497632);
    b = hh(b, c, d, a, blks[i + 10], 23, -1094730640);
    a = hh(a, b, c, d, blks[i + 13], 4, 681279174);
    d = hh(d, a, b, c, blks[i + 0], 11, -358537222);
    c = hh(c, d, a, b, blks[i + 3], 16, -722521979);
    b = hh(b, c, d, a, blks[i + 6], 23, 76029189);
    a = hh(a, b, c, d, blks[i + 9], 4, -640364487);
    d = hh(d, a, b, c, blks[i + 12], 11, -421815835);
    c = hh(c, d, a, b, blks[i + 15], 16, 530742520);
    b = hh(b, c, d, a, blks[i + 2], 23, -995338651);
    a = ii(a, b, c, d, blks[i + 0], 6, -198630844);
    d = ii(d, a, b, c, blks[i + 7], 10, 1126891415);
    c = ii(c, d, a, b, blks[i + 14], 15, -1416354905);
    b = ii(b, c, d, a, blks[i + 5], 21, -57434055);
    a = ii(a, b, c, d, blks[i + 12], 6, 1700485571);
    d = ii(d, a, b, c, blks[i + 3], 10, -1894986606);
    c = ii(c, d, a, b, blks[i + 10], 15, -1051523);
    b = ii(b, c, d, a, blks[i + 1], 21, -2054922799);
    a = ii(a, b, c, d, blks[i + 8], 6, 1873313359);
    d = ii(d, a, b, c, blks[i + 15], 10, -30611744);
    c = ii(c, d, a, b, blks[i + 6], 15, -1560198380);
    b = ii(b, c, d, a, blks[i + 13], 21, 1309151649);
    a = ii(a, b, c, d, blks[i + 4], 6, -145523070);
    d = ii(d, a, b, c, blks[i + 11], 10, -1120210379);
    c = ii(c, d, a, b, blks[i + 2], 15, 718787259);
    b = ii(b, c, d, a, blks[i + 9], 21, -343485551);
    a = (a + oa) | 0; b = (b + ob) | 0; c = (c + oc) | 0; d = (d + od) | 0;
  }
  const hex = (x: number) => {
    let s = '';
    for (let i = 0; i < 4; i++) s += ((x >> (i * 8 + 4)) & 15).toString(16) + ((x >> (i * 8)) & 15).toString(16);
    return s;
  };
  return hex(a) + hex(b) + hex(c) + hex(d);
}

function pad2(n: number) { return n < 10 ? '0' + n : '' + n; }
function fmtSec(sec?: number): string {
  if (!sec || !isFinite(sec)) return '';
  return `${Math.floor(sec / 60)}:${pad2(Math.floor(sec % 60))}`;
}

// ---------- Subsonic (Navidrome / 道理鱼 / Subsonic) ----------
function subParams(a: ProviderAcct): Record<string, string> {
  const salt = Math.random().toString(36).slice(2, 10);
  return { u: a.user, t: md5(a.pass + salt), s: salt, v: '1.16.1', c: 'NextMusic', f: 'json' };
}
function subUrl(a: ProviderAcct, method: string, extra: Record<string, string> = {}): string {
  const q = new URLSearchParams({ ...subParams(a), ...extra } as Record<string, string>);
  return `${norm(a.base)}/rest/${method}?${q.toString()}`;
}
async function subCall<T = unknown>(a: ProviderAcct, method: string, extra: Record<string, string> = {}, timeout = 10000): Promise<T> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeout);
  try {
    const r = await fetch(subUrl(a, method, extra), { signal: ctrl.signal });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const d = await r.json();
    const sub = (d as { 'subsonic-response'?: { status?: string; error?: { code?: number; message?: string } } })['subsonic-response'];
    if (!sub || sub.status !== 'ok') throw new Error(sub?.error?.message || '认证失败或服务器不支持 Subsonic API');
    return sub as T;
  } finally { clearTimeout(t); }
}

// ---------- Emby / Jellyfin ----------
// [老板 1011 11:35] Emby 专辑封面兜底:服务端 MusicAlbum 多无 Primary(无 folder.jpg/未刮削)但歌曲有嵌入图——
// 一次补查全库 Audio 的 ImageTags 建 AlbumId→首曲封面 映射(5min TTL 缓存),三处专辑封面共用
let embyArtCache: { key: string; at: number; map: Map<string, string> } | null = null;
async function embySongArtByAlbum(a: ProviderAcct): Promise<Map<string, string>> {
  const key = a.id;
  if (embyArtCache && embyArtCache.key === key && Date.now() - embyArtCache.at < 5 * 60_000) return embyArtCache.map;
  const map = new Map<string, string>();
  try {
    const d = (await embyFetch(a, `/Users/${a.userId}/Items?IncludeItemTypes=Audio&Recursive=true&Limit=2000&Fields=ImageTags`)) as { Items?: Record<string, unknown>[] };
    for (const it of d.Items || []) {
      const alb = String(it.AlbumId || '');
      if (!alb || map.has(alb)) continue;
      if ((it.ImageTags as Record<string, string> | undefined)?.Primary) {
        map.set(alb, `${embyRoot(a)}/Items/${it.Id}/Images/Primary?maxWidth=300${a.token ? `&api_key=${a.token}` : ''}`);
      }
    }
  } catch { /* 兜底失败=维持无封面 */ }
  embyArtCache = { key, at: Date.now(), map };
  return map;
}
/** 专辑列表缺封面时用专辑内首曲嵌入图兜底(emby/jf;三处共用:albums/artistAlbums/最近入库) */
export async function embyAlbumArtFill(a: ProviderAcct, list: { id: string; cover?: string }[]): Promise<void> {
  if (PROTOCOL[a.type] !== 'emby' && PROTOCOL[a.type] !== 'jellyfin') return;
  if (!list.some(al => !al.cover)) return;
  const map = await embySongArtByAlbum(a);
  for (const al of list) { const c = map.get(al.id); if (c) al.cover = c; }
}
function embyRoot(a: ProviderAcct): string {
  if (a.root) return a.root;
  return a.type === 'emby' ? `${norm(a.base)}/emby` : norm(a.base);
}
function embyHeaders(a: ProviderAcct): Record<string, string> {
  return a.token ? { 'X-Emby-Token': a.token } : {};
}
async function embyFetch(a: ProviderAcct, path: string, init?: RequestInit & { root?: string; timeout?: number }): Promise<unknown> {
  const root = init?.root || embyRoot(a);
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), init?.timeout ?? 12000);
  try {
    const r = await fetch(root + path, {
      ...init,
      headers: { ...(init?.headers as Record<string, string> | undefined), ...embyHeaders(a) },
      signal: ctrl.signal,
    });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const text = await r.text();
    try { return JSON.parse(text); } catch { return text; }
  } finally { clearTimeout(t); }
}

// ---------- 对外 API ----------
export interface PvArtist { id: string; name: string; albumCount?: number; cover?: string }
export interface PvAlbum { id: string; name: string; artist?: string; songCount?: number; cover?: string; year?: number }
export interface PvPlaylist { id: string; name: string; songCount?: number; cover?: string }

// Subsonic song → SongItem（getAlbum/getPlaylist/getRandomSongs 共用）
function mapSubSong(a: ProviderAcct, pid: string, s: Record<string, unknown>, albumId?: string): SongItem {
  return {
    name: String(s.title || s.album || '未知曲目'),
    singer: String(s.artist || ''),
    source: 'subsonic',
    songmid: `${pid}:${s.id}`,
    albumId: String(s.albumId || albumId || ''),
    albumName: s.album ? String(s.album) : undefined,
    interval: fmtSec(Number(s.duration)),
    img: s.coverArt ? subUrl(a, 'getCoverArt', { id: String(s.coverArt), size: '300' }) : undefined,
    pvFav: s.starred ? true : undefined, // [批5a] subsonic starred 字段→收藏态(歌曲菜单据此显「取消源收藏」)
  } as SongItem & { pvFav?: boolean };
}
// Emby/Jellyfin item → SongItem（专辑/歌单/随机 共用）
function mapEmbySong(a: ProviderAcct, pid: string, it: Record<string, unknown>, albumId?: string): SongItem {
  return {
    name: String(it.Name || '未知曲目'),
    singer: it.Artists ? String((it.Artists as string[]).join(', ')) : (it.AlbumArtist ? String(it.AlbumArtist) : ''),
    source: a.type,
    songmid: `${pid}:${it.Id}`,
    albumId: albumId || '',
    albumName: it.Album ? String(it.Album) : undefined,
    interval: fmtSec(Number(it.RunTimeTicks) / 10000000),
    container: it.Container ? String(it.Container).toLowerCase() : undefined,
    img: (it.ImageTags as Record<string, string> | undefined)?.Primary
      ? `${embyRoot(a)}/Items/${it.Id}/Images/Primary?maxWidth=300${a.token ? `&api_key=${a.token}` : ''}`
      : undefined,
    pvFav: !!(it.UserData as Record<string, unknown> | undefined)?.IsFavorite, // [批5a] emby/jf 收藏态(UserData.IsFavorite)→歌曲菜单据此显「取消源收藏」
  } as SongItem & { pvFav?: boolean };
}

/** 转码流（Emby/JF）：PlaySessionId 必须唯一 —— Emby 按 session 命名转码临时目录，缺省时重试 job 会复用同一目录互删文件（实测 ffmpeg exit 1）
 *  [批5a] bitrate 缺省 320；账号级音质档(acct.quality)由调用方传入按档出码率 */
function transcodeUrlFor(a: ProviderAcct, itemId: string, bitrate?: number): { url: string; headers?: Record<string, string> } {
  const psid = 'nm' + Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36);
  // [1010 web 修复] api_key 入 query——web 端音频走 DownloadProxy 纯 URL 转发,headers(X-Emby-Token)会被丢 → Emby 401;封面 URL 同款先例
  return { url: `${embyRoot(a)}/Audio/${itemId}/stream.mp3?audioBitRate=${bitrate ?? 320}&PlaySessionId=${psid}${a.token ? `&api_key=${encodeURIComponent(a.token)}` : ''}`, headers: embyHeaders(a) };
}

/** ExoPlayer 可直解的音频容器；其余（ape/wma/alac/aiff…）直流必败，只能转码 */
const DIRECT_PLAY_OK = new Set(['mp3', 'm4a', 'aac', 'flac', 'ogg', 'oga', 'opus', 'wav', 'webma', 'webm']);

/** 听风引擎包装：会话从账号构建，token 轮换/刷新后回写账号（finally 保证异常也持久化） */
async function tfRun<T>(a: ProviderAcct, fn: (s: TfSess) => Promise<T>): Promise<T> {
  const sess: TfSess = { base: a.base, token: a.token, refresh: a.tfRefresh, user: a.user, pass: a.pass };
  try {
    return await fn(sess);
  } finally {
    if (sess.token && (sess.token !== a.token || sess.refresh !== a.tfRefresh)) {
      providers.save({ ...a, token: sess.token, tfRefresh: sess.refresh });
    }
  }
}

export const providerApi = {
  /** 连接测试 + 登录（成功返回更新后的账号，含 token/userId） */
  async connect(a: ProviderAcct): Promise<ProviderAcct> {
    const base = norm(a.base);
    if (a.type === 'tingfeng') {
      const r = await tfLogin(base, a.user, a.pass);
      return { ...a, base: r.base, token: r.token, tfRefresh: r.refresh, name: a.name.trim() || r.nickname || '听风音乐' };
    }
    if (isV2Type(a.type)) {
      if (a.type === 'plex') {
        // 手动模式：填了服务器地址+Token 直接验证；否则报错提示走网页授权（PIN 流程在 ProviderEditScreen 驱动，浏览器交互无法在 connect 里完成）
        if (!a.token || !base) throw new Error('请点击「打开 Plex 网页授权」自动连接，或手填服务器地址 + X-Plex-Token');
        const fin = await plexManual(base, a.token);
        return { ...a, base: fin.base, token: fin.token, root: fin.root, name: a.name.trim() || fin.name };
      }
      const e = V2[V2_ENGINES[a.type] as keyof typeof V2];
      return (e as { connect(a: ProviderAcct): Promise<ProviderAcct> }).connect(a);
    }
    if (PROTOCOL[a.type] === 'subsonic') {
      await subCall(a, 'ping'); // throws on failure
      return { ...a, base };
    }
    if (a.type === 'webdav') {
      await providerApi.webdavList({ ...a, base }, '/');
      return { ...a, base };
    }
    // emby / jellyfin：探测 API 根，再登录
    const roots = a.type === 'emby'
      ? [`${base}/emby`, base] // emby 常见带 /emby 前缀
      : [base, `${base}/jellyfin`];
    const authHeader = {
      'X-Emby-Authorization': 'MediaBrowser Client="NextMusic", Device="Android", DeviceId="nextmusic-mobile", Version="3.2.0"',
      'Content-Type': 'application/json',
    };
    let lastErr: Error | null = null;
    for (const root of roots) {
      try {
        const d = (await embyFetch({ ...a }, '/Users/AuthenticateByName', {
          root, method: 'POST', headers: authHeader, timeout: 10000,
          body: JSON.stringify({ Username: a.user, Pw: a.pass }),
        })) as { AccessToken?: string; User?: { Id?: string } };
        if (!d.AccessToken || !d.User?.Id) throw new Error('登录失败：账号或密码错误');
        return { ...a, base, root, token: d.AccessToken, userId: d.User.Id };
      } catch (e) { lastErr = e as Error; }
    }
    throw lastErr || new Error('连接失败');
  },

  /** 专辑列表（P0 浏览页「专辑」段；听风无专辑概念→空） */
  async albums(a: ProviderAcct): Promise<PvAlbum[]> {
    if (a.type === 'tingfeng') return [];
    if (isV2Type(a.type)) return v2(a, e => e.albums(a));
    if (PROTOCOL[a.type] === 'subsonic') {
      const d = await subCall<{ albumList2?: { album?: Record<string, unknown>[] } }>(a, 'getAlbumList2', { type: 'alphabeticalByName', size: '200' });
      return (d.albumList2?.album || []).map(al => ({
        id: String(al.id), name: String(al.name || ''),
        artist: al.artist ? String(al.artist) : undefined,
        songCount: al.songCount ? Number(al.songCount) : undefined,
        year: al.year ? Number(al.year) : undefined,
        cover: al.coverArt ? subUrl(a, 'getCoverArt', { id: String(al.coverArt), size: '300' }) : undefined,
      }));
    }
    if (PROTOCOL[a.type] === 'emby' || PROTOCOL[a.type] === 'jellyfin') {
      const d = (await embyFetch(a, `/Users/${a.userId}/Items?IncludeItemTypes=MusicAlbum&Recursive=true&SortBy=SortName&Limit=300&Fields=PrimaryImageAspectRatio,ImageTags`)) as { Items?: Record<string, unknown>[] };
      // [老板 1011 15:57] 视频伪专辑过滤:音乐库混扫目录时文件夹分组名=视频文件名([ANi]...mp4)冒充专辑
      const list = (d.Items || []).filter(it => !/\.(mp4|mkv|avi|ts|mov|flv|webm|m2ts|wmv)$/i.test(String(it.Name || ''))).map(it => ({
        id: String(it.Id), name: String(it.Name || ''),
        artist: it.AlbumArtist ? String(it.AlbumArtist) : (it.Artists ? String((it.Artists as string[])[0] || '') : undefined),
        songCount: it.ChildCount ? Number(it.ChildCount) : undefined,
        year: it.ProductionYear ? Number(it.ProductionYear) : undefined,
        cover: ((it.ImageTags as Record<string, string> | undefined)?.Primary) ? `${embyRoot(a)}/Items/${it.Id}/Images/Primary?maxWidth=300${a.token ? `&api_key=${a.token}` : ''}` : undefined, // 仅 Primary 存在才构造(无封面请求 404→灰块)
      }));
      await embyAlbumArtFill(a, list); // [老板 1011 11:35] 专辑缺封面→专辑内首曲嵌入图兜底
      return list;
    }
    return [];
  },

  /** 艺术家列表（浏览页「艺术家」段；听风无→空） */
  async artists(a: ProviderAcct): Promise<PvArtist[]> {
    if (a.type === 'tingfeng') return [];
    if (isV2Type(a.type)) return v2(a, e => e.artists(a));
    if (PROTOCOL[a.type] === 'subsonic') {
      const d = await subCall<{ artists?: { index?: { artist?: Record<string, unknown>[] }[] } }>(a, 'getArtists');
      const flat = (d.artists?.index || []).flatMap(ix => ix.artist || []);
      return flat.map(ar => ({
        id: String(ar.id), name: String(ar.name || ''),
        albumCount: ar.albumCount ? Number(ar.albumCount) : undefined,
        cover: ar.coverArt ? subUrl(a, 'getCoverArt', { id: String(ar.coverArt), size: '300' }) : undefined,
      }));
    }
    if (PROTOCOL[a.type] === 'emby' || PROTOCOL[a.type] === 'jellyfin') {
      const d = (await embyFetch(a, `/Users/${a.userId}/Items?IncludeItemTypes=MusicArtist&Recursive=true&SortBy=SortName&Limit=300`)) as { Items?: Record<string, unknown>[] };
      return (d.Items || []).map(it => ({
        id: String(it.Id), name: String(it.Name || ''),
        cover: (it.ImageTags as Record<string, string> | undefined)?.Primary
          ? `${embyRoot(a)}/Items/${it.Id}/Images/Primary?maxWidth=300${a.token ? `&api_key=${a.token}` : ''}`
          : undefined,
      }));
    }
    return [];
  },

  /** 某艺术家的专辑（艺术家详情页；听风无→空） */
  async artistAlbums(a: ProviderAcct, artistId: string): Promise<PvAlbum[]> {
    if (a.type === 'tingfeng') return [];
    if (isV2Type(a.type)) return v2(a, e => e.artistAlbums(a, artistId));
    if (PROTOCOL[a.type] === 'subsonic') {
      const d = await subCall<{ artist?: { album?: Record<string, unknown>[] } }>(a, 'getArtist', { id: artistId });
      return (d.artist?.album || []).map(al => ({
        id: String(al.id), name: String(al.name || ''),
        songCount: al.songCount ? Number(al.songCount) : undefined,
        year: al.year ? Number(al.year) : undefined,
        cover: al.coverArt ? subUrl(a, 'getCoverArt', { id: String(al.coverArt), size: '300' }) : undefined,
      }));
    }
    if (PROTOCOL[a.type] === 'emby' || PROTOCOL[a.type] === 'jellyfin') {
      const d = (await embyFetch(a, `/Users/${a.userId}/Items?IncludeItemTypes=MusicAlbum&Recursive=true&AlbumArtistIds=${artistId}&SortBy=ProductionYear&SortOrder=Descending&Limit=100`)) as { Items?: Record<string, unknown>[] };
      const list = (d.Items || []).map(it => ({
        id: String(it.Id), name: String(it.Name || ''),
        songCount: it.ChildCount ? Number(it.ChildCount) : undefined,
        year: it.ProductionYear ? Number(it.ProductionYear) : undefined,
        cover: ((it.ImageTags as Record<string, string> | undefined)?.Primary) ? `${embyRoot(a)}/Items/${it.Id}/Images/Primary?maxWidth=300${a.token ? `&api_key=${a.token}` : ''}` : undefined, // 仅 Primary 存在才构造(无封面请求 404→灰块)
      }));
      await embyAlbumArtFill(a, list); // [老板 1011 11:35] 同款兜底
      return list;
    }
    return [];
  },

  /** 随机歌曲（浏览页「歌曲」段，换一批即重调；听风=新歌速递，客户端乱序充当"换一批"） */
  async randomSongs(a: ProviderAcct, size = 100): Promise<SongItem[]> {
    const pid = a.id;
    if (a.type === 'tingfeng') {
      return tfRun(a, async s => {
        const d = await tfCall<TfSongList>(s, '/api/v1/netease/newsong?area=0', { timeout: 20000 });
        const arr = d.songs.map(x => tfToSongItem(x, pid));
        for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1));[arr[i], arr[j]] = [arr[j], arr[i]]; }
        return arr;
      });
    }
    if (isV2Type(a.type)) return v2(a, e => e.randomSongs(a, size));
    if (PROTOCOL[a.type] === 'subsonic') {
      const d = await subCall<{ randomSongs?: { song?: Record<string, unknown>[] } }>(a, 'getRandomSongs', { size: String(size) });
      return (d.randomSongs?.song || []).map(s => mapSubSong(a, pid, s));
    }
    if (PROTOCOL[a.type] === 'emby' || PROTOCOL[a.type] === 'jellyfin') {
      const d = (await embyFetch(a, `/Users/${a.userId}/Items?IncludeItemTypes=Audio&Recursive=true&SortBy=Random&Limit=${size}&Fields=Container`)) as { Items?: Record<string, unknown>[] };
      return (d.Items || []).map(it => mapEmbySong(a, pid, it));
    }
    return [];
  },

  /** 新歌速递（听风=newsong 原始顺序，供详情页「新歌速递」段；其他源回退随机歌曲） */
  async newSongs(a: ProviderAcct, limit = 8): Promise<SongItem[]> {
    if (a.type === 'tingfeng') {
      return tfRun(a, async s => {
        const d = await tfCall<TfSongList>(s, '/api/v1/netease/newsong?area=0', { timeout: 20000 });
        return d.songs.slice(0, limit).map(x => tfToSongItem(x, a.id));
      });
    }
    return (await providerApi.randomSongs(a, limit)).slice(0, limit);
  },

  /** 媒体库概况（听风：与 Web lib.songsIdx 同口径——新歌速递 + 下载/喜欢/最近播放/自建歌单去重，供媒体库页连接卡统计；其他源返回 null 由调用方兜底） */
  async libraryStats(a: ProviderAcct): Promise<{ albums: number; songs: number } | null> {
    if (a.type !== 'tingfeng') return null;
    return tfRun(a, async s => {
      const lib = await tfUserLib(s);
      let news: TfListSong[] = [];
      try {
        const d = await tfCall<TfSongList>(s, '/api/v1/netease/newsong?area=0', { timeout: 20000 });
        news = d.songs || [];
      } catch { /* 新歌接口失败不影响已有库统计 */ }
      const all = [
        ...news, ...lib.downloaded, ...lib.liked, ...lib.recent,
        ...lib.playlists.flatMap(p => p.songs || []),
      ];
      const albums = new Set<string>();
      for (const x of all) albums.add(String(x.album || ''));
      return { albums: albums.size, songs: all.length };
    });
  },

  /** 源内搜索（[老板 1010·听风重规划] 真端点 netease/search=50 条；其余源引擎未接线→明示报错，前端不渲染搜索位不造假） */
  async search(a: ProviderAcct, keyword: string): Promise<SongItem[]> {
    const kw = keyword.trim();
    if (!kw) return [];
    if (a.type === 'tingfeng') {
      return tfRun(a, async s => {
        const d = await tfCall<TfSongList>(s, `/api/v1/netease/search?keyword=${encodeURIComponent(kw)}&limit=50&offset=0`, { timeout: 25000 });
        return d.songs.map(x => tfToSongItem(x, a.id));
      });
    }
    // [老板 1011 11:49] emby/jf 源内搜索:真端点 SearchTerm(IncludeItemTypes=Audio)
    if (PROTOCOL[a.type] === 'emby' || PROTOCOL[a.type] === 'jellyfin') {
      const d = (await embyFetch(a, `/Users/${a.userId}/Items?SearchTerm=${encodeURIComponent(kw)}&IncludeItemTypes=Audio&Recursive=true&Limit=50&Fields=Container`)) as { Items?: Record<string, unknown>[] };
      return (d.Items || []).map(it => mapEmbySong(a, a.id, it));
    }
    throw new Error('该源暂未接入源内搜索');
  },

  /** 服务器端歌单列表（浏览页「歌单」段；听风=我喜欢的+最近播放+NAS曲库+我的歌单+推荐歌单+排行榜，id 前缀 liked:/recent:/dl:/mine:/pl:/top: 区分） */
  async playlists(a: ProviderAcct): Promise<PvPlaylist[]> {
    if (a.type === 'tingfeng') {
      return tfRun(a, async s => {
        // 用户库（听风侧 tingfeng_data，与听风 web 端同库双向）
        let lib: Awaited<ReturnType<typeof tfUserLib>> | null = null;
        try { lib = await tfUserLib(s); } catch { /* 用户库拉不到不影响公共榜单 */ }
        // [老板 1011 16:05 统一封面规则] 列表封面解析链:首子项自带 thumbnail → songDetail 补全(tfThumbOf 内存缓存,旧数据缺图时补) → 灰底兜底不造假
        const cOf = (arr: { id?: number | string; thumbnail?: string }[]): Promise<string | undefined> | string | undefined => {
          const f = arr[0];
          return f ? (f.thumbnail || tfThumbOf(s, f.id)) : undefined;
        };
        const [cLiked, cRecent, cDl] = lib ? await Promise.all([cOf(lib.liked), cOf(lib.recent), cOf(lib.downloaded)]) : [undefined, undefined, undefined];
        const user: PvPlaylist[] = lib ? [
          { id: 'liked:', name: '我喜欢的音乐', songCount: lib.liked.length, cover: await cLiked },
          { id: 'recent:', name: '最近播放', songCount: lib.recent.length, cover: await cRecent },
          { id: 'dl:', name: 'NAS 曲库', songCount: lib.downloaded.length, cover: await cDl }, // [老板 1011 11:27] NAS 曲库入口(听风自动落库曲)
          ...lib.playlists.map(p => ({ id: `mine:${p.id}`, name: p.name, songCount: p.songs.length, cover: p.coverUrl || p.songs[0]?.thumbnail })),
        ] : [];
        const tops = await tfCall<TfPlaylist[]>(s, '/api/v1/netease/toplist', { timeout: 20000 });
        let recs: TfPlaylist[] = [];
        try { recs = await tfCall<TfPlaylist[]>(s, '/api/v1/netease/recommend/playlists?limit=30', { timeout: 20000 }); } catch { /* 推荐拉不到至少榜单可用 */ }
        return [
          ...user,
          ...recs.map(p => ({ id: `pl:${p.id}`, name: p.name, songCount: p.trackCount, cover: p.coverUrl })),
          ...tops.map(t => ({ id: `top:${t.id}`, name: t.name, cover: t.coverUrl })),
        ];
      });
    }
    if (isV2Type(a.type)) return v2(a, e => e.playlists(a));
    if (PROTOCOL[a.type] === 'subsonic') {
      const d = await subCall<{ playlists?: { playlist?: Record<string, unknown>[] } }>(a, 'getPlaylists');
      return (d.playlists?.playlist || []).map(pl => ({
        id: String(pl.id), name: String(pl.name || ''),
        songCount: pl.songCount ? Number(pl.songCount) : undefined,
        cover: pl.coverArt ? subUrl(a, 'getCoverArt', { id: String(pl.coverArt), size: '300' }) : undefined,
      }));
    }
    if (PROTOCOL[a.type] === 'emby' || PROTOCOL[a.type] === 'jellyfin') {
      const d = (await embyFetch(a, `/Users/${a.userId}/Items?IncludeItemTypes=Playlist&Recursive=true&SortBy=SortName&Limit=200&Fields=MediaType`)) as { Items?: Record<string, unknown>[] };
      // 音乐歌单才展示（Emby 视频歌单 MediaType=Video；无 MediaType 字段的老服务器不过滤）
      return (d.Items || [])
        .filter(it => it.MediaType == null || String(it.MediaType) === 'Audio')
        .map(it => ({
          id: String(it.Id), name: String(it.Name || ''),
          songCount: it.ChildCount ? Number(it.ChildCount) : undefined,
        }));
    }
    return [];
  },

  /** 服务器歌单曲目（听风：liked:/recent:/dl: 走用户库；top: 前缀走榜单接口，其余走歌单接口） */
  async playlistSongs(a: ProviderAcct, playlistId: string): Promise<SongItem[]> {
    const pid = a.id;
    if (a.type === 'tingfeng') {
      return tfRun(a, async s => {
        // 用户库歌单（听风侧数据直接映射）
        if (playlistId === 'liked:' || playlistId === 'recent:' || playlistId === 'dl:') {
          const lib = await tfUserLib(s);
          const arr = playlistId === 'liked:' ? lib.liked : playlistId === 'dl:' ? lib.downloaded : lib.recent;
          return arr.map(x => tfToSongItem(x as never, pid));
        }
        if (playlistId.startsWith('mine:')) {
          const lib = await tfUserLib(s);
          const pl = lib.playlists.find(p => `mine:${p.id}` === playlistId);
          return (pl?.songs || []).map(x => tfToSongItem(x as never, pid));
        }
        const isTop = playlistId.startsWith('top:');
        const realId = playlistId.replace(/^(top:|pl:)/, '');
        const d = await tfCall<TfSongList>(s, `/api/v1/netease/${isTop ? 'toplist' : 'playlist'}/${realId}/songs`, { timeout: 25000 });
        return d.songs.map(x => tfToSongItem(x, pid));
      });
    }
    if (isV2Type(a.type)) return v2(a, e => e.playlistSongs(a, playlistId));
    if (PROTOCOL[a.type] === 'subsonic') {
      const d = await subCall<{ playlist?: { entry?: Record<string, unknown>[] } }>(a, 'getPlaylist', { id: playlistId });
      return (d.playlist?.entry || []).map(s => mapSubSong(a, pid, s));
    }
    if (PROTOCOL[a.type] === 'emby' || PROTOCOL[a.type] === 'jellyfin') {
      const d = (await embyFetch(a, `/Users/${a.userId}/Items?ParentId=${playlistId}&IncludeItemTypes=Audio&SortBy=ParentIndexNumber,IndexNumber,SortName&Limit=500&Fields=Container`)) as { Items?: Record<string, unknown>[] };
      return (d.Items || []).map(it => mapEmbySong(a, pid, it));
    }
    return [];
  },

  /** 专辑内歌曲（复用映射助手；听风无→空） */
  async albumSongs(a: ProviderAcct, albumId: string): Promise<SongItem[]> {
    const pid = a.id;
    if (a.type === 'tingfeng') return [];
    if (isV2Type(a.type)) return v2(a, e => e.albumSongs(a, albumId));
    if (PROTOCOL[a.type] === 'subsonic') {
      const d = await subCall<{ album?: { song?: Record<string, unknown>[] } }>(a, 'getAlbum', { id: albumId });
      return (d.album?.song || []).map(s => mapSubSong(a, pid, s, albumId));
    }
    if (PROTOCOL[a.type] === 'emby' || PROTOCOL[a.type] === 'jellyfin') {
      const d = (await embyFetch(a, `/Users/${a.userId}/Items?ParentId=${albumId}&IncludeItemTypes=Audio&SortBy=ParentIndexNumber,IndexNumber,SortName&Limit=500&Fields=Container`)) as { Items?: Record<string, unknown>[] };
      return (d.Items || []).map(it => mapEmbySong(a, pid, it, albumId));
    }
    return [];
  },

  /** 播放/下载地址 + 请求头 */
  streamFor(song: SongItem): { url: string; headers?: Record<string, string> } | null {
    const src = song.source;
    const mid = String(song.songmid ?? ''); // 历史数据 songmid 可能为 number，统一转 string
    if (src === 'webdav') {
      const a = providers.all().find(p => p.type === 'webdav' && (mid.startsWith(norm(p.base)) || safeDec(mid).startsWith(safeDec(norm(p.base)))));
      return { url: mid, headers: a ? basicAuth(a) : undefined };
    }
    const [pid, itemId] = mid.split(':');
    let a = providers.get(pid);
    // pid 已不存在（重连换 id 的旧歌单）：同协议只剩一个账号时直接复用——itemId 在同一服务器上仍然有效
    // 注意协议级匹配：navidrome/道理鱼账号的歌 source='subsonic'，按 type 匹配会漏
    if (!a && PROTOCOL[src as ProviderType]) {
      const proto = PROTOCOL[src as ProviderType];
      const cands = readAll().filter(p => PROTOCOL[p.type] === proto);
      if (cands.length === 1) a = cands[0];
    }
    if (!a || !itemId) return null;
    const proto = PROTOCOL[a.type];
    if (isV2Type(a.type)) { const e2 = V2[V2_ENGINES[a.type] as keyof typeof V2] as { streamOf(a: ProviderAcct, id: string): StreamResult }; return e2.streamOf(a, itemId); }
    // [批5a] 账号级音质档：设档(128-320)→ maxBitRate 限码率让服务端按需转码(不带 format=raw)；未设→无损原始流直出
    if (proto === 'subsonic') return a.quality
      ? { url: subUrl(a, 'stream', { id: itemId, maxBitRate: String(a.quality) }) }
      : { url: subUrl(a, 'stream', { id: itemId, maxBitRate: '0', format: 'raw' }) };
    if (proto === 'emby' || proto === 'jellyfin') {
      // 无损容器 ExoPlayer 解不了（ape/wma/alac...）：直流必报 UnrecognizedInputFormatException，直接出转码流
      const c = song.container;
      // [批5a] 账号级音质档：设档→统一走服务端转码出对应码率；未设→原逻辑(直流优先,解不了的容器才转码)
      if (a.quality) return transcodeUrlFor(a, itemId, a.quality);
      if (c && !DIRECT_PLAY_OK.has(c)) return transcodeUrlFor(a, itemId);
      return { url: `${embyRoot(a)}/Audio/${itemId}/stream?static=true${a.token ? `&api_key=${encodeURIComponent(a.token)}` : ''}`, headers: embyHeaders(a) }; // [1010] api_key 入 query 同上
    }
    return null;
  },

  /** 转码流（直流失败/弱网回退）：Emby/JF 服务端转 mp3；Subsonic 限码率；WebDAV 无（返回 null） */
  transcodeFor(song: SongItem): { url: string; headers?: Record<string, string> } | null {
    const src = song.source;
    const mid = String(song.songmid ?? '');
    if (src === 'webdav') return null;
    const [pid, itemId] = mid.split(':');
    let a = providers.get(pid);
    if (!a && PROTOCOL[src as ProviderType]) {
      const proto = PROTOCOL[src as ProviderType];
      const cands = readAll().filter(p => PROTOCOL[p.type] === proto);
      if (cands.length === 1) a = cands[0];
    }
    if (!a || !itemId) return null;
    const proto = PROTOCOL[a.type];
    if (isV2Type(a.type)) return null; // v2 协议无服务端转码概念；Plex part.key 由 PMS 自行决定直放/转码
    if (proto === 'subsonic') return { url: subUrl(a, 'stream', { id: itemId, maxBitRate: String(a.quality ?? 320) }) };
    if (proto === 'emby' || proto === 'jellyfin') {
      // 服务端转码 mp3：外网/弱网下比无损直流可靠得多；PlaySessionId 唯一化防转码目录互删；[批5a]码率随账号音质档
      return transcodeUrlFor(a, itemId, a.quality);
    }
    return null;
  },

  /** 播放回写（fire-and-forget）：Subsonic scrobble / Emby·JF PlayedItems，让服务器侧有播放统计 */
  async scrobble(a: ProviderAcct, itemId: string): Promise<void> {
    try {
      if (isV2Type(a.type)) { await v2(a, e => e.scrobble(a, itemId)); return; }
      if (PROTOCOL[a.type] === 'subsonic') {
        await subCall(a, 'scrobble', { id: itemId, submission: 'true' });
      } else if (PROTOCOL[a.type] === 'emby' || PROTOCOL[a.type] === 'jellyfin') {
        await embyFetch(a, `/Users/${a.userId}/PlayedItems/${itemId}`, { method: 'POST' });
      }
    } catch { /* 统计失败不影响播放 */ }
  },

  /** Emby/JF 播放会话上报（vc78）：Sessions/Playing 三件套——PlayedItems 只标已播不进后台统计，
   * 服务器侧的播放次数/时长/活跃流需要会话上报才有 */
  async reportPlayback(a: ProviderAcct, itemId: string, ev: 'start' | 'progress' | 'stop', posMs: number, playSessionId: string): Promise<void> {
    try {
      const proto = PROTOCOL[a.type];
      if (proto !== 'emby' && proto !== 'jellyfin') return;
      const ticks = Math.max(0, Math.round(posMs * 10000)); // ms → ticks(100ns)
      const body = JSON.stringify({ itemId, playSessionId, positionTicks: ticks });
      if (ev === 'start') await embyFetch(a, '/Sessions/Playing', { method: 'POST', body });
      else if (ev === 'progress') await embyFetch(a, '/Sessions/Playing/Progress', { method: 'POST', body });
      else await embyFetch(a, '/Sessions/Playing/Stopped', { method: 'POST', body });
    } catch { /* 统计失败不影响播放 */ }
  },

  /** [批5a] 相似电台：subsonic 系 getSimilarSongs2(id=song/artist/album,501·未实现·空结果→getTopSongs 按艺人名回退)。
   *  emby/jf InstantMix(按对象类型选 /Artists|/Albums|/Songs/{id}/InstantMix,泛型 /Items/{id}/InstantMix 兜底;
   *  全不可用→Artists/Similar 拿相似艺人前 3 位各拉随机曲目聚合)。返回 SongItem[] 直接走 playSong 队列。
   *  无端点能力的源(听风/WebDAV/v2 族)直接 throw——UI 已按 PV_CAPS 能力表屏蔽入口,不亮芯片不造假 */
  async similarFor(a: ProviderAcct, songOrArtistId: string, opts?: { kind?: 'song' | 'album' | 'artist'; artistName?: string }): Promise<SongItem[]> {
    const pid = a.id;
    if (isV2Type(a.type)) throw new Error('该源暂不支持相似电台');
    if (PROTOCOL[a.type] === 'subsonic') {
      let base: SongItem[] = [];
      try {
        const d = await subCall<{ similarSongs?: { song?: Record<string, unknown>[] } }>(a, 'getSimilarSongs2', { id: songOrArtistId, count: '50' });
        base = (d.similarSongs?.song || []).map(s => mapSubSong(a, pid, s));
      } catch { /* 老服务器 501/未实现 → getTopSongs 回退 */ }
      if (!base.length && opts?.artistName) {
        const d = await subCall<{ topSongs?: { song?: Record<string, unknown>[] } }>(a, 'getTopSongs', { artist: opts.artistName, count: '50' });
        base = (d.topSongs?.song || []).map(s => mapSubSong(a, pid, s));
      }
      if (!base.length) throw new Error(opts?.artistName ? '服务器没有返回相似歌曲' : '服务器不支持相似歌曲（且无艺人名无法回退 TopSongs）');
      return base;
    }
    if (PROTOCOL[a.type] === 'emby' || PROTOCOL[a.type] === 'jellyfin') {
      const uid = a.userId || '';
      const kindPath = opts?.kind === 'artist' ? `/Artists/${songOrArtistId}/InstantMix`
        : opts?.kind === 'album' ? `/Albums/${songOrArtistId}/InstantMix`
          : opts?.kind === 'song' ? `/Songs/${songOrArtistId}/InstantMix`
            : `/Items/${songOrArtistId}/InstantMix`;
      const paths = [...new Set([kindPath, `/Items/${songOrArtistId}/InstantMix`])]; // 泛型端点兜底(JF 10.9+)
      for (const p of paths) {
        try {
          const d = (await embyFetch(a, `${p}?userId=${uid}&Limit=50&Fields=Container`)) as { Items?: Record<string, unknown>[] };
          const arr = (d.Items || []).map(it => mapEmbySong(a, pid, it));
          if (arr.length) return arr;
        } catch { /* 端点不可用 → 下一候选 */ }
      }
      // InstantMix 全不可用：Artists/Similar 拿相似艺人，前 3 位各拉随机曲目聚合(真实端点真数据)
      const sim = (await embyFetch(a, `/Artists/${songOrArtistId}/Similar?userId=${uid}&Limit=8`)) as { Items?: Record<string, unknown>[] };
      const arts = (sim.Items || []).slice(0, 3).map(x => String(x.Id)).filter(Boolean);
      if (!arts.length) throw new Error('服务器没有返回相似内容');
      const qs = await Promise.all(arts.map(aid =>
        embyFetch(a, `/Users/${uid}/Items?IncludeItemTypes=Audio&Recursive=true&ArtistIds=${aid}&SortBy=Random&Limit=12&Fields=Container`)
          .catch(() => null)));
      const out: SongItem[] = [];
      const seen = new Set<string>();
      for (const q of qs) {
        for (const it of ((q as { Items?: Record<string, unknown>[] } | null)?.Items || [])) {
          const s2 = mapEmbySong(a, pid, it);
          if (!seen.has(String(s2.songmid))) { seen.add(String(s2.songmid)); out.push(s2); }
        }
      }
      if (!out.length) throw new Error('服务器没有返回相似歌曲');
      return out;
    }
    throw new Error('该源暂不支持相似电台');
  },

  /** [批5a] 收藏打星(源侧)：subsonic 系 star/unstar(id=)；emby/jf POST/DELETE /Users/{uid}/FavoriteItems/{id}。
   *  听风/WebDAV/v2 族无对应 API(能力表恒 dim,UI 不出菜单项)；失败 throw 由调用方 toast */
  async favorite(a: ProviderAcct, itemId: string, on: boolean): Promise<void> {
    if (isV2Type(a.type)) throw new Error('该源暂不支持收藏打星');
    if (PROTOCOL[a.type] === 'subsonic') {
      await subCall(a, on ? 'star' : 'unstar', { id: itemId });
      return;
    }
    if (PROTOCOL[a.type] === 'emby' || PROTOCOL[a.type] === 'jellyfin') {
      await embyFetch(a, `/Users/${a.userId}/FavoriteItems/${itemId}`, { method: on ? 'POST' : 'DELETE' });
      return;
    }
    throw new Error('该源暂不支持收藏打星');
  },

  /** WebDAV 目录浏览：返回子目录 + 音频文件（音频文件已转 SongItem） */
  async webdavList(a: ProviderAcct, dir: string): Promise<{ dirs: { name: string; path: string }[]; songs: SongItem[] }> {
    const base = norm(a.base);
    const url = dir === '/' ? `${base}/` : `${base}${dir}`;
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 10000);
    try {
      const r = await fetch(url, {
        method: 'PROPFIND',
        headers: { Depth: '1', ...basicAuth(a), 'Content-Type': 'application/xml' },
        body: '<?xml version="1.0"?><d:propfind xmlns:d="DAV:"><d:prop><d:resourcetype/><d:displayname/></d:prop></d:propfind>',
        signal: ctrl.signal,
      });
      if (!r.ok && r.status !== 207) throw new Error('HTTP ' + r.status + '（检查地址是否为 WebDAV 端点）');
      const xml = await r.text();
      // 相对路径计算不依赖 URL 构造器（RN 的 URL 实现与 WHATWG 语义不一致，startsWith 前缀剥离会失效
      // → Alist 这类 href 含挂载前缀(/dav/..)的服务器会拼出 /dav/dav/.. 双前缀 404）
      const origin = (() => { const i = base.indexOf('://'); const s = i < 0 ? -1 : base.indexOf('/', i + 3); return s < 0 ? base : base.slice(0, s); })();
      const basePath = base.slice(origin.length).replace(/\/+$/, ''); // 如 '/dav'；base 在服务器根则为 ''
      const dirs: { name: string; path: string }[] = [];
      const songs: SongItem[] = [];
      const AUDIO = /\.(mp3|flac|m4a|aac|ogg|wav|ape|wma|opus)$/i;
      // href 可能被 URL 编码；逐个解码比较
      const hrefs: string[] = [];
      const reHref = /<(?:[\w-]+:)?href>([^<]+)<\/(?:[\w-]+:)?href>/gi;
      let mm: RegExpExecArray | null;
      while ((mm = reHref.exec(xml)) !== null) hrefs.push(mm[1]);
      for (const hrefRaw of hrefs) {
        // 服务器绝对路径或完整 URL → 统一成路径，再剥掉 base 挂载前缀
        let p = hrefRaw;
        const mAbs = p.match(/^[a-zA-Z][a-zA-Z0-9+.\-]*:\/\/[^/]*/);
        if (mAbs) p = p.slice(mAbs[0].length) || '/';
        // 前缀剥离统一在解码域比较：服务器 href 恒为百分号编码（/dav/%E7%BD%91..），
        // 而用户填的 base 可能是原始中文（/dav/网易云）——原文 startsWith 会失配 → 双前缀 404 / 认证头挂不上
        const basePathDec = safeDec(basePath);
        const pDec = safeDec(p);
        let rel = pDec.startsWith(basePathDec + '/') ? pDec.slice(basePathDec.length) : pDec;
        if (!rel.startsWith('/')) rel = '/' + rel;
        // 当前目录自身（rel === dir 或 dir 去尾斜杠）跳过
        const cur = dir === '/' ? '/' : dir.endsWith('/') ? dir : dir + '/';
        if (rel === cur || rel === cur.replace(/\/$/, '') || rel === '/') continue;
        if (p.endsWith('/')) {
          dirs.push({ name: rel.replace(/\/$/, '').split('/').pop() || rel, path: rel });
        } else if (AUDIO.test(rel)) {
          const absUrl = hrefRaw.startsWith('/') ? origin + hrefRaw : mAbs ? hrefRaw : base + '/' + hrefRaw;
          const file = rel.split('/').pop() || rel;
          // 0922 老板实锤：歌名在前歌手在后（主流命名「歌名 - 歌手」，如「思念像风一样 - 孤街酒客」）。
          // 库内另一形态「红豆 - 王菲 - 128k - 专辑」：含「数字k」音质中缀——首段=歌名，末缀前的中段含歌手。
          const stem = file.replace(AUDIO, '');
          const dash = stem.split(' - ');
          let name = stem;
          let singer = a.name || 'WebDAV';
          if (dash.length >= 2) {
            name = dash[0].trim();
            const rest = dash.slice(1);
            const qi = rest.findIndex(x => /\s?\d{2,3}k\b/i.test(x));
            singer = (qi > 0 ? rest.slice(0, qi) : rest).join(' - ').trim();
          }
          songs.push({
            name, singer,
            source: 'webdav',
            songmid: absUrl,
            albumId: '', interval: '',
            albumName: a.name,
          });
        }
      }
      return { dirs, songs };
    } finally { clearTimeout(t); }
  },

  /** WebDAV 文件操作（云备份用）：PUT 上传 / GET 下载 */
  async webdavPut(a: { base: string; user: string; pass: string }, path: string, content: string): Promise<void> {
    const r = await fetch(norm(a.base) + path, { method: 'PUT', headers: basicAuth(a), body: content });
    if (!r.ok && r.status !== 201 && r.status !== 204) throw new Error('上传失败 HTTP ' + r.status);
  },
  async webdavGet(a: { base: string; user: string; pass: string }, path: string): Promise<string> {
    const r = await fetch(norm(a.base) + path, { headers: basicAuth(a) });
    if (!r.ok) throw new Error('下载失败 HTTP ' + r.status);
    return r.text();
  },
  async webdavTest(a: { base: string; user: string; pass: string }): Promise<void> {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 8000);
    try {
      const r = await fetch(norm(a.base) + '/', { method: 'PROPFIND', headers: { Depth: '0', ...basicAuth(a) }, signal: ctrl.signal });
      if (r.status === 401) throw new Error('HTTP 401：账号或密码错误（服务器端凭据可能已变更，请更新后重试）');
      if (!r.ok && r.status !== 207) throw new Error('HTTP ' + r.status + '（不是有效 WebDAV 端点）');
    } finally { clearTimeout(t); }
  },
};

// [老板令1121] 第三方媒体库配置服务端同步——登录后与 web 端共库(/api/user/providers):本机为源推上,空机拉回
import { api as _nmApi, store as _nmStore } from './server';
function _provPush() {
  const stripped = readAll().map(a => {
    const { token, userId, root, tfRefresh, clientId, ...rest } = a; // 会话态不上行,只同步连接配置(含 pass 供他端连接)
    return rest;
  });
  void _nmApi.providersPush(stripped);
}
const _origSave = providers.save.bind(providers);
providers.save = (a: ProviderAcct) => { const r = _origSave(a); _provPush(); return r; };
const _origRemove = providers.remove.bind(providers);
providers.remove = (id: string) => { _origRemove(id); _provPush(); };
let _provSyncBooted = false;
(function _provBootSync() {
  const timer = setInterval(() => {
    if (_provSyncBooted) return clearInterval(timer);
    if (_nmStore.base && _nmStore.token) {
      _provSyncBooted = true; clearInterval(timer);
      void _nmApi.providersPull().then(serverList => {
        if (!Array.isArray(serverList)) return;
        const local = readAll();
        if (serverList.length && !local.length) { writeAll(serverList as ProviderAcct[]); }
        else if (local.length) { _provPush(); }
      }).catch(() => {});
    }
  }, 3000);
  setTimeout(() => clearInterval(timer), 120000);
})();
