import { useEffect, useState } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';

/**
 * 封面取色（对齐基线 card-tint.js）：离屏 canvas 32×32 采样封面主色，
 * 高饱和簇按饱和度加权，回退全量平均；跨域污染 / 取色异常回退中性色。
 * 纯表现层，不改动播放、队列、收藏等真实链路。
 */

function sampleImageEl(img: HTMLImageElement): string | null {
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 32;
    canvas.height = 32;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return null;
    ctx.drawImage(img, 0, 0, 32, 32);
    const d = ctx.getImageData(0, 0, 32, 32).data;

    let r = 0, g = 0, b = 0, n = 0;        // 全量平均（回退基准）
    let wr = 0, wg = 0, wb = 0, wn = 0;    // 高饱和簇按饱和度加权
    for (let i = 0; i < d.length; i += 4) {
      const R = d[i], G = d[i + 1], B = d[i + 2], A = d[i + 3];
      if (A < 128) continue;
      r += R; g += G; b += B; n++;
      const mx = Math.max(R, G, B), mn = Math.min(R, G, B);
      const sat = mx === 0 ? 0 : (mx - mn) / mx;
      const lum = (R + G + B) / 3;
      if (sat > 0.18 && lum > 30) { wr += R * sat; wg += G * sat; wb += B * sat; wn += sat; }
    }
    if (!n) return null;
    const avg = wn >= n * 0.06 ? [wr / wn, wg / wn, wb / wn] : [r / n, g / n, b / n];
    const rgb = avg.map(v => Math.max(18, Math.min(240, Math.round(v))));
    return rgb.join(',');
  } catch {
    return null;
  }
}

export function sampleCoverRgb(src?: string | null): Promise<string | null> {
  if (!src) return Promise.resolve(null);
  return new Promise(resolve => {
    const im = new Image();
    if (!/^data:|^blob:/i.test(src)) im.crossOrigin = 'anonymous';
    im.onload = () => resolve(sampleImageEl(im));
    im.onerror = () => resolve(null);
    im.src = src;
  });
}

/** 卡片容器挂 --tint-rgb；未取色 / 失败时回退中性 40,40,40。 */
export function useCoverTint(uri?: string | null) {
  const [rgb, setRgb] = useState<string | null>(null);
  useEffect(() => {
    let dead = false;
    setRgb(null);
    sampleCoverRgb(uri).then(v => { if (!dead) setRgb(v); });
    return () => { dead = true; };
  }, [uri]);
  return { rgb, tintStyle: { '--tint-rgb': rgb || '40,40,40' } as StyleProp<ViewStyle> };
}
