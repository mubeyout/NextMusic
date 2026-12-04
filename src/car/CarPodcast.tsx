// CarPodcast.tsx —— 车机播客页（1:1 对齐 CAR 原型 PAGES.podcast）
// 结构：频道胶囊（右对齐首行）→ 当前频道分区头 + 4 张播客卡 → 继续发现（下一频道）+ 4 张卡
import React, { useEffect, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { lxapi } from '../services/lxapi';
import { usePlayer } from '../state/PlayerProvider';
import type { SongItem } from '../services/server';
import { CarPill, type CarCtx } from './cards';
import { CarPodcastCard } from './pagecards';
import { carColors } from './carmetrics';
import { PAGE, PODCAST, SECTION, WALL, wallCols, wallWidth } from './carpage';

const CHANNELS: { label: string; q: string }[] = [
  { label: '晚安电台', q: '晚安电台 助眠' },
  { label: '脱口秀', q: '脱口秀 精选' },
  { label: '相声评书', q: '郭德纲 相声' },
  { label: '评书连播', q: '单田芳 评书' },
  { label: '有声书', q: '有声小说 精选' },
  { label: '白噪音', q: '白噪音 自然音' },
  { label: '情感夜话', q: '情感电台 夜话' },
  { label: '儿童故事', q: '儿童故事 睡前' },
];

export function CarPodcast({ ctx }: { ctx: CarCtx & { contentW: number } }) {
  const { M, contentW } = ctx; const c = carColors();
  const { playSong } = usePlayer();
  const [cat, setCat] = useState(0);
  const [items, setItems] = useState<Record<number, SongItem[]>>({});
  const [loading, setLoading] = useState(true);

  // 当前频道 + 下一频道（继续发现）
  useEffect(() => {
    let dead = false;
    const next = (cat + 1) % CHANNELS.length;
    setLoading(true);
    Promise.all([cat, next].map(i =>
      lxapi.search(CHANNELS[i].q, 'kw', 1, 8).catch(() => [] as SongItem[])
    )).then(([a, b]) => {
      if (dead) return;
      const seen = new Set<string>();
      const pick = (list: SongItem[]) => list.filter(s => {
        const k = `${s.name}:${s.singer}`;
        if (seen.has(k)) return false; seen.add(k); return true;
      }).slice(0, 4);
      setItems({ [cat]: pick(a), [next]: pick(b) });
      setLoading(false);
    });
    return () => { dead = true; };
  }, [cat]);

  const innerW = contentW - PAGE.padX * 2;
  const cols = wallCols(innerW, WALL.min, WALL.gap);
  const cardW = wallWidth(innerW, cols, WALL.gap);
  const cur = items[cat] || [];
  const nextIdx = (cat + 1) % CHANNELS.length;
  const nxt = items[nextIdx] || [];

  const grid = (list: SongItem[]) => (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: WALL.gap }}>
      {list.map((s, i) => (
        <CarPodcastCard key={`${s.source}:${s.songmid}:${i}`} title={s.name} sub={s.singer} channel={CHANNELS[cat].label}
          art={s.img} onPress={() => playSong(s, list)} width={cardW} />
      ))}
    </View>
  );

  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 2, paddingBottom: 28 }} showsVerticalScrollIndicator={false}>
      {/* 频道胶囊右对齐首行 */}
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: M.pillGap, minHeight: M.pillH, marginBottom: PAGE.afterTabs }}>
        {CHANNELS.map((ch, i) => (
          <CarPill key={ch.label} label={ch.label} on={i === cat} ctx={ctx} onPress={() => setCat(i)} />
        ))}
      </View>

      {/* 当前频道 */}
      <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: SECTION.h2Lh, marginBottom: PAGE.secMb }}>
        <Text style={{ color: c.text, fontSize: SECTION.h2Fs, lineHeight: SECTION.h2Lh, fontWeight: '600' }}>{CHANNELS[cat].label}</Text>
        <Text style={{ color: c.text2, fontSize: SECTION.noteFs, marginLeft: 14 }}>挑一期，慢慢听</Text>
      </View>
      {cur.length ? grid(cur) : (
        <View style={{ minHeight: 120, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: c.text2, fontSize: M.meta }}>{loading ? '电台内容加载中…' : '暂时没有这一期的节目'}</Text>
        </View>
      )}

      {/* 继续发现：下一频道 */}
      <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: SECTION.h2Lh, marginTop: PAGE.secMt, marginBottom: PAGE.secMb }}>
        <Text style={{ color: c.text, fontSize: SECTION.h2Fs, lineHeight: SECTION.h2Lh, fontWeight: '600' }}>继续发现</Text>
        <Text style={{ color: c.text2, fontSize: SECTION.noteFs, marginLeft: 14 }}>{CHANNELS[nextIdx].label}</Text>
      </View>
      {nxt.length ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: WALL.gap }}>
          {nxt.map((s, i) => (
            <CarPodcastCard key={`${s.source}:${s.songmid}:${i}`} title={s.name} sub={s.singer} channel={CHANNELS[nextIdx].label}
              art={s.img} onPress={() => playSong(s, nxt)} width={cardW} />
          ))}
        </View>
      ) : (
        <View style={{ minHeight: 80 }} />
      )}
    </ScrollView>
  );
}
