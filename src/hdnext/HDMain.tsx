import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DeviceEventEmitter, Image, NativeModules, Platform, Text, View } from './rn';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Icon } from '../theme/Icon';
import { useApp, resolveAvatar } from '../state/AppState';
import { usePlayer } from '../state/PlayerProvider';
import { useFav } from '../state/useFav';
import { library } from '../state/library';
import { playlistSync } from '../state/playlistSync';
import { sync } from '../services/sync';
import { settings, useSettings, QUALITY_LABEL, type Quality } from '../services/settings';
import { isWebServerMode, webDownloadLocal, webDownloadToServer } from '../services/downloads';
import type { SongItem } from '../services/server';
import { mountNM2Styles } from './style';
import { activateFocusedPress, Button, Empty, Grid, IconButton, Page, PageHead, Press, Section, GREEN, nm } from './ui';
import { MAIN_ROUTES, NM2NavContext, ROUTE_TITLES, navGroupOf, useNM2Nav, type NM2Nav, type NM2Route, type NM2RouteName } from './router';
import { setNM2Nav } from './global';
import {
  AlbumScreen, ArtistScreen, BoardsScreen, DeviceScreen, ExploreScreen, FavoritesScreen, HomeScreen,
  LibraryScreen, MyMusicScreen, PlaylistScreen, PodcastScreen, ProviderScreen, ProvidersScreen,
  RecentScreen, SearchScreen, ServerLibraryScreen,
} from './screens';
import {
  AboutScreen, AllSettingsScreen, AppearanceScreen, AuthScreen, BackupScreen, CastScreen, CommentsScreen, DownloadsScreen,
  FxScreen, ImportScreen, LicenseScreen, ManualScreen, PlaybackScreen, QueueScreen, ServerScreen, SettingsScreen, SourcesScreen,
} from './system';
import { Playbar, PlayerView } from './HDPlayer';
import { AdminScreen } from './AdminScreen';
import brandMark from '../assets/brand/mark.png';
import artSky from '../assets/art/sky.jpg';

const NAV_GROUPS: { name: string; items: { route: NM2RouteName; icon: string; label: string }[] }[] = [
  { name: '发现', items: [
    { route: 'home', icon: 'home', label: '为我推荐' }, { route: 'explore', icon: 'search', label: '探索' },
    { route: 'boards', icon: 'ranking', label: '榜单' }, { route: 'podcast', icon: 'podcast', label: '播客' },
  ] },
  { name: '我的音乐', items: [
    { route: 'favorites', icon: 'heart', label: '我喜欢的' }, { route: 'recent', icon: 'history', label: '最近播放' },
    { route: 'mymusic', icon: 'music', label: '我的音乐' },
  ] },
  { name: '曲库', items: [{ route: 'library', icon: 'library', label: '媒体库' }] },
];

