// HD 首页（0 重建，基线 NextMusic-HD-Web home-cards.js PAGES.home）
// 区块：intro(问候+全部/音乐/播客) → highlights(每日精选大卡 + 2×2 聆听选择)
//       → 为你推荐(歌单墙) → 推荐歌曲(横条) → 我的歌单 / 最近播放 双栏
// 数据层复用：usePlayer / useApp / library / recent / sync / lxapi，不跑 mock。
import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Image, ActivityIndicator, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '../theme/Icon';
import { C, H  } from './hdtokens';
import { HDTouch } from './HDTouch';
import { HDGrid } from './HDGrid';
import { usePlayer } from '../state/PlayerProvider';
import { useApp } from '../state/AppState';
import { library, type LocalPlaylist } from '../state/library';
import { getRecents } from '../state/recent';
import { sync, lxToApp, type UserListsSnapshot } from '../services/sync';
import { lxapi } from '../services/lxapi';
import type { SongListMeta, SongItem } from '../services/server';
import { toast } from '../components/Dialog';
import { hdNav } from './hdnav';
import { cacheStale, cacheSet } from './hdcache';
import { FW, SP } from '../theme/tokens';
import type { ImageSourcePropType } from 'react-native';
import { FocusBridge } from './HDMain';

import artWarm from '../assets/art/warm.jpg';
import artVinyl from '../assets/art/vinyl.jpg';
import artPortrait from '../assets/art/portrait.jpg';
import artNight from '../assets/art/night.jpg';
import artSky from '../assets/art/sky.jpg';

const IS_WEB = Platform.OS === 'web';

