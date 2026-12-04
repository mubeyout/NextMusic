// CarPanel.tsx —— 车机常驻播放面板（1:1 对齐 CAR 原型 #panel）
// nowhead(状态 + 音质) → 方形封面 + 展开钮 → 歌名/歌手 → seek + 时间 → 三控 → 三工具(收藏/队列/更多) → next-up
import React from 'react';
import { Image, ScrollView, Text, View } from 'react-native';
import { Icon } from '../theme/Icon';
import { usePlayer } from '../state/PlayerProvider';
import { useFav } from '../state/useFav';
import { settings } from '../services/settings';
import { QUALITY_LABEL } from '../services/settings';
import { fixCoverUrl } from '../utils/cover';
import { useNM2Nav } from '../hdnext/router';
import { CarSeek, CarTimes } from './CarSeek';
import { CarTouch } from './CarTouch';
import { carColors, carCoverSize, type CarMetrics } from './carmetrics';

export function CarPanel({ M, width }: { M: CarMetrics; width: number }) {
  const nav = useNM2Nav();
  const p = usePlayer();
  const fav = useFav(p.current);
  const c = carColors();
  const song = p.current;
  const inner = Math.max(120, width - M.panelPad * 2);
  const cover = carCoverSize(inner, M);
  const img = song ? fixCoverUrl(song.img) : undefined;
  const state = !song ? '等待播放' : p.playing ? '正在播放' : '已暂停';
  const artist = song ? `${song.singer}${song.albumName ? ` · ${song.albumName}` : ''}` : '从「为我推荐」选一首开始';
  const curIdx = p.queue.findIndex(q => song && q.songmid === song.songmid);
  const nextName = p.queue.length > 1 ? (p.queue[(curIdx + 1) % p.queue.length]?.name ?? '') : '';
  const ctrl = { width: M.ctrl, height: M.ctrl, borderRadius: M.ctrl / 2, alignItems: 'center' as const, justifyContent: 'center' as const };
  const tools: { key: string; icon: 'heart' | 'queue' | 'more'; label: string; color?: string; onPress: () => void }[] = [
    {
      key: 'fav', icon: 'heart', label: fav.faved ? '已收藏' : '收藏', color: fav.faved ? c.heart : undefined,
      onPress: () => { if (!song) return; if (fav.faved) { void fav.toggle(); nav.notify('已取消收藏'); } else nav.openModal({ type: 'playlists', song, title: '收藏到歌单' }); },
    },
    { key: 'queue', icon: 'queue', label: '队列', onPress: () => nav.go('queue') },
    { key: 'more', icon: 'more', label: '更多', onPress: () => nav.openModal({ type: 'options' }) },
  ];
  return (
    <ScrollView style={{ width, flexGrow: 0, flexShrink: 0, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, borderRadius: M.panelRadius }}
      contentContainerStyle={{ padding: M.panelPad, gap: M.panelGap }} showsVerticalScrollIndicator={false}>
      {/* nowhead */}
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: p.playing ? c.brand : c.text3 }} />
          <Text style={{ color: c.text2, fontSize: M.nowheadFs }}>{state}</Text>
        </View>
        <CarTouch onPress={() => nav.openModal({ type: 'quality' })} accessibilityLabel="播放音质"
          style={{ minHeight: M.qualityMinH, paddingHorizontal: M.qualityPadX, borderRadius: M.qualityRadius, backgroundColor: c.surface2, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: c.text2, fontSize: M.qualityFs }}>{QUALITY_LABEL[settings.get().playQuality]}</Text>
        </CarTouch>
      </View>

      {/* 方形封面 + 展开钮 */}
      <CarTouch onPress={nav.openPlayer} accessibilityLabel="打开专注播放"
        style={{ width: cover, height: cover, borderRadius: M.coverRadius, alignSelf: 'center', overflow: 'hidden', backgroundColor: c.surface2 }}>
        {img ? <Image source={{ uri: img }} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
          : <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><Icon name="music" size={48} color={c.text3} /></View>}
        <View pointerEvents="none" style={{
          position: 'absolute', right: M.expandInset, bottom: M.expandInset, width: M.expand, height: M.expand, borderRadius: 12,
          backgroundColor: c.scrim, alignItems: 'center', justifyContent: 'center',
        }}>
          <Icon name="fullscreen" size={M.expandIcon} color="#ffffff" />
        </View>
      </CarTouch>

      {/* 歌名 / 歌手 */}
      <View>
        <Text style={{ color: c.text, fontSize: M.titleFs, fontWeight: '700', marginBottom: M.titleMb, lineHeight: Math.round(M.titleFs * 1.3) }} numberOfLines={1}>
          {song?.name ?? '未在播放'}
        </Text>
        <CarTouch onPress={() => { if (song?.singer) nav.go('search', { q: song.singer }); }} style={{ minHeight: M.artistMinH, justifyContent: 'center' }}>
          <Text style={{ color: c.text2, fontSize: M.artistFs, lineHeight: Math.round(M.artistFs * 1.5) }} numberOfLines={1}>{artist}</Text>
        </CarTouch>
      </View>

      {/* 进度 */}
      <View>
        <CarSeek M={M} />
        <CarTimes M={M} />
      </View>

      {/* 传输控制 */}
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <CarTouch onPress={p.skipPrev} accessibilityLabel="上一首" style={ctrl}><Icon name="previous" size={M.ctrlIcon} color={c.text} /></CarTouch>
        <CarTouch onPress={p.toggle} accessibilityLabel={p.playing ? '暂停' : '播放'} tvFirst
          style={{ width: M.play, height: M.play, borderRadius: M.play / 2, backgroundColor: c.brand, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name={p.playing ? 'pause' : 'play'} size={M.ctrlIcon} active color={c.on} />
        </CarTouch>
        <CarTouch onPress={p.skipNext} accessibilityLabel="下一首" style={ctrl}><Icon name="next" size={M.ctrlIcon} color={c.text} /></CarTouch>
      </View>

      {/* 工具排 */}
      <View style={{ flexDirection: 'row', gap: M.toolGap }}>
        {tools.map(t => (
          <CarTouch key={t.key} onPress={t.onPress} accessibilityLabel={t.label}
            style={{ flex: 1, minHeight: M.toolMinH, paddingVertical: M.toolPadV, borderRadius: M.toolRadius, backgroundColor: c.surface2, alignItems: 'center', justifyContent: 'center', gap: 6 }}>
            <Icon name={t.icon} size={M.toolIcon} color={t.color ?? c.text2} />
            <Text style={{ color: t.color ?? c.text2, fontSize: M.toolFs }} numberOfLines={1}>{t.label}</Text>
          </CarTouch>
        ))}
      </View>

      {/* next-up（矮屏档隐藏，与原型 @media(max-height:800px) 一致） */}
      {M.showNextUp && nextName ? (
        <CarTouch onPress={() => nav.go('queue')} style={{ marginTop: 'auto', paddingTop: M.nextPadT, minHeight: M.nextMinH, borderTopWidth: 1, borderTopColor: c.border, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Icon name="music" size={16} color={c.text3} />
          <Text style={{ color: c.text3, fontSize: M.nextFs, flex: 1 }} numberOfLines={1}>接下来 · {nextName}</Text>
        </CarTouch>
      ) : null}
    </ScrollView>
  );
}