const TOP = Platform.OS === 'android' ? ((NativeModules as any).StatusBarManager?.HEIGHT || 24) : 0;
export default function HDMain({ navigation }: any) {
  useEffect(() => { mountNM2Styles(); }, []);
  const app = useApp(); const player = usePlayer(); const appearance = useSettings();
  // 1203:界面缩放只由 main.tsx applyPreferences 施加在 <html> 上;此处再给 shell 写 zoom 会造成 zoom² 叠乘(1.25→1.5625),桌面端整体比 Docker Web 大 56%
  const accentHex = /^#[0-9a-fA-F]{6}$/.test(appearance.accent || '') ? appearance.accent : '#1ED760';
  const [history, setHistory] = useState<NM2Route[]>([{ name: 'home' }]);
  const [playerOpen, setPlayerOpen] = useState(false);
  const [modal, setModal] = useState<NM2Nav['modal']>(null);
  const [song, setSong] = useState<SongItem | null>(null);
  const [notice, setNotice] = useState('');
  const noticeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const route = history[history.length - 1];
  const notify = useCallback((message: string) => { setNotice(message); if (noticeTimer.current) clearTimeout(noticeTimer.current); noticeTimer.current = setTimeout(() => setNotice(''), 2600); }, []);
  const go = useCallback((name: NM2RouteName, params?: Record<string, any>) => {
    setPlayerOpen(false); setModal(null); setSong(null);
    setHistory(stack => MAIN_ROUTES.has(name) ? [{ name, params }] : [...stack.slice(-14), { name, params }]);
  }, []);
  const back = useCallback(() => { setPlayerOpen(false); setModal(null); setSong(null); setHistory(stack => stack.length > 1 ? stack.slice(0, -1) : [{ name: 'home' }]); }, []);
  const reset = useCallback((name: NM2RouteName = 'home') => { setHistory([{ name }]); setPlayerOpen(false); }, []);
  const openModal = useCallback((m: NM2Nav['modal']) => setModal(m), []);
  const nav = useMemo<NM2Nav>(() => ({
    route, canBack: history.length > 1, go, back, reset, openPlayer: () => { setPlayerOpen(true); setModal(null); }, closePlayer: () => setPlayerOpen(false),
    modal, openModal, closeModal: () => { setModal(null); setSong(null); }, songMenu: s => { setSong(s); setModal({ type: 'song', song: s }); }, notify,
  }), [route, history.length, go, back, reset, modal, openModal, notify]);
  useEffect(() => { setNM2Nav(nav); return () => setNM2Nav(null); }, [nav]);
  // dev-only 调试钩子:CDP 逐页比对时用 __nm2nav.go('explore') 直接跳页
  useEffect(() => { if (typeof __DEV__ !== 'undefined' && __DEV__ && typeof window !== 'undefined') (window as any).__nm2nav = nav; }, [nav]);
  // 1203:横向 rail 支持鼠标滚轮左右滚动(web 已实现 real38-rail-wheel.js,桌面端对齐;无滚动条)
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    const onWheel = (e: WheelEvent) => {
      const rail = (e.target as HTMLElement)?.closest?.('[data-nm2="rail-x"]') as HTMLElement | null;
      if (!rail) return;
      const max = rail.scrollWidth - rail.clientWidth;
      if (max <= 2) return;
      const d = Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
      if ((d > 0 && rail.scrollLeft < max - 1) || (d < 0 && rail.scrollLeft > 1)) { rail.scrollLeft += d; e.preventDefault(); }
    };
    document.addEventListener('wheel', onWheel, { passive: false });
    return () => document.removeEventListener('wheel', onWheel);
  }, []);
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const key = (e: KeyboardEvent) => {
      const el = document.activeElement as HTMLElement | null; const typing = !!el && /INPUT|TEXTAREA/.test(el.tagName);
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); go('search', { focus: true }); }
      else if (e.key === 'Escape') { if (modal || song) { setModal(null); setSong(null); } else if (playerOpen) setPlayerOpen(false); else if (history.length > 1) back(); }
      else if (!typing && settings.get().enableKeyboardShortcuts && e.code === 'Space') { e.preventDefault(); player.toggle(); }
      else if (!typing && settings.get().enableKeyboardShortcuts && e.altKey && e.key === 'ArrowRight') player.skipNext();
      else if (!typing && settings.get().enableKeyboardShortcuts && e.altKey && e.key === 'ArrowLeft') player.skipPrev();
    };
    window.addEventListener('keydown', key); return () => window.removeEventListener('keydown', key);
  }, [go, back, modal, song, playerOpen, history.length, player.toggle, player.skipNext, player.skipPrev]);
  const activeRoute = navGroupOf(route.name);
  const crumb = (route.name === 'provider' && route.params?.title) || ROUTE_TITLES[route.name] || `${ROUTE_TITLES[activeRoute] || 'home'} / ${route.params?.title || '详情'}`;
  const searchTop = () => go('search', { focus: true });
  return <NM2NavContext.Provider value={nav}>
    <View dataSet={{ ...nm('shell'), theme: appearance.light ? 'light' : appearance.pureBlack ? 'black' : 'dark', textSize: appearance.textSize }} style={{ '--nm2-brand': accentHex, paddingTop: TOP, paddingBottom: 24 } as any}>
      <View dataSet={nm('sidebar')}>
        <Press name="brand" onPress={() => reset('home')}><Image source={brandMark} dataSet={nm('brand-mark')} style={{ width: 26, height: 26, borderRadius: 7 }} /><Text dataSet={nm('brand-name')}>NextMusic</Text><Text dataSet={nm('brand-badge')}>HD</Text></Press>
        {NAV_GROUPS.map((group, gi) => <View key={group.name} dataSet={nm('nav-group')}>
          {appearance.showTabLabels ? <Text dataSet={nm('nav-label')}>{group.name}</Text> : null}
          {group.items.map((x, i) => <NavItem key={x.route} {...x} labels={appearance.showTabLabels} active={activeRoute === x.route} first={gi === 0 && i === 0} onPress={() => reset(x.route)} />)}
        </View>)}
        <View style={{ flex: 1 }} />
      </View>
      <View dataSet={nm('topbar')}>
        <View dataSet={nm('crumb')}>{history.length > 1 ? <IconButton icon="back" label="返回" onPress={back} /> : null}<Text dataSet={nm('crumb-title')} numberOfLines={1}>{crumb}</Text></View>
        <View style={{ flex: 1 }} />
        <Press name="global-search" onPress={searchTop}><Icon name="search" size={16} color="#737373" /><Text dataSet={nm('search-placeholder')} numberOfLines={1}>搜索歌曲、歌手、专辑</Text><Text dataSet={nm('kbd')}>⌘ K</Text></Press>
        <IconButton icon={appearance.light ? 'moon' : 'sun'} label="切换主题" onPress={() => settings.patch({ light: !appearance.light, pureBlack: false })} />
        <IconButton icon="settings" label="设置" onPress={() => go('settings')} />
        <AvatarButton go={go} />
      </View>
      <View dataSet={nm('content')}><Screen route={route} /></View>
      <Playbar />
      {playerOpen ? <PlayerView /> : null}
      {modal ? <ModalHost /> : null}
      {notice ? <View dataSet={nm('toast')}><Icon name="check" size={16} color={GREEN} /><Text>{notice}</Text></View> : null}
    </View>
  </NM2NavContext.Provider>;
}