export function HDHome({ onGotoSearch }: { onGotoSearch?: () => void }) {
  const insets = useSafeAreaInsets();
  const { playSong } = usePlayer();
  const { connected, token } = useApp();

  const [localPls, setLocalPls] = useState<LocalPlaylist[]>([]);
  const [snap, setSnap] = useState<UserListsSnapshot | null>(null);
  const [recents, setRecents] = useState<SongItem[]>([]);
  const [dailyBusy, setDailyBusy] = useState(false);

  // 推荐歌单（五源聚合，缓存秒出 + 后台刷新）
  const [recPls, setRecPls] = useState<SongListMeta[]>(() => cacheStale<SongListMeta[]>('home.recPls') || []);
  const [recFail, setRecFail] = useState(false);
  // 推荐歌曲（热榜前 6），空则整块隐藏对齐 Web
  const [recSongs, setRecSongs] = useState<SongItem[]>([]);
  const [homeTab, setHomeTab] = useState<'全部' | '音乐' | '播客'>('全部');

  const loadRec = () => {
    setRecFail(false);
    lxapi.songListAuto('', '5', 1, 18).then(r => {
      setRecPls(r.list);
      cacheSet('home.recPls', r.list);
    }).catch(() => setRecFail(true));
  };
  useEffect(() => { loadRec(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const loadRecSongs = async () => {
    try {
      const bs = await lxapi.leaderboardBoards('kg');
      const top = bs.find(b => /500/i.test(b.name)) || bs[0];
      const list = top ? await lxapi.leaderboardList(top.bangid, 'kg').catch(() => [] as SongItem[]) : [];
      if (list.length) setRecSongs(list.slice(0, 6));
    } catch { /* 空态隐藏 */ }
  };
  useEffect(() => { loadRecSongs(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const refresh = () => {
    setLocalPls(library.all());
    setRecents(getRecents().slice(0, 20));
    if (token) sync.fetchLists().then(setSnap).catch(() => {});
  };
  useEffect(refresh, [connected]); // eslint-disable-line react-hooks/exhaustive-deps

  const syncPls = snap?.userList || [];
  const playlists = [
    ...localPls.filter(p => p.name !== '我喜欢的').map(p => ({ key: p.id, localId: p.id, name: p.name, count: p.songs.length, img: p.cover || p.songs[0]?.img, songs: p.songs as SongItem[] })),
    ...syncPls.filter(u => !new Set(localPls.map((p: { name: string }) => p.name)).has(u.name)).map(u => {
      const songs = (u.list || []).map(lxToApp);
      return { key: u.id, localId: undefined as string | undefined, name: u.name, count: songs.length, img: songs[0]?.img, songs };
    }),
  ];

  const openPl = (pl: typeof playlists[number]) => {
    hdNav()?.navigate('PlaylistDetail', pl.localId
      ? { localId: pl.localId, title: pl.name, songs: pl.songs }
      : { title: pl.name, songs: pl.songs, meta: `${pl.count} 首 · 同步歌单`, plKey: pl.key });
  };

  const playDaily = async () => {
    if (dailyBusy) return;
    setDailyBusy(true);
    try {
      const bs = await lxapi.leaderboardBoards('kg');
      const top = bs.find(b => /500/i.test(b.name)) || bs[0];
      const list = top ? await lxapi.leaderboardList(top.bangid, 'kg').catch(() => [] as SongItem[]) : [];
      if (list.length) { playSong(list[0], list.slice(0, 30)); toast(`每日精选 · ${Math.min(30, list.length)} 首`); }
      else toast('榜单获取失败,稍后重试');
    } finally { setDailyBusy(false); }
  };

  const playRadar = () => {
    if (!recents.length) { toast('还没有播放记录,先去探索几首吧'); onGotoSearch?.(); return; }
    const shuffled = [...recents].sort(() => Math.random() - 0.5).slice(0, 30);
    playSong(shuffled[0], shuffled);
    toast(`私人雷达 · ${shuffled.length} 首`);
  };

  const playMood = async (kw: string, label: string) => {
    if (dailyBusy) return;
    setDailyBusy(true);
    try {
      const list = (await lxapi.search(kw, 'kw', 1, 30).catch(() => [] as SongItem[])).slice(0, 30);
      if (list.length) { playSong(list[0], list); toast(`${label} · ${list.length} 首`); }
      else toast('内容获取失败,稍后重试');
    } finally { setDailyBusy(false); }
  };

  const openRecPl = async (pl: SongListMeta) => {
    try {
      const r = await lxapi.songListDetail(pl.id, 1, pl.source || 'wy');
      const songs = r.list || [];
      if (!songs.length) { toast('歌单内容获取失败'); return; }
      hdNav()?.navigate('PlaylistDetail', { title: pl.name, songs, meta: `${pl.total || songs.length} 首 · ${pl.author || '推荐歌单'}` });
    } catch { toast('歌单内容获取失败'); }
  };

  const localFavCount = localPls.find(p => p.name === '我喜欢的')?.songs.length ?? 0;
  const favCount = snap && snap.loveList ? snap.loveList.length : localFavCount;
  const hour = new Date().getHours();
  const greet = hour < 6 ? '夜深了' : hour < 12 ? '早上好' : hour < 18 ? '下午好' : '晚上好';

  const picks: { title: string; sub: string; img?: string; fallback: ImageSourcePropType; onPress: () => void }[] = [
    { title: '私人雷达', sub: '发现新的喜欢', fallback: artWarm, onPress: playRadar },
    { title: '我的收藏', sub: `${favCount} 首心动`, img: localPls.find(p => p.name === '我喜欢的')?.songs[0]?.img, fallback: artVinyl, onPress: () => hdNav()?.navigate('PlaylistDetail', { localId: 'loves', title: '我喜欢的' }) },
    { title: '华语经典', sub: '熟悉的好声音', fallback: artPortrait, onPress: () => playMood('华语经典 金曲', '华语经典') },
    { title: '最近播放', sub: `${recents.length} 首收听记录`, img: recents[0]?.img, fallback: artNight, onPress: () => recents.length ? hdNav()?.navigate('PlaylistDetail', { title: '最近播放', songs: recents, meta: `${recents.length} 首` }) : toast('还没有播放记录,先去探索几首吧') },
  ];

  return (
    <ScrollView
      style={st.screen}
      contentContainerStyle={{ paddingTop: Math.max(Math.min(insets.top, 16), 14), paddingHorizontal: IS_WEB ? 42 : 31.5, paddingBottom: 28, gap: SP.section }}
      showsVerticalScrollIndicator={false}
    >
      {/* intro：问候(大字+副标) + 全部/音乐/播客 pill(独立行;HD 档 small-brand 标记 Web CSS 隐藏,不渲染) */}
      {/* [1129#5 布局对齐] intro 数值 css/2(TV 物理=web px): h1 26px/副标 12px/pill 36px 胶囊 14px——hd.css home-filters */}
      <View style={{ gap: 5, marginBottom: 8 }}>
        <View style={{ gap: 1.5 }}>
          <Text style={{ color: C.text, fontSize: IS_WEB ? 26 : 13, fontWeight: '600', letterSpacing: -0.4 }}>{greet}</Text>
          <Text style={{ color: C.text2, fontSize: IS_WEB ? 12 : 6, marginTop: 3 }}>从熟悉的旋律，开始今天</Text>
        </View>
        <View style={{ flexDirection: 'row', gap: 4 }}>
          {(['全部', '音乐', '播客'] as const).map(t => (
            <HDTouch key={t} style={{ paddingHorizontal: 9, height: IS_WEB ? 36 : 18, borderRadius: 999, backgroundColor: homeTab === t ? C.brand : C.surface, alignItems: 'center', justifyContent: 'center' }}
              focusStyle={{ borderWidth: 2, borderColor: C.brand, borderRadius: 999 }}
              onPress={() => { if (t === '播客') { hdNav()?.navigate('Tabs' as never) || hdNav()?.navigate('PodcastTab' as never); return; } setHomeTab(t); }}>
              <Text style={{ color: homeTab === t ? '#111214' : C.text2, fontSize: IS_WEB ? 14 : 7, fontWeight: homeTab === t ? '600' : '500' }}>{t}</Text>
            </HDTouch>
          ))}
        </View>
      </View>

      {/* [1129#8 1:1 web pgHome('全部') body] mix-grid(2)→常听常新→quick-grid(3×2)→最近播放 rail→我的歌单墙;数值 css/2(TV density2 → 物理px=web px) */}
      <View style={{ flexDirection: 'row', gap: IS_WEB ? 18 : 9 }}>
        <MixCard title="私人雷达" sub="根据你的收听偏好推荐" fallback={artWarm} onPress={playRadar} />
        <MixCard title="夜深人静" sub="放慢节奏，听见好音乐" fallback={artNight} onPress={() => playMood('夜深人静', '夜深人静')} />
      </View>
      <WebSection title="常听常新" note="喜欢的音乐，一触即达" />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: IS_WEB ? 12 : 6, rowGap: IS_WEB ? 12 : 6 }}>
        <QuickCard title="每日精选" fallback={artSky} busy={dailyBusy} onPress={playDaily} />
        <QuickCard title="我的收藏" fallback={artVinyl} onPress={() => hdNav()?.navigate('PlaylistDetail', { localId: 'loves', title: '我喜欢的' })} />
        <QuickCard title="私人雷达" fallback={artWarm} onPress={playRadar} />
        <QuickCard title="夜深人静" fallback={artNight} onPress={() => playMood('夜深人静', '夜深人静')} />
        <QuickCard title="华语经典" fallback={artPortrait} onPress={() => playMood('华语经典 金曲', '华语经典')} />
        <QuickCard title="最近播放" fallback={artNight} onPress={() => recents.length ? hdNav()?.navigate('PlaylistDetail', { title: '最近播放', songs: recents, meta: `${recents.length} 首` }) : toast('还没有播放记录')} />
      </View>

      {/* [1129#8 1:1 web productSection('最近播放')+productRecents] 3 列 rail css/2 */}
      <WebSection title="最近播放" more="全部记录" onMore={() => recents.length ? hdNav()?.navigate('PlaylistDetail', { title: '最近播放', songs: recents, meta: `${recents.length} 首` }) : undefined} />
      {recents.length ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: IS_WEB ? 12 : 6, rowGap: IS_WEB ? 12 : 6 }}>
          {recents.slice(0, 6).map((s, i) => <RecentTrack key={s.source + '_' + s.songmid + '_' + i} s={s} onPress={() => playSong(s, recents)} />)}
        </View>
      ) : (
        <Text style={{ color: C.text3, fontSize: IS_WEB ? 13 : 6.5, marginTop: IS_WEB ? 4 : 2 }}>还没有播放记录 · 听过的音乐会在这里等你</Text>
      )}

      {/* [1129#8 1:1 web productSection('我的歌单')+productWall] 素卡 4 列墙 css/2 */}
      <WebSection title="我的歌单" more="查看全部" onMore={() => hdNav()?.navigate('MyLibrary' as never)} />
      <HDGrid min={IS_WEB ? 184 : 138} gap={IS_WEB ? 13 : 6.5} maxCols={4}>
        <MyPlCard heart name="我喜欢的" count={favCount} img={localPls.find(p => p.name === '我喜欢的')?.songs[0]?.img} onPress={() => hdNav()?.navigate('PlaylistDetail', { localId: 'loves', title: '我喜欢的' })} />
        {playlists.slice(0, 3).map(pl => <MyPlCard key={pl.key} name={pl.name} count={pl.count} img={pl.img} onPress={() => openPl(pl)} />)}
      </HDGrid>

      <FocusBridge active />
    </ScrollView>
  );
}

// ===== [1129#8 1:1 web pgHome('全部')] 首页 body 同构组件(数值 css/2:TV density2 物理 px=web px) =====
// web .product-section: margin 25/16 · h2 23·650 · note 13 #888 · text-btn 更多(minH36 r9 14px)
function WebSection({ title, note, more, onMore }: { title: string; note?: string; more?: string; onMore?: () => void }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: IS_WEB ? 12 : 6, marginTop: IS_WEB ? 25 : 12.5, marginBottom: IS_WEB ? 16 : 8 }}>
      <Text style={{ color: C.text, fontSize: IS_WEB ? 23 : 11.5, fontWeight: '600' }}>{title}</Text>
      {note ? <Text style={{ color: '#888888', fontSize: IS_WEB ? 13 : 6.5 }}>{note}</Text> : null}
      {more && onMore ? (
        <>
          <View style={{ flex: 1 }} />
          <HDTouch style={{ minHeight: IS_WEB ? 36 : 18, paddingHorizontal: IS_WEB ? 12 : 6, borderRadius: IS_WEB ? 9 : 4.5, alignItems: 'center', justifyContent: 'center' }} focusStyle={{ borderWidth: 2, borderColor: C.brand, borderRadius: IS_WEB ? 9 : 4.5 }} onPress={onMore}>
            <Text style={{ color: C.text2, fontSize: IS_WEB ? 14 : 7 }}>{more} ›</Text>
          </HDTouch>
        </>
      ) : null}
    </View>
  );
}

