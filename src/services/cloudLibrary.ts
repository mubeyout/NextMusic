// cloudLibrary —— 云曲库(登录个人空间)service 层(LEO spec③ · API contract v2 §5)
// 云曲库 = 账号自有「自定义音乐目录」(契约 §2.1 用量口径);内容/流端点复用 myLibrary 既有族(无 lib=本人)
// 配额:契约 §5.1 GET /api/cloud-library/quota(登录即可,不依赖公共曲库授权)
// 删除:POST /api/music/custom/remove(filenames 批量)——服务端端点随 release 树在线,[KAI 20260928] 接线原 stub
import { Platform } from 'react-native';
import { createMMKV } from 'react-native-mmkv';
import { req, store } from './server';
import { type LibSong } from './myLibrary';import { enqueueUpload } from '../state/UploadQueue';
import { deviceTracks } from './devicelibrary';
import { toast } from '../components/Dialog';

export interface QuotaInfo { enabled: boolean; usedBytes: number; quotaBytes: number; quotaMB: number; percent: number }
export interface CloudHome {
  stats: { songs: number; artists: number; albums: number; totalBytes: number };
  albums: { id: string; name: string; artist: string; songCount: number; coverFile: string | null; subPath: string; byDir?: boolean; mtime: number }[];
  artists: { id: string; name: string; songCount: number; albumCount: number; coverFile: string | null; mtime?: number }[];
  recent: LibSong[];
  /** 账号是否已开启自定义音乐目录（服务器 users 配置） */
  available: boolean;
  /** 是否允许写入/上传（后台授权） */
  writable: boolean;
}

async function unwrap<T>(p: Promise<unknown>): Promise<T> {
  const r = await p as { success?: boolean; data?: T; message?: string };
  if (r && typeof r === 'object' && 'data' in r) {
    if (r.success === false) throw new Error(r.message || '服务器返回失败');
    return r.data as T;
  }
  return r as T;
}

export function fmtBytes(n: number): string {
  if (!Number.isFinite(n) || n < 0) return '--';
  if (n < 1024) return `${n} B`;
  if (n < 1024 ** 2) return `${(n / 1024).toFixed(0)} KB`;
  if (n < 1024 ** 3) return `${(n / 1024 ** 2).toFixed(1)} MB`;
  return `${(n / 1024 ** 3).toFixed(1)} GB`;
}

export const cloudLib = {
  /** 契约 §5.1:个人配额(quotaBytes=-1 即不限;percent≥80 黄/100 红——阈值判断在客户端) */
  quota(): Promise<QuotaInfo> {
    return unwrap<QuotaInfo>(req('/api/cloud-library/quota'));
  },

  /** 云曲库首页:服务器实际提供的 /api/music/custom/list（无 lib）+ auth/verify 开关。
   *  不再调用已不存在的 /api/music/library/*，避免整页 404。 */
  async home(): Promise<CloudHome> {
    const [listR, verifyR] = await Promise.all([
      req('/api/music/custom/list') as Promise<{ success?: boolean; data?: any[]; allowWriteCustomMusicDir?: boolean; message?: string }>,
      req('/api/user/auth/verify').catch(() => null) as Promise<{ enableCustomMusicDir?: boolean; allowWriteCustomMusicDir?: boolean } | null>,
    ]);
    if (listR && listR.success === false) throw new Error(listR.message || '云曲库读取失败');
    const list = Array.isArray(listR?.data) ? listR.data : [];
    const songs: LibSong[] = list.map((it: any) => ({
      id: String(it.id || it.filename || ''),
      songmid: String(it.songmid || it.id || it.filename || ''),
      name: it.name || String(it.filename || '').split('/').pop() || '未知曲目',
      singer: it.singer || '',
      album: it.album || '',
      interval: it.interval || '',
      quality: it.quality || it.type || '',
      filename: it.filename || '',
      subPath: it.subPath || '',
      ext: it.ext || String(it.filename || '').split('.').pop() || '',
      hasCover: !!it.hasCover,
      hasLyric: !!(it.hasLyric || it.lyricFilename),
      mtime: Number(it.mtime || 0),
      size: Number(it.size || 0),
      coverHttp: it.coverHttp || it.songInfo?.img || undefined,
      img: it.img || it.songInfo?.img || undefined,
    }));

    const albums = new Map<string, CloudHome['albums'][number]>();
    const artists = new Map<string, CloudHome['artists'][number]>();
    let totalBytes = 0;
    for (const s of songs) {
      totalBytes += s.size || 0;
      const albumKey = `${s.album || '未知专辑'}\u0000${s.singer || ''}`;
      const al = albums.get(albumKey);
      if (al) al.songCount += 1;
      else albums.set(albumKey, { id: albumKey, name: s.album || '未知专辑', artist: s.singer || '未知歌手', songCount: 1, coverFile: s.filename || null, subPath: s.subPath || '', mtime: s.mtime });
      const artistKey = s.singer || '未知歌手';
      const ar = artists.get(artistKey);
      if (ar) ar.songCount += 1;
      else artists.set(artistKey, { id: artistKey, name: artistKey, songCount: 1, albumCount: 1, coverFile: null, mtime: s.mtime });
    }

    return {
      stats: { songs: songs.length, artists: artists.size, albums: albums.size, totalBytes },
      albums: [...albums.values()].sort((a, b) => b.mtime - a.mtime),
      artists: [...artists.values()].sort((a, b) => b.songCount - a.songCount),
      recent: songs.sort((a, b) => b.mtime - a.mtime),
      available: verifyR?.enableCustomMusicDir === true,
      writable: verifyR?.allowWriteCustomMusicDir === true || listR?.allowWriteCustomMusicDir === true,
    };
  },

  /** 云曲库歌曲列表:兼容旧调用，内部走 home() 的 recent。 */
  async songs(): Promise<LibSong[]> {
    return (await cloudLib.home()).recent;
  },

  /** 云曲库删除:POST /api/music/custom/remove(filenames 批量;403=管理员未开放删除权限)
   *  [KAI 20260928] 服务端端点随 release 树在线,原 stub 接线——分级确认 UI(spec③)直接生效 */
  async remove(files: string[]): Promise<number> {
    const r = await req('/api/music/custom/remove', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ filenames: files }),
    }) as { success?: boolean; deletedCount?: number; message?: string };
    if (r && typeof r === 'object' && r.success === false) throw new Error(r.message || '删除失败');
    return typeof r?.deletedCount === 'number' ? r.deletedCount : files.length;
  },
};

