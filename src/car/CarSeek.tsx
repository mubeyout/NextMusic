// CarSeek.tsx —— 车机进度条（原型 .seek：h32 / 轨道 4 / 圆钮 12）
// 复用全 app 统一 seek 手势 hook（原生 locationX + onLayout 宽度缓存），落点统一走 PlayerProvider.seekTo。
import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { usePlayer, usePlayerProgress } from '../state/PlayerProvider';
import { useSeekBar } from '../hooks/useSeekBar';
import { carColors, type CarMetrics } from './carmetrics';

export function carTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec || 0));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** 进度条：拖动中显示拖动位置，松手才 seek（避免拖动时音频反复跳） */
export function CarSeek({ M }: { M: CarMetrics }) {
  const c = carColors();
  const { position, duration } = usePlayerProgress();
  const { seekTo } = usePlayer();
  const [drag, setDrag] = useState<number | null>(null);
  const { handlers } = useSeekBar((pct, phase) => {
    if (phase === 'release') { setDrag(null); if (duration > 0) void seekTo(pct * duration); }
    else setDrag(pct);
  }, { disabled: !(duration > 0) });
  const ratio = drag ?? (duration > 0 ? Math.max(0, Math.min(1, position / duration)) : 0);
  return (
    <View {...handlers} accessible accessibilityRole="adjustable" accessibilityLabel="播放进度"
      style={{ height: M.seekH, justifyContent: 'center' }}>
      <View style={{ height: M.seekTrack, borderRadius: M.seekTrack / 2, backgroundColor: c.track, overflow: 'hidden' }}>
        <View style={{ width: `${ratio * 100}%`, height: '100%', backgroundColor: c.brand }} />
      </View>
      <View pointerEvents="none" style={{
        position: 'absolute', left: `${ratio * 100}%`, marginLeft: -M.seekThumb / 2,
        width: M.seekThumb, height: M.seekThumb, borderRadius: M.seekThumb / 2, backgroundColor: c.text,
      }} />
    </View>
  );
}

/** 时间标签行（原型 .time-labels：两端对齐、tabular-nums） */
export function CarTimes({ M }: { M: CarMetrics }) {
  const c = carColors();
  const { position, duration } = usePlayerProgress();
  const st = { color: c.text3, fontSize: M.timeFs, fontVariant: ['tabular-nums' as never] };
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
      <Text style={st}>{carTime(position)}</Text>
      <Text style={st}>{carTime(duration)}</Text>
    </View>
  );
}