// web .mix-card: 高190 r14 封面铺满+遮罩;mix-open pad25 底对齐 gap7;kicker 11·550 bg#00000030;h3 22;feature-play 52 圆 右20/底24
function MixCard({ title, sub, img, fallback, onPress, onPlay }: { title: string; sub: string; img?: string; fallback: ImageSourcePropType; onPress: () => void; onPlay?: () => void }) {
  return (
    <HDTouch activeOpacity={0.92} onPress={onPress} zoom={1.01}
      focusStyle={{ borderWidth: 2, borderColor: C.brand, borderRadius: IS_WEB ? 14 : 7 }}
      style={{ flex: 1, height: IS_WEB ? 190 : 95, borderRadius: IS_WEB ? 14 : 7, overflow: 'hidden', backgroundColor: '#232323' }}>
      <Image source={img ? { uri: img } : fallback} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} resizeMode="cover" />
      <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(10,10,12,.35)' }} />
      <View style={{ position: 'absolute', left: IS_WEB ? 25 : 12.5, bottom: IS_WEB ? 25 : 12.5, right: IS_WEB ? 84 : 42, gap: IS_WEB ? 7 : 3.5 }}>
        <View style={{ alignSelf: 'flex-start', backgroundColor: 'rgba(0,0,0,.19)', borderWidth: 1, borderColor: 'rgba(255,255,255,.23)', borderRadius: IS_WEB ? 5 : 2.5, paddingHorizontal: IS_WEB ? 8 : 4, paddingVertical: IS_WEB ? 5 : 2.5 }}>
          <Text style={{ color: '#FFFFFF', fontSize: IS_WEB ? 11 : 5.5, fontWeight: '500', letterSpacing: 1 }}>NEXTMUSIC SELECT</Text>
        </View>
        <Text style={{ color: '#FFFFFF', fontSize: IS_WEB ? 22 : 11, fontWeight: '600' }}>{title}</Text>
        <Text style={{ color: 'rgba(255,255,255,.9)', fontSize: IS_WEB ? 13 : 6.5 }}>{sub}</Text>
      </View>
      {onPlay ? (
        <HDTouch activeOpacity={0.9} onPress={onPlay}
          focusStyle={{ borderWidth: 2, borderColor: '#FFFFFF', borderRadius: 999 }}
          style={{ position: 'absolute', right: IS_WEB ? 20 : 10, bottom: IS_WEB ? 24 : 12, width: IS_WEB ? 52 : 26, height: IS_WEB ? 52 : 26, borderRadius: 999, backgroundColor: C.brand, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="play" size={IS_WEB ? 20 : 10} color={C.onBrand} />
        </HDTouch>
      ) : null}
    </HDTouch>
  );
}

// web .quick-card: bg#202020 r10 minH76 封面76×76 标题 18·600 flex1
function QuickCard({ title, img, fallback, onPress, busy }: { title: string; img?: string; fallback: ImageSourcePropType; onPress: () => void; busy?: boolean }) {
  return (
    <HDTouch activeOpacity={0.92} onPress={onPress} zoom={1.01}
      focusStyle={{ borderWidth: 2, borderColor: C.brand, borderRadius: IS_WEB ? 10 : 5 }}
      style={{ flexBasis: '31.8%', minHeight: IS_WEB ? 76 : 38, borderRadius: IS_WEB ? 10 : 5, backgroundColor: '#202020', flexDirection: 'row', alignItems: 'center', gap: IS_WEB ? 16 : 8, overflow: 'hidden' }}>
      <Image source={img ? { uri: img } : fallback} style={{ width: IS_WEB ? 76 : 38, height: IS_WEB ? 76 : 38, flexShrink: 0 }} resizeMode="cover" />
      {busy ? <ActivityIndicator size="small" color={C.brand} /> : <Text style={{ color: C.text, fontSize: IS_WEB ? 18 : 9, fontWeight: '600', flex: 1 }} numberOfLines={1}>{title}</Text>}
    </HDTouch>
  );
}

// web .recent-track: bg#1a1a1a pad10 r10 封面52 r7 b16·550 span13 #999 mt5
function RecentTrack({ s, onPress }: { s: SongItem; onPress: () => void }) {
  return (
    <HDTouch activeOpacity={0.95} onPress={onPress} zoom={1.01}
      focusStyle={{ borderWidth: 2, borderColor: C.brand, borderRadius: IS_WEB ? 10 : 5 }}
      style={{ flexBasis: '31.8%', flexDirection: 'row', alignItems: 'center', gap: IS_WEB ? 13 : 6.5, padding: IS_WEB ? 10 : 5, borderRadius: IS_WEB ? 10 : 5, backgroundColor: '#1A1A1A' }}>
      {s.img ? (
        <Image source={{ uri: s.img }} style={{ width: IS_WEB ? 52 : 26, height: IS_WEB ? 52 : 26, borderRadius: IS_WEB ? 7 : 3.5 }} resizeMode="cover" />
      ) : (
        <View style={{ width: IS_WEB ? 52 : 26, height: IS_WEB ? 52 : 26, borderRadius: IS_WEB ? 7 : 3.5, backgroundColor: C.elev, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="music" size={IS_WEB ? 20 : 10} color={C.text3} />
        </View>
      )}
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={{ color: C.text, fontSize: IS_WEB ? 16 : 8, fontWeight: '500' }} numberOfLines={1}>{s.name}</Text>
        <Text style={{ color: '#999999', fontSize: IS_WEB ? 13 : 6.5, marginTop: IS_WEB ? 5 : 2.5 }} numberOfLines={1}>{s.singer}</Text>
      </View>
    </HDTouch>
  );
}

// web product-wall 素卡(我喜欢的+本地歌单): cv aspect1 r10 nm15·550 mt13 padH8 ar12 mt6
function MyPlCard({ name, count, img, heart, onPress }: { name: string; count: number; img?: string; heart?: boolean; onPress: () => void }) {
  return (
    <HDTouch activeOpacity={0.95} onPress={onPress} zoom={1.01}
      focusStyle={{ borderWidth: 2, borderColor: C.brand, borderRadius: IS_WEB ? 10 : 5 }}
      style={{ flex: 1, borderRadius: IS_WEB ? 10 : 5, backgroundColor: 'transparent', paddingBottom: IS_WEB ? 10 : 5 }}>
      <View style={{ width: '100%', aspectRatio: 1, borderRadius: IS_WEB ? 10 : 5, overflow: 'hidden', backgroundColor: C.elev, alignItems: 'center', justifyContent: 'center' }}>
        {img ? <Image source={{ uri: img }} style={{ width: '100%', height: '100%' }} resizeMode="cover" /> : <Icon name="music" size={IS_WEB ? 20 : 10} color={C.text3} />}
      </View>
      <Text style={{ color: C.text, fontSize: IS_WEB ? 15 : 7.5, fontWeight: '500', marginTop: IS_WEB ? 13 : 6.5, paddingHorizontal: IS_WEB ? 8 : 4 }} numberOfLines={1}>{heart ? '♥ ' : ''}{name}</Text>
      <Text style={{ color: C.text3, fontSize: IS_WEB ? 12 : 6, marginTop: IS_WEB ? 6 : 3, paddingHorizontal: IS_WEB ? 8 : 4 }} numberOfLines={1}>{count} 首</Text>
    </HDTouch>
  );
}

// [1129 对齐 Web quick-card] 四色 tint:web nth-child 1-4 的 --quick-tint(#343c2f/#47303b/#3f354d/#293d47)
const PICK_TINTS = ['#343c2f', '#47303b', '#3f354d', '#293d47'];
function ListeningPick({ pick, tone }: { pick: { title: string; sub: string; img?: string; fallback: ImageSourcePropType; onPress: () => void }; tone?: number }) {
  return (
    <HDTouch activeOpacity={0.92} onPress={pick.onPress} zoom={1.01}
      focusStyle={{ borderWidth: 2, borderColor: C.brand, borderRadius: 15 }}
      style={{ flex: 1, flexDirection: 'row', alignItems: 'center', paddingLeft: IS_WEB ? 18 : 13.5, paddingRight: IS_WEB ? 16 : 12, paddingVertical: IS_WEB ? 17 : 12.75, borderRadius: 15, backgroundColor: PICK_TINTS[tone ?? 0] || C.surface, borderWidth: 1, borderColor: 'rgba(255,255,255,.05)' }}>
      <View style={{ flex: 1, minWidth: 0, gap: IS_WEB ? 8 : 6 }}>
        <Text style={{ color: C.text, fontSize: IS_WEB ? 15 : 11.25, fontWeight: '600' }} numberOfLines={1}>{pick.title}</Text>
        <Text style={{ color: C.text3, fontSize: IS_WEB ? 12 : 9 }} numberOfLines={1}>{pick.sub}</Text>
      </View>
      <View style={{ width: IS_WEB ? 58 : 43.5, height: IS_WEB ? 58 : 43.5, borderRadius: 10, overflow: 'hidden', backgroundColor: C.elev, alignItems: 'center', justifyContent: 'center' }}>
        {pick.img ? <Image source={{ uri: pick.img }} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
          : <Image source={pick.fallback} style={{ width: '100%', height: '100%' }} resizeMode="cover" />}
      </View>
    </HDTouch>
  );
}

// [1129#7 1:1 web product-wall .card(HD 素卡)] 透明底/无边框/cv aspect1 radius10/nm 14px·550/ar 11px——css/2
function RecommendCard({ pl, onOpen }: { pl: SongListMeta; onOpen: () => void; onPlay?: () => void }) {
  return (
    <HDTouch activeOpacity={0.95} onPress={onOpen} zoom={1.01}
      focusStyle={{ borderWidth: 2, borderColor: C.brand, borderRadius: 10 }}
      style={{ flex: 1, borderRadius: 10, backgroundColor: 'transparent', paddingBottom: IS_WEB ? 8 : 4 }}>
      <View style={{ width: '100%', aspectRatio: 1, borderRadius: IS_WEB ? 10 : 5, overflow: 'hidden', backgroundColor: C.elev, alignItems: 'center', justifyContent: 'center' }}>
        {pl.img ? <Image source={{ uri: pl.img }} style={{ width: '100%', height: '100%' }} resizeMode="cover" /> : <Icon name="music" size={20} color={C.text3} />}
      </View>
      <Text style={{ color: C.text, fontSize: IS_WEB ? 15 : 7.5, fontWeight: '500', marginTop: IS_WEB ? 13 : 6.5, paddingHorizontal: IS_WEB ? 8 : 4 }} numberOfLines={1}>{pl.name}</Text>
      <Text style={{ color: C.text3, fontSize: IS_WEB ? 12 : 6, marginTop: IS_WEB ? 6 : 3, paddingHorizontal: IS_WEB ? 8 : 4 }} numberOfLines={1}>{pl.author || pl.source || '推荐歌单'}{pl.total ? ` · ${pl.total} 首` : ''}</Text>
    </HDTouch>
  );
}

function MiniPlaylist({ img, name, count, heart, onPress }: { img?: string; name: string; count: number; heart?: boolean; onPress: () => void }) {
  return (
    <HDTouch activeOpacity={0.95} onPress={onPress} zoom={1.02}
      focusStyle={{ borderWidth: 2, borderColor: C.brand, borderRadius: 15 }}
      style={{ flex: 1, borderRadius: 15, backgroundColor: C.surface, borderWidth: 1, borderColor: 'rgba(255,255,255,.05)', overflow: 'hidden' }}>
      <View style={{ position: 'relative', height: IS_WEB ? 79 : 59.25, backgroundColor: C.elev, alignItems: 'center', justifyContent: 'center' }}>
        {img ? <Image source={{ uri: img }} style={{ width: '100%', height: '100%' }} resizeMode="cover" /> : <Icon name="music" size={20} color={C.text3} />}
        {heart ? <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,.25)' }}><Icon name="heart" size={IS_WEB ? 22 : 16.5} color="#FFFFFF" active /></View> : null}
      </View>
      <View style={{ paddingLeft: IS_WEB ? 13 : 9.75, paddingRight: IS_WEB ? 13 : 9.75, paddingTop: IS_WEB ? 11 : 8.25, paddingBottom: IS_WEB ? 13 : 9.75, gap: 6 }}>
        <Text style={{ color: C.text, fontSize: IS_WEB ? 14 : 10.5, fontWeight: '600' }} numberOfLines={1}>{name}</Text>
        <Text style={{ color: C.text2, fontSize: IS_WEB ? 12 : 9 }} numberOfLines={1}>{count} 首歌曲</Text>
      </View>
    </HDTouch>
  );
}

function SongCard({ s, onPress }: { s: SongItem; onPress: () => void }) {
  return (
    <HDTouch activeOpacity={0.95} onPress={onPress} zoom={1.02}
      focusStyle={{ borderWidth: 2, borderColor: C.brand, borderRadius: 12 }}
      style={{ flex: 1, borderRadius: 15, backgroundColor: C.surface, borderWidth: 1, borderColor: 'rgba(255,255,255,.05)', padding: 6, paddingBottom: 8 }}>
      <View style={{ position: 'relative' }}>
        <View style={{ width: '100%', aspectRatio: 1.08, borderRadius: 0, overflow: 'hidden', backgroundColor: C.elev, alignItems: 'center', justifyContent: 'center' }}>
          {s.img ? <Image source={{ uri: s.img }} style={{ width: '100%', height: '100%' }} resizeMode="cover" /> : <Icon name="music" size={22} color={C.text3} />}
        </View>
        {s.interval ? <Text style={{ position: 'absolute', right: 5, top: 5, color: '#FFFFFF', fontSize: H.font.xs, fontVariant: ['tabular-nums'], backgroundColor: 'rgba(0,0,0,.55)', borderRadius: 5, paddingHorizontal: 5, paddingVertical: 2 }}>{s.interval}</Text> : null}
      </View>
      <Text style={{ color: C.text, fontSize: IS_WEB ? 14 : 10.5, fontWeight: '600', marginTop: 8 }} numberOfLines={1}>{s.name}</Text>
      <Text style={{ color: C.text3, fontSize: IS_WEB ? 12 : 9, marginTop: 4 }} numberOfLines={1}>{s.singer}</Text>
    </HDTouch>
  );
}

function SongEntry({ s, onPress }: { s: SongItem; onPress: () => void }) {
  return (
    <HDTouch activeOpacity={0.9} onPress={onPress}
      focusStyle={{ borderWidth: 2, borderColor: C.brand, borderRadius: 12 }}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: IS_WEB ? 44 : 33, padding: IS_WEB ? 8 : 6, borderRadius: 12, backgroundColor: C.surface, borderWidth: 1, borderColor: 'rgba(255,255,255,.05)' }}>
      <View style={{ width: IS_WEB ? 40 : 30, height: IS_WEB ? 40 : 30, borderRadius: 6, overflow: 'hidden', backgroundColor: C.elev, alignItems: 'center', justifyContent: 'center' }}>
        {s.img ? <Image source={{ uri: s.img }} style={{ width: '100%', height: '100%' }} resizeMode="cover" /> : <Icon name="music" size={12} color={C.text3} />}
      </View>
      <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
        <Text style={{ color: C.text, fontSize: IS_WEB ? 14 : 10.5, fontWeight: '600' }} numberOfLines={1}>{s.name}</Text>
        <Text style={{ color: C.text2, fontSize: IS_WEB ? 12 : 9 }} numberOfLines={1}>{s.singer}</Text>
      </View>
      {s.interval ? <Text style={{ color: C.text3, fontSize: H.font.sm, fontVariant: ['tabular-nums'], minWidth: 34, textAlign: 'right' }}>{s.interval}</Text> : null}
    </HDTouch>
  );
}

function Section({ title, hint, more, onMore, children }: { title: string; hint?: string; more?: string; onMore?: () => void; children: React.ReactNode }) {
  return (
    <View style={{ gap: SP.lg }}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: SP.sm }}>
        <Text style={st.secTitle}>{title}</Text>
        {hint ? <Text style={st.secHint}>{hint}</Text> : null}
        <View style={{ flex: 1 }} />
        {more ? <HDTouch style={{ paddingVertical: 2, paddingHorizontal: 5 }} focusStyle={{ borderWidth: 2, borderColor: C.brand, borderRadius: 8 }} onPress={onMore}><Text style={st.secMore}>{more} ›</Text></HDTouch> : null}
      </View>
      {children}
    </View>
  );
}

const st = StyleSheet.create({
  retryBtn: { marginTop: 10, borderRadius: 999, paddingHorizontal: 20, height: 30, backgroundColor: C.elev, borderWidth: StyleSheet.hairlineWidth, borderColor: C.border, alignItems: 'center', justifyContent: 'center' },
  retryText: { color: C.text2, fontSize: H.font.sm },
  screen: { flex: 1, backgroundColor: C.bg },
  secTitle: { color: C.text, fontSize: IS_WEB ? 22 : H.font.xl, fontWeight: FW.bold, letterSpacing: -0.5 },
  secHint: { color: C.text3, fontSize: H.font.xs },
  secMore: { color: C.brand, fontSize: H.font.sm },
  empty: { height: 64, borderRadius: H.radius.card, backgroundColor: C.surface, alignItems: 'center', justifyContent: 'center', gap: SP.md, flexDirection: 'row', paddingHorizontal: 14 },
  emptyText: { color: C.text3, fontSize: H.font.sm },
});