function AvatarButton({ go }: { go: (n: string) => void }) {
  const app = useApp();
  const [err, setErr] = useState(false);
  useEffect(() => { setErr(false); }, [app.avatar, app.base]);
  const uri = resolveAvatar(app.avatar, app.base, app.token);
  return <Press name="avatar" onPress={() => go(app.token ? 'server' : 'login')} label="账号">
    <View dataSet={nm('avatar-dot')}>
      {uri && !err
        ? <Image source={{ uri }} onError={() => setErr(true)} style={{ width: 29, height: 29, borderRadius: 50 }} />
        : <Text dataSet={nm('avatar-initial')}>{(app.username || 'M').slice(0, 1).toUpperCase()}</Text>}
    </View>
  </Press>;
}

function NavItem({ route, icon, label, active, labels, first, onPress }: { route: string; icon: string; label: string; active: boolean; labels: boolean; first?: boolean; onPress: () => void }) {
  return <Press name="nav-item" active={active} onPress={onPress} label={label} tvFirst={first} leftAnchor={first} style={labels ? undefined : { justifyContent: 'center' }}><Icon name={icon as any} size={18} color={active ? '#1ed760' : '#a2a2a2'} />{labels ? <Text dataSet={nm('nav-text')}>{label}</Text> : null}</Press>;
}