// ── 上传历史(「我上传的」分组原料;跨会话 MMKV 持久) ──
const upKv = createMMKV({ id: 'nextmusic-cloud-uploads' });
export interface UploadHistItem { name: string; size: number; at: number }
function readHist(): UploadHistItem[] {
  try { return JSON.parse(upKv.getString('hist') || '[]') as UploadHistItem[]; } catch { return []; }
}
export function recordUploaded(items: { name: string; size?: number }[]) {
  if (!items.length) return;
  const base = readHist().slice(0, 499);
  const now = Date.now();
  const add = items.map(i => ({ name: i.name, size: i.size || 0, at: now }));
  try { upKv.set('hist', JSON.stringify([...add, ...base])); } catch { /* 配额满忽略 */ }
}
/** 上传过的文件基名集合(匹配云端文件名,喂「我上传的」分组) */
export function uploadedBases(): Set<string> {
  const s = new Set<string>();
  for (const h of readHist()) {
    const b = (h.name || '').split('/').pop() || '';
    if (b) s.add(b.toLowerCase());
  }
  return s;
}

// ── 配额预检 + 上传动作(spec③ 上传交互) ──
export interface PrecheckResult { fit: number; total: number; est: number; remain: number; quota: QuotaInfo | null }

/** 上传前配额预检:quota 不可达时不拦(服务器仍会硬校验);quotaBytes=-1 不限直通 */
export async function precheckUpload(items: { name: string; size: number }[]): Promise<PrecheckResult> {
  const est = items.reduce((n, i) => n + (i.size || 0), 0);
  let quota: QuotaInfo | null = null;
  try { quota = await cloudLib.quota(); } catch { quota = null; }
  if (!quota || !quota.enabled || quota.quotaBytes < 0) return { fit: items.length, total: items.length, est, remain: -1, quota };
  const remain = Math.max(0, quota.quotaBytes - quota.usedBytes);
  let acc = 0, fit = 0;
  for (const it of items) { // 前缀截断=部分上传(超限警示后按原顺序传放得下的)
    if (acc + (it.size || 0) <= remain) { acc += it.size || 0; fit++; } else break;
  }
  return { fit, total: items.length, est, remain, quota };
}

/** 菜单/批量条统一入口:本机曲库歌(source='device')→ 预检 → 入队(队列 sheet 承接进行态) */
export async function uploadDeviceSongs(songs: { songmid: string; name?: string }[]): Promise<'ok' | 'empty' | 'noquota' | 'partial' | 'err'> {
  if (!store.token) { return 'err'; }
  let tracks: { uri: string; name: string; size: number }[] = [];
  try {
    const byPath = new Map(deviceTracks().map(d => [d.path, d]));
    for (const s of songs) {
      const t = byPath.get(s.songmid);
      if (t) tracks.push({ uri: t.path, name: (t.path.split('/').pop() || t.name || 'audio'), size: t.size || 0 });
    }
  } catch { tracks = []; }
  if (!tracks.length) {
    // web/无设备库兜底:SAF/文件选择器(spec⑪A pickAndUpload 管线)
    if (Platform.OS === 'web') {
      const { pickAndUpload } = await import('../screens/UploadSheet');
      pickAndUpload(undefined, '云曲库');
      return 'ok';
    }
    return 'empty';
  }
  const pc = await precheckUpload(tracks);
  if (pc.fit <= 0) return 'noquota';
  const list = pc.fit < tracks.length ? tracks.slice(0, pc.fit) : tracks;
  enqueueUpload(list.map(t => ({ uri: t.uri, name: t.name })), undefined, '云曲库');
  return pc.fit < tracks.length ? 'partial' : 'ok';
}

/** 带 toast 反馈的上传入口(⋯菜单/多选动作条共用;配额预检失败=toast,LEO 裁决②) */
export async function uploadWithFeedback(songs: { songmid: string; name?: string }[]): Promise<boolean> {
  if (!store.token) { toast('请先登录服务器'); return false; }
  try {
    const r = await uploadDeviceSongs(songs);
    if (r === 'ok') { toast(`已加入上传队列（${songs.length} 首）`); return true; }
    if (r === 'partial') { toast('配额不足，已按剩余空间部分加入上传'); return true; }
    if (r === 'noquota') { toast('云曲库空间不足，无法上传'); return false; }
    if (r === 'empty') { toast('未找到本机文件'); return false; }
    return false;
  } catch {
    toast('上传失败，请重试');
    return false;
  }
}
