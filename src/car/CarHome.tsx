// CarHome.tsx —— 车机首页（1:1 对齐 CAR 原型 car.js PAGES.home + car.css）
// 结构：筛选胶囊+一句话 → highlights(每日精选大卡 + 我喜欢的/私人雷达 快捷卡) → 为你推荐墙 → 最近播放续播格 → 我的歌单墙
import React, { useEffect, useState } from 'react';
import { Image, ScrollView, Text, View } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { Icon } from '../theme/Icon';
import { lxapi } from '../services/lxapi';
import { usePlayer } from '../state/PlayerProvider';
import { useNM2Nav } from '../hdnext/router';
import { useUserMusic } from '../hdnext/screens';
import { sourceShort } from '../hdnext/ui';
import type { SongItem, SongListMeta } from '../services/server';
import { CarArt, CarPill, CarRecCard, CarResumeItem, CarSectionHead, CarShortcut, type CarCtx } from './cards';
import { carColors } from './carmetrics';
import { CarTouch } from './CarTouch';
import dusk from '../assets/art/listening-dusk.jpg';

const TABS = ['全部', '音乐', '播客'] as const;

/** 每日精选大卡（原型 .car-daily：图 + 左向渐变 + 文案 + 右下播放钮） */
function DailyCard({ img, busy, onOpen, onPlay, ctx }: { img?: string; busy?: boolean; onOpen: () => void; onPlay: () => void; ctx: CarCtx }) {
  const { M } = ctx; const c = carColors();
  return (
    <View style={{ flex: M.hlCols[0], height: M.dailyH, borderRadius: M.dailyRadius, overflow: 'hidden', backgroundColor: '#19302b' }}>
      <Image source={img ? { uri: img } : dusk} style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} resizeMode="cover" />
      <LinearGradient colors={['#102923ed', '#0a1b2670', '#122a2a22']} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} />
      <CarTouch onPress={onOpen} style={{ flex: 1, justifyContent: 'center', paddingLeft: M.dailyPadL, paddingRight: M.dailyPadR, gap: 10 }}>
        <Text style={{ color: '#d0e3dc', fontSize: M.dailySpanFs }}>每日精选</Text>
        <Text style={{ color: '#ffffff', fontSize: M.dailyH2Fs, fontWeight: '700', letterSpacing: -1, lineHeight: Math.round(M.dailyH2Fs * 1.3) }}>下一程，好音乐</Text>
        <Text style={{ color: '#d0e3dc', fontSize: M.dailyPFs }}>{busy ? '正在准备…' : '为你选好的熟悉旋律'}</Text>
      </CarTouch>
      <CarTouch onPress={onPlay} style={{
        position: 'absolute', right: M.dailyPlayR, bottom: M.dailyPlayB, width: M.dailyPlay, height: M.dailyPlay, borderRadius: M.dailyPlay / 2,
        backgroundColor: c.brand, alignItems: 'center', justifyContent: 'center',
      }}>
        <Icon name="play" size={28} color={c.on} />
      </CarTouch>
    </View>
  );
}

