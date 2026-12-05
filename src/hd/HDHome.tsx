// HD 首页（0 重建，基线 NextMusic-HD-Web home-cards.js PAGES.home）
// 区块：intro(问候+全部/音乐/播客) → highlights(每日精选大卡 + 2×2 聆听选择)
//       → 为你推荐(歌单墙) → 推荐歌曲(横条) → 我的歌单 / 最近播放 双栏
// 数据层复用：usePlayer / useApp / library / recent / sync / lxapi，不跑 mock。
import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Image, ActivityIndicator, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '../theme/Icon';
import { C, H  } from './hdtokens';
import { hdFs } from './hdstyle';
import { HDTouch } from './HDTouch';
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

  // [1206 HD对齐] Web 推荐歌曲恒有数据(服务端)；TV 直连单源 kg 易失败 → 多源兜底 kg→kw→mg + 缓存，全空才隐藏区块
  const loadRecSongs = async () => {
    const hit = cacheStale<SongItem[]>('home.recSongs');
    if (hit?.length) { setRecSongs(hit); return; }
    for (const src of ['kg', 'kw', 'mg'] as const) {
      try {
        const bs = await lxapi.leaderboardBoards(src);
        const top = bs.find(b => /500/i.test(b.name)) || bs[0];
        const list = top ? await lxapi.leaderboardList(top.bangid, src).catch(() => [] as SongItem[]) : [];
        if (list.length) {
          const v = list.slice(0, 6);
          setRecSongs(v);
          cacheSet('home.recSongs', v);
          return;
        }
      } catch { /* 试下一个源 */ }
    }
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
      {/* [1129#5 布局对齐] 尺寸 css/2(TV 物理=web px)；小字号走 hdFs：web 用 css 原值，原生抬到 H 档位(下限 xs=9dp，电视可读) */}
      <View style={{ gap: 5, marginBottom: 8 }}>
        <View style={{ gap: 1.5 }}>
          <Text style={{ color: C.text, fontSize: hdFs(26), fontWeight: '600', letterSpacing: -0.4 }}>{greet}</Text>
          <Text style={{ color: C.text2, fontSize: hdFs(12), marginTop: 3 }}>从熟悉的旋律，开始今天</Text>
        </View>
        <View style={{ flexDirection: 'row', gap: 4 }}>
          {(['全部', '音乐', '播客'] as const).map(t => (
            <HDTouch key={t} style={{ paddingHorizontal: IS_WEB ? 9 : 8, height: IS_WEB ? 36 : 27, borderRadius: 999, backgroundColor: homeTab === t ? C.brand : C.surface, alignItems: 'center', justifyContent: 'center' }}
              focusStyle={{ borderWidth: 2, borderColor: C.brand, borderRadius: 999 }}
              onPress={() => { if (t === '播客') { hdNav()?.navigate('Tabs' as never) || hdNav()?.navigate('PodcastTab' as never); return; } setHomeTab(t); }}>
              <Text style={{ color: homeTab === t ? '#111214' : C.text2, fontSize: hdFs(14), fontWeight: homeTab === t ? '600' : '500' }}>{t}</Text>
            </HDTouch>
          ))}
        </View>
      </View>

      {/* [1129#9 1:1 web daily-feature] 高216/r17/kicker11/h2 36·600 ls-.055/p14/遮罩 90°渐变——css/2 */}
      <View style={{ flexDirection: 'row', gap: IS_WEB ? 16 : 6 }}>
        <HDTouch activeOpacity={0.92} onPress={playDaily} zoom={1.01}
          focusStyle={{ borderWidth: 2, borderColor: C.brand, borderRadius: 8.5 }}
          style={{ flex: 1.45, height: IS_WEB ? 216 : 124, borderRadius: IS_WEB ? 17 : 8.5, overflow: 'hidden', backgroundColor: '#063e45', borderWidth: 1, borderColor: 'rgba(219,231,217,.08)' }}>
          {recPls[0]?.img ? <Image source={{ uri: recPls[0].img }} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} resizeMode="cover" /> : <Image source={artSky} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} resizeMode="cover" />}
          <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(9,37,29,.80)' }} />
          <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, paddingTop: IS_WEB ? 25 : 14, paddingLeft: IS_WEB ? 28 : 16, paddingBottom: IS_WEB ? 62 : 36 }}>
            <Text style={{ color: '#D8E7DE', fontSize: hdFs(11), letterSpacing: 1 }}>{dailyBusy ? '正在准备今天的音乐…' : '每天更新 · 好音乐精选'}</Text>
            <Text style={{ color: '#FFFFFF', fontSize: hdFs(36), fontWeight: '600', letterSpacing: -1, marginTop: IS_WEB ? 10 : 5 }}>每日精选</Text>
            <Text style={{ color: '#E2E9E3', fontSize: hdFs(14), marginTop: 4 }}>让好音乐，成为今天的好心情。</Text>
          </View>
          {/* [1129#9] web daily-play: 底25左28 minH34 r20 pad0/16 字11·650 bg=brand(绿) */}
          <View style={{ position: 'absolute', left: IS_WEB ? 28 : 16, bottom: IS_WEB ? 25 : 14, flexDirection: 'row', alignItems: 'center', gap: IS_WEB ? 7 : 5, height: IS_WEB ? 34 : 25, paddingHorizontal: IS_WEB ? 16 : 11, borderRadius: 999, backgroundColor: C.brand }}>
            {dailyBusy ? <ActivityIndicator size="small" color={C.onBrand} /> : <Icon name="play" size={IS_WEB ? 13 : 9.5} active color={C.onBrand} />}
            <Text style={{ color: C.onBrand, fontSize: hdFs(11), fontWeight: '600' }}>播放精选</Text>
          </View>
        </HDTouch>
        {/* [1129#9] web listening-picks grid 2 列 gap12 css/2 */}
        <View style={{ flex: 1, gap: IS_WEB ? 14 : 6 }}>
          <View style={{ flex: 1, flexDirection: 'row', gap: IS_WEB ? 14 : 6 }}>
            <ListeningPick pick={picks[0]} tone={0} />
            <ListeningPick pick={picks[1]} tone={1} />
          </View>
          <View style={{ flex: 1, flexDirection: 'row', gap: IS_WEB ? 14 : 6 }}>
            <ListeningPick pick={picks[2]} tone={2} />
            <ListeningPick pick={picks[3]} tone={3} />
          </View>
        </View>
      </View>

      {/* 为你推荐：歌单墙 */}
      <Section title="为你推荐" more="更多" onMore={() => onGotoSearch?.()}>
        {/* [1206 HD对齐] Web #pg-home 卡墙 = product-wall flex nowrap 单行横滑 rail，卡固定宽 --card-min(184css→TV 138)；折行网格改 rail */}
        {recPls.length ? (
          <ScrollView focusable={false} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: IS_WEB ? 14 : 10.5, paddingRight: 26 }}>
            {recPls.map(pl => (
              <View key={pl.source + '_' + pl.id} style={{ width: IS_WEB ? 184 : 138 }}>
                <RecommendCard pl={pl} onOpen={() => openRecPl(pl)} onPlay={() => openRecPl(pl)} />
              </View>
            ))}
          </ScrollView>
        ) : (
          <View style={st.empty}>
            <Text style={st.emptyText}>{recFail ? '推荐歌单加载失败 · 音源无响应' : '推荐歌单加载中…'}</Text>
            {recFail ? <HDTouch style={st.retryBtn} focusStyle={{ borderWidth: 2, borderColor: C.brand, borderRadius: 999 }} onPress={loadRec}><Text style={st.retryText}>重试</Text></HDTouch> : null}
          </View>
        )}
      </Section>

      {/* 推荐歌曲:rail-x 窄卡墙(对齐 Web recommend-songs:封面 100% 宽 aspect1.08 贴边,时长右上,下歌名/歌手) */}
      {recSongs.length ? (
        <Section title="推荐歌曲" more="更多" onMore={() => onGotoSearch?.()}>
          <ScrollView focusable={false} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: IS_WEB ? 14 : 10.5, paddingRight: 26 }}>
            {recSongs.map((s, i) => <View key={s.source + '_' + s.songmid + '_' + i} style={{ width: IS_WEB ? 184 : 138 }}><SongCard s={s} onPress={() => playSong(s, recSongs)} /></View>)}
          </ScrollView>
        </Section>
      ) : null}

      {/* 我的歌单 / 最近播放 双栏 */}
      <View style={{ flexDirection: 'row', gap: IS_WEB ? 28 : 21, marginTop: IS_WEB ? 12 : 9 }}>
        <View style={{ flex: 3, gap: SP.lg }}>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: SP.sm }}>
            <Text style={st.secTitle}>我的歌单</Text>
            <View style={{ flex: 1 }} />
            <HDTouch style={{ paddingVertical: 2, paddingHorizontal: 5 }} focusStyle={{ borderWidth: 2, borderColor: C.brand, borderRadius: 8 }} onPress={() => hdNav()?.navigate('MyLibrary' as never)}><Text style={st.secMore}>查看全部 ›</Text></HDTouch>
          </View>
          <View style={{ flexDirection: 'row', gap: IS_WEB ? 12 : 9 }}>
            <MiniPlaylist heart name="我喜欢的" count={favCount} img={localPls.find(p => p.name === '我喜欢的')?.songs[0]?.img} onPress={() => hdNav()?.navigate('PlaylistDetail', { localId: 'loves', title: '我喜欢的' })} />
            {playlists.slice(0, 3).map(pl => <MiniPlaylist key={pl.key} name={pl.name} count={pl.count} img={pl.img} onPress={() => openPl(pl)} />)}
          </View>
        </View>
        <View style={{ flex: 3, gap: SP.lg }}>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: SP.sm }}>
            <Text style={st.secTitle}>最近播放</Text>
            <View style={{ flex: 1 }} />
            <HDTouch style={{ paddingVertical: 2, paddingHorizontal: 5 }} focusStyle={{ borderWidth: 2, borderColor: C.brand, borderRadius: 8 }} onPress={() => recents.length && hdNav()?.navigate('PlaylistDetail', { title: '最近播放', songs: recents, meta: `${recents.length} 首` })}><Text style={st.secMore}>全部记录 ›</Text></HDTouch>
          </View>
          {recents.length ? (
            <View style={{ gap: 4 }}>
              {recents.slice(0, 3).map((s, i) => <SongEntry key={s.source + '_' + s.songmid + '_' + i} s={s} onPress={() => playSong(s, recents)} />)}
            </View>
          ) : (
            <View style={{ minHeight: IS_WEB ? 110 : 82.5, borderRadius: 15, backgroundColor: C.surface, borderWidth: 1, borderColor: 'rgba(255,255,255,.05)', alignItems: 'center', justifyContent: 'center', gap: 6, paddingHorizontal: 14 }}>
              <Icon name="music" size={20} color={C.text3} />
              <Text style={{ color: C.text, fontSize: IS_WEB ? 15 : 11.25, fontWeight: '600' }}>从一首喜欢的歌开始</Text>
              <Text style={{ color: C.text3, fontSize: IS_WEB ? 12 : 9 }}>听过的音乐，会在这里等你</Text>
            </View>
          )}
        </View>
      </View>

      <FocusBridge active />
    </ScrollView>
  );
}

