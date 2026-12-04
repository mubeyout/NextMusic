// carpage.ts —— 车机内容页度量（探索/榜单/播客/我的/媒体库）
// 取值来源：CAR 原型在真视口 1418x720 下的 computed style + rect（.work/car-ref/probe-1418x720-*.json），
// 与 carmetrics 的外壳度量同源；内容页度量不随画布档位变化（原型这几页在 1280~1920 画布内走同一套规则）。
import type { CarMetrics } from './carmetrics';

/** 通用封面墙：auto-fill minmax(min(100%,160px),1fr)，gap 14（原型 --car-card-min / --car-gap） */
export const WALL = { min: 160, gap: 14 };

/** 主题卡（原型 .screen-genre）：153x160 / br12 / 封面铺满 op.76 / EN 16 / CN 30 绝对定位左下 */
export const THEME = {
  cols: 6, gap: 12, h: 160, r: 12, pad: 16,
  enFs: 16, enLh: 18, enTop: 71, enLs: 2.56, enOp: 0.7,
  cnFs: 30, cnLh: 44, cnBottom: 13,
  bg: '#1c2822', coverOp: 0.76,
  // 原型 :before 双向渐变（底压暗 + 左侧压暗）
  shadeBottom: ['rgba(0,0,0,0.73)', 'rgba(0,0,0,0.13)'] as [string, string],
  shadeLeft: ['rgba(20,32,23,0.60)', 'rgba(20,32,23,0)'] as [string, string],
};

/** 场景卡（原型 .scene-card）：6 列 / min-height 90 / 图标+名称+箭头 */
export const SCENE = { cols: 6, gap: 14, minH: 90, r: 18, pad: 16, fs: 22, icon: 28 };

/** 精选歌卡（原型 .song-entry）：封面 1.15 + 时长角标 + 歌名/歌手 + 更多 */
export const SONG = {
  r: 18, coverAspect: 1.15,
  titlePadT: 14, titlePadR: 56, titlePadB: 16, titlePadL: 16,
  titleFs: 20, titleLh: 27,
  subFs: 16, subLh: 22,
  durFs: 15, durLh: 21, durPv: 5, durPh: 8, durR: 7, durBg: '#111214b8', durInset: 12,
  addW: 36, addH: 48, addR: 9, addInsetR: 8, addInsetB: 15,
};

/** 榜单卡（原型 .board-directory-card）：234x220 / 渐变画区 160 / 底栏 58 */
export const BOARD = {
  min: 225, gap: 14, r: 18,
  artH: 160, artPad: 22, artGap: 12,
  srcFs: 16, nameFs: 26, nameLh: 36,
  footH: 58, footFs: 18, footPadH: 20,
  artIcon: 127, artIconOp: 0.12,
  // 原型 .board-tone-0..5（低饱和深调）
  tones: [
    ['#244a35', '#182c23'], ['#29435b', '#1a293a'], ['#50334a', '#2c202c'],
    ['#54432e', '#30291f'], ['#413659', '#262135'], ['#24504a', '#1b302f'],
  ],
};

/** 播客卡（原型 .podcast-card）：封面 1.15（频道名压在封面左上）+ 标题 + 副行 */
export const PODCAST = {
  r: 18, coverAspect: 1.15,
  chFs: 16, chLh: 24, chInset: 12, chOp: 0.8,
  titleFs: 20, titleLh: 27, titlePadT: 14, titlePadH: 16,
  subFs: 16, subLh: 22, subPadT: 7, subPadB: 16,
  coverBg: '#242832',
};

/** 收藏快捷卡（原型 .collection-shortcut）：231x92 / 图标 34 / 标题 22 / 副行 17 */
export const SHORTCUT = {
  cols: 4, gap: 18, h: 92, r: 12, padV: 10, padH: 12,
  icon: 34, iconR: 11, titleFs: 22, titleLh: 32, subFs: 17, subLh: 27,
};

/** 媒体库（原型 .library-entry / .media-card / .server-connection） */
export const LIB = {
  cols: 2, gap: 18,
  entryR: 12, entryPad: 20, eyebrowFs: 16, eyebrowLh: 26, titleFs: 21, titleLh: 24, metaFs: 16, metaLh: 24,
  cardR: 14, cardPadV: 16, cardPadH: 18, iconBox: 40, iconR: 10, cardTitleFs: 21, cardSubFs: 16,
  providerCols: 3, providerR: 18, providerBrand: 48, providerBrandR: 12, providerBrandPad: 8,
  providerNameFs: 22, providerHostFs: 16, providerFootFs: 15, providerBtnFs: 17, providerBtnH: 48,
};

/** 分区头（原型 .product-section）：h2 24/600 + note 16 + text-btn 18/44/r12 */
export const SECTION = { h2Fs: 24, h2Lh: 31, h2Fw: '600' as const, noteFs: 16, btnFs: 18, btnR: 12, btnH: 44 };

/** 页面纵向节奏（原型 probe 实测）：首行胶囊行 → 首个分区 17；分区 → 网格 14；网格 → 分区 24 */
export const PAGE = { afterTabs: 17, secMt: 24, secMb: 14, secH: 48, groupMt: 24, groupMb: 14, padX: 2 };

/** 依内容宽度算 auto-fill 列数（原型 repeat(auto-fill,minmax(min(100%,Xpx),1fr))） */
export function wallCols(contentW: number, min: number, gap: number): number {
  return Math.max(1, Math.floor((contentW + gap) / (min + gap)));
}

/** 依内容宽度算等分卡宽 */
export function wallWidth(contentW: number, cols: number, gap: number): number {
  return Math.floor((contentW - gap * (cols - 1)) / cols);
}