export function CarHome({ ctx }: { ctx: CarCtx & { contentW: number } }) {
  const { M, contentW } = ctx; const c = carColors();
  const nav = useNM2Nav(); const { playSong } = usePlayer();
  const user = useUserMusic();
  const [tab, setTab] = useState<(typeof TABS)[number]>('全部');
  const [pls, setPls] = useState<SongListMeta[]>([]);
  const [songs, setSongs] = useState<SongItem[]>([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let dead = false;
    (async () => {
      try {
        const [lists, boards] = await Promise.all([
          lxapi.songListAuto('', '5', 1, 18).catch(() => ({ list: [] as SongListMeta[] })),
          lxapi.leaderboardBoards('kg').catch(() => []),
        ]);
        if (dead) return;
        setPls(lists?.list || []);
        const top = boards.find(b => /500/i.test(b.name)) || boards[0];
        const list = top ? await lxapi.leaderboardList(top.bangid, 'kg').catch(() => []) : [];
        if (!dead) setSongs(list.slice(0, 30));
      } catch { /* 推荐失败保持空态 */ }
    })();
    return () => { dead = true; };
  }, []);

  const playKeyword = async (kw: string, label: string) => {
    if (busy) return; setBusy(true);
    try {
      const list = await lxapi.search(kw, 'kw', 1, 30);
      if (list.length) { playSong(list[0], list); nav.notify(`${label} · ${list.length} 首`); } else nav.notify('暂时没有拿到内容，请稍后重试');
    } catch { nav.notify('音源暂时不可用'); } finally { setBusy(false); }
  };
  const playDaily = () => {
    if (songs.length) { playSong(songs[0], songs); nav.notify(`每日精选 · ${songs.length} 首`); return; }
    void playKeyword('每日推荐 热门歌曲', '每日精选');
  };
  const playRadar = () => {
    if (user.recents.length) { playSong(user.recents[0], [...user.recents].sort(() => Math.random() - 0.5)); nav.notify('私人雷达 · 最近播放随机'); return; }
    void playKeyword('私人雷达 推荐', '私人雷达');
  };

  // 卡片墙列数：原型 repeat(auto-fill,minmax(min(100%,cardMin),1fr))
  const cols = Math.max(1, Math.floor((contentW + M.gap) / (M.cardMin + M.gap)));
  const cardW = Math.floor((contentW - M.gap * (cols - 1)) / cols);
  const resumeCols = M.resumeCols;
  const resumeW = Math.floor((contentW - M.gap * (resumeCols - 1)) / resumeCols);

  const openPl = (pl: SongListMeta) => nav.go('playlist', { title: pl.name, remoteId: pl.id, source: pl.source || 'wy', cover: pl.img, meta: `${pl.total || ''} 首 · ${sourceShort(pl.source)}` });
  const playPl = (pl: SongListMeta) => { void playKeyword(pl.name, pl.name); };

  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 28 }} showsVerticalScrollIndicator={false}>
      {/* 筛选胶囊 + 右侧一句话（原型 .visual-home-intro） */}
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 56, marginBottom: 20, gap: 20 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: M.pillGap }}>
          {TABS.map(t => (
            <CarPill key={t} label={t} on={tab === t} ctx={ctx} onPress={() => { if (t === '播客') nav.go('podcast'); else setTab(t); }} />
          ))}
        </View>
        {M.shortcutColumn ? null : <Text style={{ color: c.text3, fontSize: 18 }}>让喜欢的音乐，陪你这一程</Text>}
      </View>

      {/* highlights：每日精选 1.7 + 两个快捷卡 */}
      <View style={{ flexDirection: 'row', gap: M.gap }}>
        <DailyCard img={pls[1]?.img} busy={busy} onOpen={playDaily} onPlay={playDaily} ctx={ctx} />
        <CarShortcut icon="heart" tint="heart" title="我喜欢的" sub={`${user.favorites.length} 首收藏`} onPress={() => nav.go('favorites')} ctx={ctx} style={{ flex: M.hlCols[1] }} />
        <CarShortcut icon="wave" title="私人雷达" sub="发现新的喜欢" onPress={playRadar} ctx={ctx} style={{ flex: M.hlCols[2] }} />
      </View>

      {/* 为你推荐 */}
      <CarSectionHead title="为你推荐" more="发现更多" onMore={() => nav.go('explore')} ctx={ctx} />
      {pls.length ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: M.gap }}>
          {pls.slice(0, 8).map(pl => (
            <CarRecCard key={`${pl.source}:${pl.id}`} title={pl.name} meta={pl.total ? `${pl.total} 首 · ${sourceShort(pl.source)}` : sourceShort(pl.source)} img={pl.img}
              onPress={() => openPl(pl)} onPlay={() => playPl(pl)} ctx={ctx} width={cardW} />
          ))}
        </View>
      ) : (
        <View style={{ paddingVertical: 26, alignItems: 'center', gap: 10 }}>
          <Text style={{ color: c.text2, fontSize: M.meta }}>正在为你挑选音乐…</Text>
        </View>
      )}

      {/* 最近播放（续播格 3 列） */}
      <CarSectionHead title="最近播放" more="查看全部" onMore={() => nav.go('recent')} ctx={ctx} />
      {user.recents.length ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: M.gap }}>
          {user.recents.slice(0, 6).map((s, i) => (
            <CarResumeItem key={`${s.source}:${s.songmid}:${i}`} title={s.name} sub={s.singer} img={s.img} onPress={() => playSong(s, user.recents)} ctx={ctx} width={resumeW} />
          ))}
        </View>
      ) : (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16, paddingHorizontal: 22, minHeight: 90, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, borderRadius: 18 }}>
          <Icon name="history" size={26} color={c.text3} />
          <Text style={{ flex: 1, color: c.text2, fontSize: 18, lineHeight: 29 }}>听过的音乐会留在这里，随时接着听。</Text>
          <CarTouch onPress={playDaily} style={{ minHeight: M.btnMinH, paddingHorizontal: 22, borderRadius: M.btnRadius, backgroundColor: c.brand, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ color: c.on, fontSize: M.btnFs, fontWeight: '700' }}>开始听歌</Text>
          </CarTouch>
        </View>
      )}

      {/* 我的歌单 */}
      <CarSectionHead title="我的歌单" more="查看全部" onMore={() => nav.go('mymusic')} ctx={ctx} />
      {user.playlists.length ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: M.gap }}>
          {user.playlists.slice(0, 8).map(pl => (
            <CarRecCard key={pl.key} title={pl.name} meta={`${pl.total} 首歌曲`} img={pl.img}
              onPress={() => nav.go('playlist', { title: pl.name, songs: pl.songs, localId: (pl as { localId?: string }).localId, cover: pl.img })}
              onPlay={() => { if (pl.songs.length) playSong(pl.songs[0], pl.songs); }} ctx={ctx} width={cardW} />
          ))}
        </View>
      ) : (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16, paddingHorizontal: 22, minHeight: 90, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, borderRadius: 18 }}>
          <CarArt style={{ width: 56, height: 56 }} radius={12} icon={24} />
          <Text style={{ flex: 1, color: c.text2, fontSize: 18, lineHeight: 29 }}>创建你的第一张歌单，收藏和导入的音乐会出现在这里。</Text>
          <CarTouch onPress={() => nav.go('import')} style={{ minHeight: M.btnMinH, paddingHorizontal: 22, borderRadius: M.btnRadius, backgroundColor: c.surface2, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ color: c.text, fontSize: M.btnFs, fontWeight: '600' }}>导入歌单</Text>
          </CarTouch>
        </View>
      )}
    </ScrollView>
  );
}