// [1129 对齐 Web quick-card] 四色 tint:web nth-child 1-4 的 --quick-tint(#343c2f/#47303b/#3f354d/#293d47)
const PICK_TINTS = ['#343c2f', '#47303b', '#3f354d', '#293d47'];
// [1129#9 1:1 web listening-pick] b15·600/small10 #ffffffc4/封面58 r10——尺寸 css/2；字号走 hdFs(原生 22.5/18px)，原生封面 38dp
function ListeningPick({ pick, tone }: { pick: { title: string; sub: string; img?: string; fallback: ImageSourcePropType; onPress: () => void }; tone?: number }) {
  return (
    <HDTouch activeOpacity={0.92} onPress={pick.onPress} zoom={1.01}
      focusStyle={{ borderWidth: 2, borderColor: C.brand, borderRadius: 7.5 }}
      style={{ flex: 1, flexDirection: 'row', alignItems: 'center', paddingLeft: IS_WEB ? 18 : 9, paddingRight: IS_WEB ? 16 : 8, paddingVertical: IS_WEB ? 17 : 8.5, borderRadius: 7.5, backgroundColor: PICK_TINTS[tone ?? 0] || C.surface, borderWidth: 1, borderColor: 'rgba(255,255,255,.05)' }}>
      <View style={{ flex: 1, minWidth: 0, gap: IS_WEB ? 8 : 5 }}>
        <Text style={{ color: C.text, fontSize: hdFs(15), fontWeight: '600' }} numberOfLines={1}>{pick.title}</Text>
        <Text style={{ color: 'rgba(255,255,255,.77)', fontSize: hdFs(10) }} numberOfLines={1}>{pick.sub}</Text>
      </View>
      <View style={{ width: IS_WEB ? 58 : 38, height: IS_WEB ? 58 : 38, borderRadius: IS_WEB ? 10 : 6.5, overflow: 'hidden', backgroundColor: C.elev, alignItems: 'center', justifyContent: 'center' }}>
        {pick.img ? <Image source={{ uri: pick.img }} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
          : <Image source={pick.fallback} style={{ width: '100%', height: '100%' }} resizeMode="cover" />}
      </View>
    </HDTouch>
  );
}

