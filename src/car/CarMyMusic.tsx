// CarMyMusic.tsx —— 车机「我的音乐」页（1:1 对齐 CAR 原型 PAGES.mymusic）
// 歌单 = 4 个收藏快捷卡 + 我的歌单墙 + 收藏的歌手/专辑双栏｜歌手 / 专辑 / 已下载 各自成页
import React, { useEffect, useMemo, useState } from 'react';
import { Image, ScrollView, Text, View } from 'react-native';
import { Icon } from '../theme/Icon';
import { usePlayer } from '../state/PlayerProvider';
import { useNM2Nav } from '../hdnext/router';
import { useUserMusic } from '../hdnext/screens';
import { downloads, subscribeDownloads } from '../services/downloads';
import type { SongItem } from '../services/server';
import { CarPill, CarRecCard, type CarCtx } from './cards';
import { CarCollectShortcut, CarSongCard, CarTextBtn } from './pagecards';
import { CarTouch } from './CarTouch';
import { carColors } from './carmetrics';
import { PAGE, SECTION, SHORTCUT, WALL, wallCols, wallWidth } from './carpage';
import { fmtDur } from './CarExplore';

const TABS = ['歌单', '歌手', '专辑', '已下载'] as const;

export function CarMyMusic({ ctx }: { ctx: CarCtx & { contentW: number } }) {
  const { M, contentW } = ctx; const c = carColors();
  const nav = useNM2Nav(); const { playSong, current } = usePlayer();
  const user = useUserMusic();
  const [tab, setTab] = useState<(typeof TABS)[number]>('歌单');
  const [dlTick, setDlTick] = useState(0);

  useEffect(() => subscribeDownloads(() => setDlTick(t => t + 1)), []);

  const allSongs = useMemo(
    () => [...user.favorites, ...user.recents, ...user.playlists.flatMap(p => p.songs)],
    [user.favorites, user.recents, user.playlists],
  );
  const artists = useMemo(
    () => [...new Set(allSongs.map(s => s.singer).filter(Boolean))].slice(0, 12),
    [allSongs],
  );
  const albums = useMemo(() => {
    const m = new Map<string, SongItem>();
    allSongs.forEach(s => { if (s.albumName && !m.has(s.albumName)) m.set(s.albumName, s); });
    return [...m.values()].slice(0, 12);
  }, [allSongs]);

  const innerW = contentW - PAGE.padX * 2;
  const wallColsN = wallCols(innerW, WALL.min, WALL.gap);
  const wallW = wallWidth(innerW, wallColsN, WALL.gap);
  const panelW = Math.floor((innerW - 18) / 2);
  const panelCols = wallCols(panelW, WALL.min, WALL.gap);
  const panelCardW = wallWidth(panelW, panelCols, WALL.gap);
  const artistCols = 6;
  const artistW = wallWidth(innerW, artistCols, WALL.gap);

  const shortcuts = [
    { title: '我喜欢的', sub: `${user.favorites.length} 首歌曲`, icon: 'heart' as const, heart: true, to: 'favorites' },
    { title: '最近播放', sub: `${user.recents.length} 首记录`, icon: 'history' as const, to: 'recent' },
    { title: '本地音乐', sub: '本机曲库', icon: 'library' as const, to: 'device' },
    { title: '媒体库', sub: '云曲库与第三方', icon: 'cloud' as const, to: 'library' },
  ];

  const playlistSection = (
    <>
      {/* 我的歌单 */}
      <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: SECTION.h2Lh, marginTop: PAGE.secMt, marginBottom: PAGE.secMb }}>
        <Text style={{ color: c.text, fontSize: SECTION.h2Fs, lineHeight: SECTION.h2Lh, fontWeight: '600' }}>我的歌单</Text>
        <Text style={{ color: c.text2, fontSize: SECTION.noteFs, marginLeft: 14 }}>{user.playlists.length} 个</Text>
        <CarTextBtn label="导入歌单" icon="add" onPress={() => nav.go('import')} style={{ marginLeft: 'auto' }} />
      </View>
      {user.playlists.length ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: WALL.gap }}>
          {user.playlists.slice(0, 10).map(pl => (
            <CarRecCard key={pl.key} title={pl.name} meta={`${pl.total} 首 · 同步歌单`} img={pl.img}
              onPress={() => nav.go('playlist', { title: pl.name, songs: pl.songs, localId: (pl as { localId?: string }).localId, cover: pl.img })}
              ctx={ctx} width={wallW} />
          ))}
        </View>
      ) : (
        <View style={{ minHeight: 120, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: c.text2, fontSize: M.meta }}>创建你的第一张歌单，收藏和导入的音乐会出现在这里</Text>
        </View>
      )}

      {/* 收藏的歌手 / 收藏的专辑（双栏） */}
      <View style={{ flexDirection: 'row', gap: 18, marginTop: 16 }}>
        <View style={{ width: panelW }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: SECTION.h2Lh, marginBottom: PAGE.secMb }}>
            <Text style={{ color: c.text, fontSize: SECTION.h2Fs, lineHeight: SECTION.h2Lh, fontWeight: '600' }}>收藏的歌手</Text>
            <CarTextBtn label="更多" onPress={() => setTab('歌手')} style={{ marginLeft: 'auto' }} />
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: WALL.gap }}>
            {artists.slice(0, 4).map((n, i) => (
              <CarRecCard key={n} title={n} meta="已收藏歌手" img={allSongs.find(s => s.singer === n)?.img}
                onPress={() => nav.go('search', { q: n, mode: 'singer' })} ctx={ctx} width={panelCardW} />
            ))}
          </View>
        </View>
        <View style={{ width: panelW }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: SECTION.h2Lh, marginBottom: PAGE.secMb }}>
            <Text style={{ color: c.text, fontSize: SECTION.h2Fs, lineHeight: SECTION.h2Lh, fontWeight: '600' }}>收藏的专辑</Text>
            <CarTextBtn label="更多" onPress={() => setTab('专辑')} style={{ marginLeft: 'auto' }} />
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: WALL.gap }}>
            {albums.slice(0, 4).map(s => (
              <CarRecCard key={s.albumName} title={s.albumName || ''} meta={s.singer} img={s.img}
                onPress={() => nav.go('album', { id: s.albumId || s.albumName, name: s.albumName, img: s.img, singer: s.singer, source: s.source })}
                ctx={ctx} width={panelCardW} />
            ))}
          </View>
        </View>
      </View>
    </>
  );

  const done = downloads.all();
  const doneSongs = done.map(d => d.song).filter(Boolean);

  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 2, paddingBottom: 28 }} showsVerticalScrollIndicator={false}>
      {/* 首行：歌单 / 歌手 / 专辑 / 已下载（左对齐） */}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: M.pillGap, minHeight: M.pillH, marginBottom: 13 }}>
        {TABS.map(t => (
          <CarPill key={t} label={t} on={tab === t} ctx={ctx} onPress={() => setTab(t)} />
        ))}
      </View>

      {tab === '歌单' ? <>
        {/* 收藏快捷卡 */}
        <View style={{ flexDirection: 'row', gap: SHORTCUT.gap }}>
          {shortcuts.map(q => (
            <CarCollectShortcut key={q.title} icon={q.icon} title={q.title} sub={q.sub} heart={q.heart}
              onPress={() => nav.go(q.to)} width={Math.floor((innerW - SHORTCUT.gap * 3) / 4)} />
          ))}
        </View>
        {playlistSection}
      </> : tab === '歌手' ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: WALL.gap, marginTop: 13 }}>
          {artists.map((n, i) => (
            <View key={n} style={{ width: artistW }}>
              <CarTouchCircle uri={allSongs.find(s => s.singer === n)?.img} label={n} onPress={() => nav.go('search', { q: n, mode: 'singer' })} />
              <Text style={{ color: c.text, fontSize: M.title, fontWeight: '600', marginTop: 10 }} numberOfLines={1}>{n}</Text>
            </View>
          ))}
        </View>
      ) : tab === '专辑' ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: WALL.gap, marginTop: 13 }}>
          {albums.map(s => (
            <CarRecCard key={s.albumName} title={s.albumName || ''} meta={s.singer} img={s.img}
              onPress={() => nav.go('album', { id: s.albumId || s.albumName, name: s.albumName, img: s.img, singer: s.singer, source: s.source })}
              ctx={ctx} width={wallW} />
          ))}
        </View>
      ) : (
        <>
          <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: SECTION.h2Lh, marginTop: 13, marginBottom: PAGE.secMb }}>
            <Text style={{ color: c.text, fontSize: SECTION.h2Fs, lineHeight: SECTION.h2Lh, fontWeight: '600' }}>已下载歌曲</Text>
            <Text style={{ color: c.text2, fontSize: SECTION.noteFs, marginLeft: 14 }}>{doneSongs.length} 首</Text>
            <CarTextBtn label="下载管理" onPress={() => nav.go('downloads')} style={{ marginLeft: 'auto' }} />
          </View>
          {doneSongs.length ? (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: WALL.gap }}>
              {doneSongs.map((s, i) => (
                <CarSongCard key={`${s.source}:${s.songmid}:${i}`} title={s.name} sub={s.singer} art={s.img}
                  dur={s.interval}
                  current={current?.songmid === s.songmid && current?.source === s.source}
                  onPress={() => playSong(s, doneSongs)} onMore={() => nav.songMenu(s)} width={wallW} />
              ))}
            </View>
          ) : (
            <View style={{ minHeight: 120, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: c.text2, fontSize: M.meta }}>暂无已下载歌曲，去榜单或歌单里下载几首吧</Text>
            </View>
          )}
        </>
      )}
    </ScrollView>
  );
}

/** 歌手圆图（原型 .artist-tile：64 圆图 + 名称） */
function CarTouchCircle({ uri, label, onPress }: { uri?: string | null; label: string; onPress: () => void }) {
  const c = carColors();
  return (
    <CarTouch onPress={onPress} accessibilityLabel={label}>
      {uri ? (
        <Image source={{ uri }} style={{ width: 64, height: 64, borderRadius: 32 }} resizeMode="cover" />
      ) : (
        <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: c.surface2, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="artist" size={26} color={c.text3} />
        </View>
      )}
    </CarTouch>
  );
}
