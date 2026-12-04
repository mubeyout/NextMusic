// tintcard.tsx —— 车机卡片封面取色层（1204 样式统一令，规范见 docs/style-spec-car-1204.md）
// 对齐 web nm2 基线（hdnext/style.ts）：
//   · 全铺封面卡（grid 卡 = CarRecCard/CarSongCard/CarPodcastCard）：
//     bg = linear-gradient(180deg, rgba(tint,.17) 0%, rgba(tint,.33) 70%, rgba(tint,.46) 100%) + surface
//     border = rgba(tint,.16)
//   · 行卡（row 卡 = CarResumeItem，对齐 recent-card）：
//     bg = linear-gradient(180deg, rgba(tint,.10) 0%, rgba(tint,.22) 72%, rgba(tint,.30) 100%) + surface
//     border = rgba(tint,.24)
//   · [1204b 亮度投影] 取色结果先投影进主题亮度带再上色，避免浅色封面把暗色卡染成灰白（白字不可读）：
//     dark 26..92 / black 18..70 / light 120..214。只缩亮度、不改色相饱和度。
//   · [1204b 无封面态] 取不到色时返回 null：不铺渐变、描边走 c.border，卡面 = surface，
//     不再用中性 40,40,40 造出「黑洞卡」（web 空态同款 surface+border）。
// TintLayer 必须作为卡片容器第一个子节点渲染（内容层盖在其上：封面图遮住上半，文字区露出取色渐变）。
import React, { useMemo } from 'react';
import LinearGradient from 'react-native-linear-gradient';
import { useTintRgb } from '../services/coverTint';
import { useSettings } from '../services/settings';

export type CarTintTheme = 'dark' | 'light' | 'black';

/** 主题目标亮度：取色后统一归一到该亮度，只保留色相差异（卡面不会忽明忽暗）。 */
const LUM_TARGET: Record<CarTintTheme, number> = {
  dark: 58,
  black: 46,
  light: 196,
};

/**
 * 亮度投影：把 "r,g,b" 按相对亮度缩放进主题亮度带，色相不变。
 * 深色封面提亮到下限、浅色封面压到上限；两端都是线性的，不会出现断档。
 */
export function projectTint(rgb: string, theme: CarTintTheme): string {
  const parts = rgb.split(',').map(v => Number(v));
  if (parts.length !== 3 || parts.some(v => !Number.isFinite(v))) return rgb;
  const [r, g, b] = parts;
  const lum = 0.299 * r + 0.587 * g + 0.114 * b;
  if (lum <= 1) return rgb;
  const k = LUM_TARGET[theme] / lum; // 等比缩放 → 色相不变
  const out = [r, g, b].map(v => Math.max(0, Math.min(255, Math.round(v * k))));
  return out.join(',');
}

/** 当前车机主题（与 CarShell 的 theme 判定同口径）。 */
export function useCarTintTheme(): CarTintTheme {
  const s = useSettings();
  return s.light ? 'light' : s.pureBlack ? 'black' : 'dark';
}

/** 取封面 tint "r,g,b"（已投影到主题亮度带）；无封面 / 取色失败返回 null → 走无取色态。 */
export function useCarTint(uri?: string | null): string | null {
  const raw = useTintRgb(uri);
  const theme = useCarTintTheme();
  return useMemo(() => (raw ? projectTint(raw, theme) : null), [raw, theme]);
}

/** 卡片描边色（卡描边跟随取色；当前播放态由调用方用品牌色覆盖）。 */
export function tintBorder(rgb: string, alpha: number): string {
  return `rgba(${rgb},${alpha})`;
}

/** 有取色走 tint 描边，无取色走常规描边。 */
export function tintBorderOr(rgb: string | null, alpha: number, fallback: string): string {
  return rgb ? tintBorder(rgb, alpha) : fallback;
}

/** 取色渐变层（全卡绝对铺满；card 渐变略强于 row 渐变，对齐 web grid/recent 两档）。 */
export function TintLayer({ rgb, row }: { rgb: string | null; row?: boolean }) {
  const theme = useCarTintTheme(); // 必须无条件调用（hooks 顺序）
  if (!rgb) return null;
  // 车机档 = web nm2 档 × 0.65：车机卡面更大、文字区更高，同 alpha 会糊成色块；浅色主题反向补强
  const k = theme === 'light' ? 1.25 : 0.85;
  const a = (row ? [0.10, 0.22, 0.30] : [0.17, 0.33, 0.46]).map(v => (v * k).toFixed(3));
  const colors = row
    ? [`rgba(${rgb},${a[0]})`, `rgba(${rgb},${a[1]})`, `rgba(${rgb},${a[2]})`]
    : [`rgba(${rgb},${a[0]})`, `rgba(${rgb},${a[1]})`, `rgba(${rgb},${a[2]})`];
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

/** 取色光环：给圆图/小图标块套一层随封面色的描边（歌手圆图、头像位用）。 */
export function tintRing(rgb: string | null, alpha = 0.34, width = 2): { borderWidth: number; borderColor: string } {
  if (!rgb) return { borderWidth: 0, borderColor: 'transparent' };
  return { borderWidth: width, borderColor: tintBorder(rgb, alpha) };
}