import React, { createContext, useContext } from 'react';
import type { SongItem } from '../services/server';

export type NM2Route = { name: string; params?: Record<string, any> };
export type NM2RouteName = string;
export type NM2Modal = { type: 'song' | 'quality' | 'sleep' | 'speed' | 'playlists' | 'provider' | 'confirm' | 'options'; song?: SongItem; title?: string } | null;

export interface NM2Nav {
  route: NM2Route;
  canBack: boolean;
  go: (name: string, params?: Record<string, any>) => void;
  back: () => void;
  reset: (name?: string) => void;
  openPlayer: () => void;
  closePlayer: () => void;
  modal: NM2Modal;
  openModal: (modal: Exclude<NM2Modal, null>) => void;
  closeModal: () => void;
  songMenu: (song: SongItem) => void;
  notify: (message: string) => void;
}

export const NM2NavContext = createContext<NM2Nav>(null as unknown as NM2Nav);
export const useNM2Nav = () => useContext(NM2NavContext);

/** [1204 车机] 当前界面形态：hdnext 页面据此暴露车机专属设置（安全区校准）并隐藏 HD 专属项（界面缩放/侧栏文字）。 */
export const NM2FormContext = createContext<'hd' | 'car'>('hd');
export const useNM2Form = () => useContext(NM2FormContext);

export const MAIN_ROUTES = new Set(['home', 'explore', 'boards', 'podcast', 'favorites', 'recent', 'mymusic', 'library']);

// 侧栏归组：详情/子页归属到其父侧栏项；未命中返回 ''（不高亮任何侧栏项）。
// 口径对齐 Docker Web app.js navActive()：非导航路由不残留上一项高亮。
const NAV_GROUP: Record<string, string> = {
  home: 'home', playlist: 'home',
  explore: 'explore',
  boards: 'boards',
  podcast: 'podcast',
  favorites: 'favorites',
  recent: 'recent',
  mymusic: 'mymusic', import: 'mymusic',
  library: 'library', artist: 'library', album: 'library', provider: 'library', providers: 'library',
  cloud: 'library', public: 'library', device: 'library',
};
export const navGroupOf = (name: string): string => NAV_GROUP[name] || '';
export const ROUTE_TITLES: Record<string, string> = {
  home: '为我推荐', explore: '探索', boards: '排行榜', podcast: '播客', favorites: '我喜欢的', recent: '最近播放',
  mymusic: '我的音乐', library: '媒体库', search: '搜索', playlist: '歌单详情', artist: '歌手', album: '专辑',
  queue: '播放队列', settings: '设置', server: '服务器与账号', sources: '音源管理', appearance: '外观与布局', allsettings: '全部设置',
  playback: '播放与队列', backup: '备份与迁移', admin: '后台管理',
  fx: '均衡器与音效', downloads: '下载与缓存', about: '关于 NextMusic', login: '登录账号', signup: '创建账号',
  cloud: '云曲库', public: '公共曲库', device: '本机音乐', provider: '媒体库', providers: '媒体库连接',
  import: '导入歌单', license: '会员中心', manual: '使用手册', comments: '歌曲评论', cast: '播放设备',
};