export function Screen({ route }: { route: NM2Route }) {
  switch (route.name) {
    case 'home': return <HomeScreen />; case 'explore': return <ExploreScreen />; case 'boards': return <BoardsScreen />; case 'podcast': return <PodcastScreen />;
    case 'mymusic': return <MyMusicScreen />; case 'library': return <LibraryScreen />; case 'search': return <SearchScreen />; case 'playlist': return <PlaylistScreen />;
    case 'artist': return <ArtistScreen />; case 'album': return <AlbumScreen />; case 'favorites': return <FavoritesScreen />; case 'recent': return <RecentScreen />;
    case 'queue': return <QueueScreen />; case 'comments': return <CommentsScreen />; case 'settings': return <SettingsScreen />; case 'allsettings': return <AllSettingsScreen />;
    case 'playback': return <PlaybackScreen />; case 'backup': return <BackupScreen />;
    case 'appearance': return <AppearanceScreen />; case 'server': return <ServerScreen />; case 'sources': return <SourcesScreen />; case 'login': return <AuthScreen />; case 'signup': return <AuthScreen signup />;
    case 'cloud': return <ServerLibraryScreen kind="cloud" />; case 'public': return <ServerLibraryScreen kind="public" />; case 'device': return <DeviceScreen />;
    case 'provider': return <ProviderScreen />; case 'providers': return <ProvidersScreen />; case 'downloads': return <DownloadsScreen />; case 'fx': return <FxScreen />;
    case 'import': return <ImportScreen />; case 'license': return <LicenseScreen />; case 'about': return <AboutScreen />; case 'manual': return <ManualScreen />; case 'cast': return <CastScreen />;
    case 'admin': return <AdminScreen url={route.params?.url} />;
    case 'player': return <PlayerView />; default: return <Page><Empty title="页面不存在" /></Page>;
  }
}

