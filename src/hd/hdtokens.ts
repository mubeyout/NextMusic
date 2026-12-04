// HD(车机/TV)设计尺寸 —— 对齐桌面版(NextMusic-Desktop)设计语言
// 映射:桌面 150% zoom 在 1920x1080 TV = 1280x720 CSS 视口;TV dp 视口 960x540 → 系数 0.75
// 色彩:默认深色(桌面深色主题原值);vc81 起支持浅色+强调色(与手机/桌面同规则,重启生效)
import { settings } from '../services/settings';
import { PixelRatio } from 'react-native';

// [老板令1129 第二轮] TV(density>=2)物理尺寸与 web 1:1:css px / (density/160) = dp → 物理 px = web css px
// 1x 车机保持 0.75 原观感(零回归)。只改 H 常量数值,组件层零改动。
const _DENS = PixelRatio.get();
const _K = 0.75; // [1129#3 二分] 恒 0.75 测代码结构;确认后再启用密度分支

export const C: Record<string, string> = {
  brand: '#1ED760',
  brandSoft: '#6BE88F',
  brandDim: 'rgba(30,215,96,.14)',
  onBrand: '#06130B',
  danger: '#FF6B6B',
  bg: '#121212',
  bgDeep: '#06080D',
  surface: '#1A1A1A',
  elev: '#1C1C1C',
  hover: 'rgba(255,255,255,.05)',
  input: 'rgba(255,255,255,.06)',
  pop: '#22262E',
  track: 'rgba(255,255,255,.14)',
  grad1: 'rgba(255,255,255,.055)',
  grad2: 'rgba(255,255,255,.018)',
  border: 'rgba(255,255,255,.08)',
  stroke: 'rgba(255,255,255,.08)',
  strokeStrong: 'rgba(255,255,255,.15)', // [LEO 1011 统一令] ghost 按钮描边(与 theme tokens 同语义)
  knob: '#FFFFFF', // [LEO 1011 统一令] 开关钮恒白(与 theme tokens 同语义)
  text: '#FFFFFF',
  text2: '#B3B3B3',
  text3: '#989898', // [HIG color 1205] 对齐 NM2 --nm2-text3;暗底对比 2.67->5.6 PASS
  heart: '#FF5A76', // v3.28:收藏心形全局 token
  // 玻璃磨砂面(桌面 --nm-glass 同源;浅色覆写)
  glass: 'rgba(18,18,18,.75)',
  glassStrong: 'rgba(26,26,26,.85)',
  glassBar: 'rgba(26,26,26,.92)', // v3.17(老板):playbar 90% 不透明+web 毛玻璃(backdrop-filter 走 desktop main.tsx data 属性 CSS)
};

export const T = { light: false };
// TV/车机性能开关:小米电视实测彩色投影+聚焦 glow 重绘掉帧;网格卡投影与 glow 全降级
export const TV_LOW_GPU = false; // lx93(老板要求):彩色弥散投影回归——vc81 动画全 native driver+懒挂载后 GPU 预算够

function mixHex(a: string, b: string, k: number): string {
  const A = [1, 3, 5].map(i => parseInt(a.slice(i, i + 2), 16));
  const B = [1, 3, 5].map(i => parseInt(b.slice(i, i + 2), 16));
  return '#' + A.map((v, i) => Math.round(v * (1 - k) + B[i] * k).toString(16).padStart(2, '0')).join('').toUpperCase();
}

