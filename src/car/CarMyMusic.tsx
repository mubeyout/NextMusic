// CarMyMusic.tsx —— 车机「我的音乐」页（1:1 对齐 CAR 原型 PAGES.mymusic）
// 歌单 = 4 个收藏快捷卡 + 我的歌单墙 + 收藏的歌手/专辑双栏｜歌手 / 专辑 / 已下载 各自成页
import React, { useEffect, useMemo, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { usePlayer } from '../state/PlayerProvider';
import { useNM2Nav } from '../hdnext/router';
import { useUserMusic } from '../hdnext/screens';
import { downloads, subscribeDownloads } from '../services/downloads';
import type { SongItem } from '../services/server';
import { CarArtistTile, CarPill, CarRail, CarRecCard, type CarCtx } from './cards';
import { CarCollectShortcut, CarSongCard, CarTextBtn } from './pagecards';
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
  const artistFavW = Math.floor((panelW - WALL.gap) / 2); // 收藏的歌手：面板内 2 列圆图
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
        <CarRail gap={WALL.gap} snap={wallW + WALL.gap}>
          {user.playlists.map(pl => (
            <CarRecCard key={pl.key} title={pl.name} meta={`${pl.total} 首 · 同步歌单`} img={pl.img}
              onPress={() => nav.go('playlist', { title: pl.name, songs: pl.songs, localId: (pl as { localId?: string }).localId, cover: pl.img })}
              ctx={ctx} width={wallW} />
          ))}
        </CarRail>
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
          <CarRail gap={WALL.gap} snap={artistFavW + WALL.gap} style={{ height: (panelCardW >= 190 ? 84 : 72) + 6 + 10 + Math.round(M.title * 1.4) }}>
            {artists.map(n => (
              <CarArtistTile key={n} name={n} uri={allSongs.find(s => s.singer === n)?.img} size={panelCardW >= 190 ? 84 : 72}
                onPress={() => nav.go('search', { q: n, mode: 'singer' })} ctx={ctx} width={artistFavW} />
            ))}
          </CarRail>
        </View>
        <View style={{ width: panelW }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: SECTION.h2Lh, marginBottom: PAGE.secMb }}>
            <Text style={{ color: c.text, fontSize: SECTION.h2Fs, lineHeight: SECTION.h2Lh, fontWeight: '600' }}>收藏的专辑</Text>
            <CarTextBtn label="更多" onPress={() => setTab('专辑')} style={{ marginLeft: 'auto' }} />
          </View>
          <CarRail gap={WALL.gap} snap={panelCardW + WALL.gap}>
            {albums.map(s => (
              <CarRecCard key={s.albumName} title={s.albumName || ''} meta={s.singer} img={s.img}
                onPress={() => nav.go('album', { id: s.albumId || s.albumName, name: s.albumName, img: s.img, singer: s.singer, source: s.source })}
                ctx={ctx} width={panelCardW} />
            ))}
          </CarRail>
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
        <CarRail gap={WALL.gap} snap={artistW + WALL.gap} style={{ marginTop: 13, height: 72 + 6 + 10 + Math.round(M.title * 1.4) }}>
          {artists.map(n => (
            <CarArtistTile key={n} name={n} uri={allSongs.find(s => s.singer === n)?.img} size={72}
              onPress={() => nav.go('search', { q: n, mode: 'singer' })} ctx={ctx} width={artistW} />
          ))}
        </CarRail>
      ) : tab === '专辑' ? (
        <CarRail gap={WALL.gap} snap={wallW + WALL.gap} style={{ marginTop: 13 }}>
          {albums.map(s => (
            <CarRecCard key={s.albumName} title={s.albumName || ''} meta={s.singer} img={s.img}
              onPress={() => nav.go('album', { id: s.albumId || s.albumName, name: s.albumName, img: s.img, singer: s.singer, source: s.source })}
              ctx={ctx} width={wallW} />
          ))}
        </CarRail>
      ) : (
        <>
          <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: SECTION.h2Lh, marginTop: 13, marginBottom: PAGE.secMb }}>
            <Text style={{ color: c.text, fontSize: SECTION.h2Fs, lineHeight: SECTION.h2Lh, fontWeight: '600' }}>已下载歌曲</Text>
            <Text style={{ color: c.text2, fontSize: SECTION.noteFs, marginLeft: 14 }}>{doneSongs.length} 首</Text>
            <CarTextBtn label="下载管理" onPress={() => nav.go('downloads')} style={{ marginLeft: 'auto' }} />
          </View>
          {doneSongs.length ? (
            <CarRail gap={WALL.gap} snap={wallW + WALL.gap}>
              {doneSongs.map((s, i) => (
                <CarSongCard key={`${s.source}:${s.songmid}:${i}`} title={s.name} sub={s.singer} art={s.img}
                  dur={s.interval}
                  current={current?.songmid === s.songmid && current?.source === s.source}
                  onPress={() => playSong(s, doneSongs)} onMore={() => nav.songMenu(s)} width={wallW} />
              ))}
            </CarRail>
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
