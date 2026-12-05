// CarExplore.tsx —— 车机探索页（1:1 对齐 CAR 原型 PAGES.explore）
// 推荐 = 热门主题（6 列主题卡）+ 本周精选（5 列歌卡）｜分类 = 热门主题 + 按场景听｜榜单 = 榜单画廊
import React, { useEffect, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { lxapi } from '../services/lxapi';
import { usePlayer } from '../state/PlayerProvider';
import { useNM2Nav } from '../hdnext/router';
import type { SongItem } from '../services/server';
import { CarPill, CarRail, type CarCtx } from './cards';
import { CarSceneCard, CarSongCard, CarTextBtn, CarThemeCard } from './pagecards';
import { CarBoardGallery } from './CarBoards';
import { carColors } from './carmetrics';
import { PAGE, SCENE, SECTION, THEME, WALL, wallCols, wallWidth } from './carpage';
// 1206：主题卡背景换为本地合成的暗色 duotone 底图（旧照片带歌词字/水印，且「电子」过亮像占位图）
import artWarm from '../assets/art/genre-pop.jpg';
import artPortrait from '../assets/art/genre-rock.jpg';
import artCity from '../assets/art/genre-electronic.jpg';
import artVinyl from '../assets/art/genre-hiphop.jpg';
import artSky from '../assets/art/genre-jazz.jpg';
import artNight from '../assets/art/genre-classical.jpg';

const TABS = ['推荐', '分类', '榜单'] as const;

const GENRES = [
  { cn: '流行', en: 'POP', kw: '流行 热门', art: artWarm },
  { cn: '摇滚', en: 'ROCK', kw: '摇滚', art: artPortrait },
  { cn: '电子', en: 'ELECTRONIC', kw: '电子 舞曲', art: artCity },
  { cn: '嘻哈', en: 'HIP-HOP', kw: '嘻哈 说唱', art: artVinyl },
  { cn: '爵士', en: 'JAZZ', kw: '爵士', art: artSky },
  { cn: '古典', en: 'CLASSICAL', kw: '古典 纯音乐', art: artNight },
];

const SCENES = [
  { cn: '通勤', icon: 'globe' as const, kw: '通勤 路上' },
  { cn: '学习', icon: 'music' as const, kw: '学习 专注' },
  { cn: '运动', icon: 'wave' as const, kw: '运动 燃脂' },
  { cn: '派对', icon: 'podcast' as const, kw: '派对 DJ' },
  { cn: '睡眠', icon: 'moon' as const, kw: '睡眠 助眠' },
  { cn: '旅行', icon: 'cloud' as const, kw: '旅行 出发' },
];

export function fmtDur(sec?: number): string {
  if (!sec || sec <= 0) return '0:00';
  const m = Math.floor(sec / 60), s = Math.floor(sec % 60);
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}

export function CarExplore({ ctx }: { ctx: CarCtx & { contentW: number } }) {
  const { M, contentW } = ctx; const c = carColors();
  const nav = useNM2Nav(); const { playSong, current } = usePlayer();
  const [tab, setTab] = useState<(typeof TABS)[number]>('推荐');
  const [weekly, setWeekly] = useState<SongItem[]>([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let dead = false;
    (async () => {
      try {
        const boards = await lxapi.leaderboardBoards('kg').catch(() => []);
        const top = boards.find(b => /500/i.test(b.name)) || boards[0];
        const list = top ? await lxapi.leaderboardList(top.bangid, 'kg').catch(() => []) : [];
        if (!dead) setWeekly(list.slice(0, 6));
      } catch { /* 保持空态 */ }
    })();
    return () => { dead = true; };
  }, []);

  const playKeyword = async (kw: string, label: string) => {
    if (busy) return; setBusy(true);
    try {
      const list = await lxapi.search(kw, 'kw', 1, 30);
      if (list.length) { playSong(list[0], list); nav.notify(`${label} · ${list.length} 首`); }
      else nav.notify('暂时没有拿到内容，请稍后重试');
    } catch { nav.notify('音源暂时不可用'); } finally { setBusy(false); }
  };

  const innerW = contentW - PAGE.padX * 2; // 页面左右内边距 2（原型 .page padding 0 2px）
  const themeW = wallWidth(innerW, THEME.cols, THEME.gap);
  const songCols = wallCols(innerW, WALL.min, WALL.gap);
  const songW = wallWidth(innerW, songCols, WALL.gap);
  const sceneW = wallWidth(innerW, SCENE.cols, SCENE.gap);

  const themes = (
    <>
      <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: SECTION.h2Lh, marginTop: PAGE.secMt, marginBottom: PAGE.secMb }}>
        <Text style={{ color: c.text, fontSize: SECTION.h2Fs, lineHeight: SECTION.h2Lh, fontWeight: '600' }}>热门主题</Text>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: THEME.gap }}>
        {GENRES.map(g => (
          <CarThemeCard key={g.cn} en={g.en} cn={g.cn} art={g.art} width={themeW} onPress={() => playKeyword(g.kw, g.cn)} />
        ))}
      </View>
    </>
  );

  const weeklySection = (
    <>
      <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: SECTION.h2Lh, marginTop: PAGE.secMt, marginBottom: PAGE.secMb }}>
        <Text style={{ color: c.text, fontSize: SECTION.h2Fs, lineHeight: SECTION.h2Lh, fontWeight: '600' }}>本周精选</Text>
        <CarTextBtn label="更多" onPress={() => nav.go('boards')} style={{ marginLeft: 'auto' }} />
      </View>
      {weekly.length ? (
        <CarRail gap={WALL.gap} snap={songW + WALL.gap}>
          {weekly.map((s, i) => (
            <CarSongCard key={`${s.source}:${s.songmid}:${i}`} title={s.name} sub={s.singer} art={s.img}
              dur={s.interval}
              current={current?.songmid === s.songmid && current?.source === s.source}
              onPress={() => playSong(s, weekly)} onMore={() => nav.songMenu(s)} width={songW} />
          ))}
        </CarRail>
      ) : (
        <View style={{ minHeight: 120, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: c.text2, fontSize: M.meta }}>精选加载中…</Text>
        </View>
      )}
    </>
  );

  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 2, paddingBottom: 28 }} showsVerticalScrollIndicator={false}>
      {/* 首行：推荐 / 分类 / 榜单（左对齐） */}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: M.pillGap, minHeight: M.pillH, marginBottom: PAGE.afterTabs }}>
        {TABS.map(t => (
          <CarPill key={t} label={t} on={tab === t} ctx={ctx} onPress={() => setTab(t)} />
        ))}
      </View>

      {tab === '推荐' ? <>
        {themes}
        {weeklySection}
      </> : tab === '分类' ? <>
        {themes}
        <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: SECTION.h2Lh, marginTop: PAGE.secMt, marginBottom: PAGE.secMb }}>
          <Text style={{ color: c.text, fontSize: SECTION.h2Fs, lineHeight: SECTION.h2Lh, fontWeight: '600' }}>按场景听</Text>
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: SCENE.gap }}>
          {SCENES.map(s => (
            <CarSceneCard key={s.cn} icon={s.icon} label={s.cn} width={sceneW} onPress={() => playKeyword(s.kw, s.cn)} />
          ))}
        </View>
      </> : <CarBoardGallery ctx={ctx} sourceSlot="inline" innerW={innerW} />}
    </ScrollView>
  );
}