export function ModalHost() {
  const nav = useNM2Nav(); const p = usePlayer(); const song = nav.modal?.song || null; const fav = useFav(song);
  const type = nav.modal?.type; const close = nav.closeModal;
  const [pls, setPls] = useState<{ key: string; name: string; total: number; localId?: string }[]>([]);
  const songKey = `${song?.source || ''}:${song?.songmid || ''}`;
  useEffect(() => {
    if (type !== 'playlists') return;
    let dead = false;
    const build = () => {
      const local = library.all().filter(x => x.name !== '我喜欢的');
      const localNames = new Set(local.map(x => x.name));
      const snap = sync.cachedLists();
      const remote = ((snap?.userList || []) as { id?: string; name?: string; list?: unknown[] }[])
        .filter(u => u.name && !localNames.has(u.name));
      if (dead) return;
      setPls([
        ...local.map(x => ({ key: x.id, name: x.name, total: x.songs.length, localId: x.id })),
        ...remote.map(u => ({ key: `r-${u.name}`, name: u.name!, total: (u.list || []).length })),
      ]);
    };
    build();
    if (song && songKey) sync.fetchLists().then(() => build()).catch(() => {});
    return () => { dead = true; };
  }, [type, songKey]); // eslint-disable-line react-hooks/exhaustive-deps
  const download = async (s: SongItem) => { try { const r = await (isWebServerMode() ? webDownloadToServer([s]) : webDownloadLocal([s])); nav.notify(r.ok ? '已加入下载' : '下载失败'); } catch (e) { nav.notify((e as Error)?.message || '下载失败'); } close(); };
  const add = async (pl: { name: string; localId?: string }) => {
    if (!song) return;
    if (pl.localId) await playlistSync.addSongs(pl.localId, [song]);
    else await playlistSync.addToRemote(pl.name, [song]);
    nav.notify(`已加入「${pl.name}」`); close();
  };
  return <View dataSet={nm('modal-backdrop')}><View dataSet={nm('modal')}>
    <View dataSet={nm('modal-head')}><Text dataSet={nm('modal-title')}>{nav.modal?.title || (type === 'song' ? '歌曲操作' : type === 'quality' ? '播放音质' : type === 'speed' ? '播放设置' : type === 'sleep' ? '定时停止' : type === 'options' ? '播放设置' : type === 'playlists' ? '收藏到歌单' : '设置')}</Text><IconButton icon="close" label="关闭" onPress={close} tvFirst /></View>
    {type === 'song' && song ? <><View dataSet={nm('setting-row')}><View style={{ width: 48, height: 48, borderRadius: 10, overflow: 'hidden' }}><Artwork song={song} /></View><View dataSet={nm('setting-copy')}><Text dataSet={nm('setting-label')}>{song.name}</Text><Text dataSet={nm('setting-help')}>{song.singer}</Text></View></View>
      <ModalRow icon="play" title="立即播放" onPress={() => { p.playSong(song, p.queue.length ? p.queue : [song]); close(); }} /><ModalRow icon="next" title="下一首播放" onPress={() => { p.playNextUp(song); close(); nav.notify('已设为下一首'); }} />
      <ModalRow icon="add" title="添加到队列" onPress={() => { p.appendQueue([song]); close(); nav.notify('已加入队列'); }} /><ModalRow icon="heart" title={fav.faved ? '取消收藏' : '收藏到歌单'} onPress={() => { if (fav.faved) { void fav.toggle(); close(); nav.notify('已取消收藏'); } else nav.openModal({ type: 'playlists', song, title: '收藏到歌单' }); }} />
      <ModalRow icon="download" title="下载歌曲" onPress={() => download(song)} />
      <ModalRow icon="comments" title="查看评论" onPress={() => { close(); nav.go('comments', { song }); }} /><ModalRow icon="artist" title="搜索歌手" onPress={() => { close(); nav.go('search', { q: song.singer }); }} /></>
      : type === 'playlists' ? <>{song ? <ModalRow icon="heart" title="我喜欢的" sub={fav.faved ? '已收藏 · 点击取消' : '收藏到这里'} onPress={() => { fav.toggle(); close(); }} /> : null}
        {song ? pls.map(pl => <ModalRow key={pl.key} icon="music" title={pl.name} sub={`${pl.total} 首`} onPress={() => { void add(pl); }} />) : null}
        {song ? <ModalRow icon="add" title="创建新歌单并添加" onPress={() => { const title = `新歌单 ${library.all().length + 1}`; void playlistSync.create(title, [song]); nav.notify('已创建歌单'); close(); }} /> : <Empty title="歌单已就绪" sub="可使用播放全部、随机播放或下载" />}</>
      : type === 'quality' ? (['128k', '320k', 'flac'] as Quality[]).map(q => <ModalRow key={q} icon="wave" title={QUALITY_LABEL[q]} sub={settings.get().playQuality === q ? '当前音质' : ''} onPress={() => { settings.set('playQuality', q); nav.notify(`默认音质已设为 ${QUALITY_LABEL[q]}`); close(); }} />)
        : type === 'speed' ? <>{[0.75, 1, 1.25, 1.5, 2].map(v => <ModalRow key={v} icon="sliders" title={`${v}× 速度`} sub={p.speed === v ? '当前速度' : ''} onPress={() => { p.setSpeed(v); close(); }} />)}<ModalRow icon="settings" title="均衡器与音效" onPress={() => { close(); nav.go('fx'); }} /></>
          : type === 'sleep' ? <>{[15, 30, 45, 60].map(v => <ModalRow key={v} icon="moon" title={`${v} 分钟后停止`} onPress={() => { p.enableSleep(v); close(); nav.notify(`将在 ${v} 分钟后停止播放`); }} />)}<ModalRow icon="close" title="取消定时" onPress={() => { p.disableSleep(); close(); }} /></>
          : type === 'options' ? <>
              <ModalRow icon="volume" title="播放音质" sub={QUALITY_LABEL[settings.get().playQuality]} onPress={() => nav.openModal({ type: 'quality' })} />
              <ModalRow icon="sliders" title="播放速度" sub={`${p.speed}×`} onPress={() => nav.openModal({ type: 'speed' })} />
              <ModalRow icon="moon" title="定时停止" onPress={() => nav.openModal({ type: 'sleep' })} />
            </>
            : <Empty title="暂无可用操作" />}
  </View></View>;
}
function ModalRow({ icon, title, sub, onPress }: { icon: string; title: string; sub?: string; onPress: () => void }) {
  return <Press name="setting-row" onPress={onPress}><Icon name={icon as any} size={18} color="#b3b3b3" /><View dataSet={nm('setting-copy')}><Text dataSet={nm('setting-label')}>{title}</Text>{sub ? <Text dataSet={nm('setting-help')}>{sub}</Text> : null}</View><Icon name="chevronright" size={14} color="#737373" /></Press>;
}
function Artwork({ song }: { song: SongItem }) { return song.img ? <Image source={{ uri: song.img }} style={{ width: '100%', height: '100%' }} /> : <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><Icon name="music" size={22} color={GREEN} /></View>; }

