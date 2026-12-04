// tintcard.tsx —— 车机卡片封面取色层（1204 样式统一令，规范见 docs/style-unify-car-1204.md）
// 对齐 web nm2 基线（hdnext/style.ts）：
//   · 全铺封面卡（grid 卡 = CarRecCard/CarSongCard/CarPodcastCard）：
//     bg = linear-gradient(180deg, rgba(tint,.17) 0%, rgba(tint,.33) 70%, rgba(tint,.46) 100%) + surface
//     border = rgba(tint,.16)
//   · 行卡（row 卡 = CarResumeItem，对齐 recent-card）：
//     bg = linear-gradient(180deg, rgba(tint,.10) 0%, rgba(tint,.22) 72%, rgba(tint,.30) 100%) + surface
//     border = rgba(tint,.24)
//   · 无封面 / 取色失败回退中性 40,40,40（与 web --tint-rgb 默认同值）
// TintLayer 必须作为卡片容器第一个子节点渲染（内容层盖在其上：封面图遮住上半，文字区露出取色渐变）。
import React from 'react';
import LinearGradient from 'react-native-linear-gradient';
import { useTintRgb } from '../services/coverTint';

export const CAR_TINT_FALLBACK = '40,40,40';

/** 取封面 tint "r,g,b"；失败回退中性值（恒有值，调用方无需判空）。 */
export function useCarTint(uri?: string | null): string {
  return useTintRgb(uri) || CAR_TINT_FALLBACK;
}

/** 卡片描边色（卡描边跟随取色；当前播放态由调用方用品牌色覆盖）。 */
export function tintBorder(rgb: string, alpha: number): string {
  return `rgba(${rgb},${alpha})`;
}

/** 取色渐变层（全卡绝对铺满；card 渐变略强于 row 渐变，对齐 web grid/recent 两档）。 */
export function TintLayer({ rgb, row }: { rgb: string; row?: boolean }) {
  const colors = row
    ? [`rgba(${rgb},0.10)`, `rgba(${rgb},0.22)`, `rgba(${rgb},0.30)`]
    : [`rgba(${rgb},0.17)`, `rgba(${rgb},0.33)`, `rgba(${rgb},0.46)`];
  return (
    <LinearGradient
      pointerEvents="none"
      colors={colors as [string, string, string]}
      locations={[0, 0.7, 1]}
      start={{ x: 0.5, y: 0 }}
      end={{ x: 0.5, y: 1 }}
      style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }}
    />
  );
}