// [1129#7 1:1 web product-wall .card(HD 素卡)] 透明底/无边框/cv aspect1 radius10/nm 14px·550/ar 11px——尺寸 css/2；字号走 hdFs(原生 21/18px)
function RecommendCard({ pl, onOpen }: { pl: SongListMeta; onOpen: () => void; onPlay?: () => void }) {
  return (
    <HDTouch activeOpacity={0.95} onPress={onOpen} zoom={1.01}
      focusStyle={{ borderWidth: 2, borderColor: C.brand, borderRadius: 10 }}
      style={{ flex: 1, borderRadius: 10, backgroundColor: 'transparent', paddingBottom: IS_WEB ? 8 : 4 }}>
      <View style={{ width: '100%', aspectRatio: 1, borderRadius: IS_WEB ? 10 : 5, overflow: 'hidden', backgroundColor: C.elev, alignItems: 'center', justifyContent: 'center' }}>
        {pl.img ? <Image source={{ uri: pl.img }} style={{ width: '100%', height: '100%' }} resizeMode="cover" /> : <Icon name="music" size={20} color={C.text3} />}
      </View>
      <Text style={{ color: C.text, fontSize: hdFs(14), fontWeight: '500', marginTop: IS_WEB ? 10 : 6, paddingHorizontal: IS_WEB ? 8 : 4 }} numberOfLines={1}>{pl.name}</Text>
      <Text style={{ color: C.text3, fontSize: hdFs(11), marginTop: IS_WEB ? 6 : 4, paddingHorizontal: IS_WEB ? 8 : 4 }} numberOfLines={1}>{pl.author || pl.source || '推荐歌单'}{pl.total ? ` · ${pl.total} 首` : ''}</Text>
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