export function HDAuthStandalone({ navigation }: any) {
  useEffect(() => { mountNM2Styles(); }, []);
  const [signup, setSignup] = useState(false);
  const stub: NM2Nav = {
    route: { name: signup ? 'signup' : 'login' }, canBack: true,
    go: name => { if (name === 'signup' || name === 'login') setSignup(name === 'signup'); else navigation.replace('Main'); },
    back: () => navigation.canGoBack() ? navigation.goBack() : navigation.replace('Main'), reset: () => navigation.replace('Main'),
    openPlayer: () => {}, closePlayer: () => {}, modal: null, openModal: () => {}, closeModal: () => {}, songMenu: () => {}, notify: message => { if (Platform.OS === 'web' && typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('nm2-notice', { detail: message })); },
  };
  return <NM2NavContext.Provider value={stub}><View dataSet={{ ...nm('shell'), layout: 'plain' }} style={{ paddingTop: TOP }}><AuthScreen signup={signup} /></View></NM2NavContext.Provider>;
}

export function HDBootScreen({ navigation }: any) {
  useEffect(() => { mountNM2Styles(); }, []);
  return <View dataSet={{ ...nm('shell'), layout: 'plain' }} style={{ paddingTop: TOP }}><Page>
    <View style={{ maxWidth: 760, width: '100%', alignSelf: 'center', paddingTop: 40 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 36 }}><Image source={brandMark} style={{ width: 42, height: 42, borderRadius: 12 }} /><Text dataSet={nm('brand-name')} style={{ fontSize: 24 }}>NextMusic</Text></View>
      <View style={{ height: 230, borderRadius: 28, overflow: 'hidden', marginBottom: 34 }}><Image source={artSky} resizeMode="cover" style={{ width: '100%', height: '100%' }} /></View>
      <Text dataSet={nm('boot-title')}>从好音乐开始</Text>
      <Text dataSet={nm('boot-sub')}>访客模式可直接浏览和播放；连接服务器后可同步收藏、歌单和云曲库。</Text>
      <View dataSet={nm('detail-actions')}><Button primary icon="play" title="访客模式 · 直接进入" tvFirst onPress={() => navigation.replace('Main')} /><Button icon="server" title="连接 / 登录服务器" onPress={() => navigation.navigate('AuthLogin')} /></View>
    </View>
  </Page></View>;
}




export function TVKeyBridge() {
  useEffect(() => {
    const sub = DeviceEventEmitter.addListener('onTVKey', (e: { action?: number; keyCode?: number }) => {
      if (e?.action === 0 && [23, 66, 160, 96].includes(e.keyCode || 0)) activateFocusedPress();
    });
    return () => sub.remove();
  }, []);
  return null;
}