// 启动期主题覆写(与手机 tokens.applyBootTheme 同构:accent 全套派生 + 浅色盘)
export function applyHdTheme() {
  const s = settings.get();
  const acc = (s.accent && /^#[0-9A-Fa-f]{6}$/.test(s.accent) && s.accent !== '#1ED760') ? s.accent : null;
  if (acc) {
    C.brand = acc;
    C.brandSoft = acc;
    C.brandDim = acc + '24'; // ≈14%
  }
  if (s.pureBlack) {
    C.bg = '#000000';
    C.surface = '#101010'; // 1028 LEO 规范:投影移除后档差补偿(与 theme/tokens 同步)
  }
  if (s.light) {
    T.light = true;
    C.bg = '#F6F7F9';
    C.bgDeep = '#FFFFFF';
    C.surface = '#FFFFFF';
    C.elev = '#FFFFFF';
    C.pop = '#FFFFFF';
    C.text = '#26282C';
    C.text2 = '#62676E';
    C.text3 = '#8B9199';
    C.hover = 'rgba(31,35,41,.045)';
    C.input = 'rgba(31,35,41,.04)';
    C.track = 'rgba(31,35,41,.14)';
    C.grad1 = 'rgba(31,35,41,.045)';
    C.grad2 = 'rgba(31,35,41,.012)';
    C.border = 'rgba(31,35,41,.08)';
    C.stroke = C.border;
    C.onBrand = acc ? mixHex(acc, '#000000', 0.52) : '#0B3D1F';
    C.brandSoft = acc ? mixHex(acc, '#000000', 0.22) : '#1DB455';
    C.glass = 'rgba(255,255,255,.68)';
    C.glassStrong = 'rgba(255,255,255,.8)';
    C.glassBar = 'rgba(255,255,255,.9)';
    // 投影浅色化(桌面 --nm-shadow-* 浅色同源)——v1.2.11 同步再降 50%
    SH.card = '0 12px 36px rgba(31,35,41,.05)';
    SH.pop = '0 18px 52px rgba(31,35,41,.09)';
    SH.brand = '0 6px 22px rgba(29,180,85,.13)';
    SH.focus = '0 4px 16px rgba(29,180,85,.10)';
  }
}
// applyHdTheme() 的调用在文件末尾(SH 等 const 先于执行,避免 TDZ)

// 界面缩放(设置→外观):重启生效——重启即 JS runtime 重载,所有 StyleSheet.create 以新值重建
export const UI_SCALES = ['90%', '100%', '110%', '125%', '150%'] as const;
export type UiScale = (typeof UI_SCALES)[number];
const scaleOf = (s: string | undefined): number => (s === '90%' ? 0.9 : s === '110%' ? 1.1 : s === '125%' ? 1.25 : s === '150%' ? 1.5 : 1); // 1028 老板令:加 150% 档(车机默认)

export const H = {
  // 字号(桌面 css px;TV 2x=_K 0.5 → 6dp=12px 物理=web 12px)
  font: { xs: 12 * _K, sm: 13.5 * _K, md: 15 * _K, lg: 16 * _K, xl: 20 * _K, hero: 28 * _K },
  // 触点:遥控/车机最低可用(css 58)
  touch: 58 * _K,
  // 行高(歌曲行, css 61)
  row: 61 * _K,
  // 侧栏宽(css 232; TV 2x=116dp=232px 物理=web 1:1)
  sidebar: 232 * _K,
  // 播放条高(css 84)
  playbar: 84 * _K,
  // 圆角(css card 15 / row 11)
  radius: { card: 15 * _K, row: 11 * _K, pill: 999 },
};

// 按 uiScale 重算 H(H 保持同一引用,属性覆写——引用处 import { H } 不变)
// v1.2.6(老板:胶囊+分割线错位):web 跳过——桌面缩放唯一源是 CSS zoom(main.tsx applyZoom),
// tokens 再乘一遍 = 双重缩放:侧栏 217.5 CSS vs 轨道/卡片锁 174 CSS 硬编码,品牌条越轨成"胶囊"、分割线错开 55px
export function applyHdScale(uiScale?: string) {
  if (Platform.OS === 'web') return;
  const k = scaleOf(uiScale);
  const f = { xs: 12, sm: 13.5, md: 15, lg: 16, xl: 20, hero: 28 }; // css px 基准(与 H 同源)
  (Object.keys(f) as (keyof typeof f)[]).forEach(key => { H.font[key] = f[key] * _K * k; });
  H.touch = 58 * _K * k;
  H.row = 61 * _K * k;
  H.sidebar = 232 * _K * k;
  H.playbar = 84 * _K * k;
  H.radius = { card: 15 * _K * k, row: 11 * _K * k, pill: 999 };
}

export const fmtSec = (s: number) =>
  `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

// ---------- lx170(动效 standard 档,Leo motion-spec 基准):easing token 唯一源 ----------
// CSS 侧(main.tsx :root --nm-ease-*)与 RN Animated 侧(数组→Easing.bezier)同源;换档改这里
export const EASE = {
  out: [0.23, 1, 0.32, 1],
  hover: [0.25, 0.1, 0.25, 1],
  inOut: [0.77, 0, 0.175, 1],
} as const;
// 桌面动效时长档位(standard;后续换档调这里)
export const MOTION = { enter: 150, exit: 100, hover: 160 } as const;

// 彩色弥散投影(对齐桌面 --nm-shadow-*;RN 0.76+ New Arch boxShadow 字符串语法)
export const SH = {
  // v1.2.11(老板):弥散投影再降 50%(card .5→.25 / pop .6→.3 / brand .35→.18 / focus .25→.12)
  card: '0 8px 28px rgba(0,0,0,.25)',
  brand: '0 6px 22px rgba(30,215,96,.18)',
  pop: '0 12px 32px rgba(0,0,0,.3)',
  focus: '0 4px 16px rgba(30,215,96,.12)',
};

// ---------- 桌面 9280 对齐(2026-09-01 老板:样式交互 1:1) ----------
// 彩色弥散投影:与桌面 shadowOf 同公式(按名取色,hsl→rgba 单层,RN boxShadow 兼容)
// TV/车机(HD)降级返回 none:弱 GPU 上大量网格卡彩色投影导致重绘卡顿(小米电视实测)
export const shadowOf = (seed: string) => {
  // 1028 老板令:弥散投影突兀,全端移除(seed 参数保留调用点兼容)
  return 'none';
  if (TV_LOW_GPU) return 'none';
  const h = [...seed].reduce((a, c) => a + c.charCodeAt(0), 0) % 360;
  const s = 0.55, l = 0.5;
  const cH = (1 - Math.abs(2 * l - 1)) * s;
  const hp = h / 60, x = cH * (1 - Math.abs((hp % 2) - 1));
  const [r1, g1, b1] = hp < 1 ? [cH, x, 0] : hp < 2 ? [x, cH, 0] : hp < 3 ? [0, cH, x] : hp < 4 ? [0, x, cH] : hp < 5 ? [x, 0, cH] : [cH, 0, x];
  const m = l - cH / 2;
  const R = Math.round((r1 + m) * 255), G = Math.round((g1 + m) * 255), B = Math.round((b1 + m) * 255);
  return `0 10px 30px rgba(${R},${G},${B},.12)`; // v1.2.11(老板):再降 50%(lx128 曾 .34→.24)
};
// lx96:紧凑弥散投影——横向滚动行内小卡专用(30px 大弥散会被 ScrollView 裁切,需要 ≤16px 行内边距预算)
// lx132:彩色弥散光晕(描边式)——RN Android boxShadow 在米电视 GPU 不稳定(红色巨影实测渲染失败);
// 描边光晕=自绘 border,恒定渲染、零裁切
// lx136:Android 原生彩色弥散投影——elevation+shadowColor(View.setElevation+outlineAmbient/SpotShadowColor API28+),
// 系统级渲染,比 RN CSS boxShadow 模拟稳定(米电视上 CSS 模拟时灵时不灵)
export function shadowStyleOf(seed: string): { elevation: number; shadowColor: string; borderWidth: number; borderColor: string } {
  // 1028 老板令:彩色弥散投影全端移除;LEO 规范 A.1② 素面卡补偿=hairline 描边(调用点即原投影卡,一处改全挂)
  return { elevation: 0, shadowColor: 'transparent', borderWidth: 1, borderColor: C.border };
}

export function haloOf(seed: string): string {
  // 1028 老板令:弥散光晕全端移除
  return 'transparent';
  const h = [...seed].reduce((a, c) => a + c.charCodeAt(0), 0) % 360;
  const s2 = 0.62, l = 0.5;
  const cH = (1 - Math.abs(2 * l - 1)) * s2;
  const hp = h / 60, x = cH * (1 - Math.abs((hp % 2) - 1));
  const [r1, g1, b1] = hp < 1 ? [cH, x, 0] : hp < 2 ? [x, cH, 0] : hp < 3 ? [0, cH, x] : hp < 4 ? [0, x, cH] : hp < 5 ? [x, 0, cH] : [cH, 0, x];
  const m = l - cH / 2;
  const R = Math.round((r1 + m) * 255), G = Math.round((g1 + m) * 255), B = Math.round((b1 + m) * 255);
  return `rgba(${R},${G},${B},0.05)`; // v1.2.11(老板):再降 50%(lx167b 曾 0.20→0.10)
}

export const shadowOfSm = (seed: string) => {
  // 1028 老板令:弥散投影全端移除
  return 'none';
  const h = [...seed].reduce((a, c) => a + c.charCodeAt(0), 0) % 360;
  const s = 0.55, l = 0.5;
  const cH = (1 - Math.abs(2 * l - 1)) * s;
  const hp = h / 60, x = cH * (1 - Math.abs((hp % 2) - 1));
  const [r1, g1, b1] = hp < 1 ? [cH, x, 0] : hp < 2 ? [x, cH, 0] : hp < 3 ? [0, cH, x] : hp < 4 ? [0, x, cH] : hp < 5 ? [x, 0, cH] : [cH, 0, x];
  const m = l - cH / 2;
  const R = Math.round((r1 + m) * 255), G = Math.round((g1 + m) * 255), B = Math.round((b1 + m) * 255);
  return `0 5px 14px rgba(${R},${G},${B},.065)`; // v1.2.11(老板):再降 50%(lx167 曾 .13)
};

// v1.2.5 桌面:web 卡片彩色弥散投影——shadowStyleOf(elevation+shadowColor)在 RNW 不渲染(桌面卡片变灰块的真因);
// RNW 会把 iOS 系 shadow* 四件套转成 CSS box-shadow,与 shadowOf 同色公式
import { Platform, NativeModules } from 'react-native';
export function webCardShadow(seed: string, lift = false): Record<string, string | number | { width: number; height: number }> | null {
  // 1028 老板令:web 卡片彩色弥散投影移除(hover 上浮由 useHoverCard 的 transform 承担)
  return null;
  if (Platform.OS !== 'web') return null;
  const h = [...seed].reduce((a, c) => a + c.charCodeAt(0), 0) % 360;
  const s2 = 0.58, l = 0.5;
  const cH = (1 - Math.abs(2 * l - 1)) * s2;
  const hp = h / 60, x = cH * (1 - Math.abs((hp % 2) - 1));
  const [r1, g1, b1] = hp < 1 ? [cH, x, 0] : hp < 2 ? [x, cH, 0] : hp < 3 ? [0, cH, x] : hp < 4 ? [0, x, cH] : hp < 5 ? [x, 0, cH] : [cH, 0, x];
  const m = l - cH / 2;
  return {
    shadowColor: `rgb(${Math.round((r1 + m) * 255)},${Math.round((g1 + m) * 255)},${Math.round((b1 + m) * 255)})`,
    shadowOffset: { width: 0, height: lift ? 14 : 8 },
    shadowOpacity: lift ? 0.085 : 0.055, // v1.2.11(老板):弥散投影再降 50%(lx167 曾 0.11/0.17)
    shadowRadius: lift ? 20 : 12,
  };
}
// 玻璃磨砂面(桌面 --nm-glass 深色值;RN 无 backdrop-filter,用半透明+亮边近似)—— 已迁入 C.glass/C.glassStrong(浅色覆写需运行时查找,export let 在 Metro 下是值拷贝)
// 兼容旧引用
export const GLASS_REF = { get face() { return C.glass; }, get strong() { return C.glassStrong; } };

applyHdScale(settings.get().uiScale);
// 1104 老板令(车机布局债·LEO E.1): applyCarProfile 车机终值覆写——uiScale 缩放之上按车机实测定值(150% 后固定尺寸崩的根治)
export function applyCarProfile() {
  if (!IS_CAR) return;
  const f = { xs: 12, sm: 14, md: 16, lg: 18, xl: 22, hero: 28 };
  (Object.keys(f) as (keyof typeof f)[]).forEach(k => { H.font[k] = f[k]; });
  H.touch = 56; H.row = 64; H.playbar = 84; H.sidebar = 232;
}
export const IS_CAR = ((NativeModules.AppVersionInfo as { uiMode?: string } | undefined)?.uiMode === 'car');
applyCarProfile();
applyHdTheme();
