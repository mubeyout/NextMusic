// carmetrics.ts —— 车机度量与配色（1:1 取自 CAR 原型 car.css）
// 原型三档：标准（>1550px 宽）、紧凑（≤1550px，@media(max-width:1550px)）、矮屏（≤800px 高，@media(max-height:800px) and (min-width:1101px)）。
// 车机逻辑画布高恒 720 → 矮屏档恒命中，已并入两档；画布宽 1280~1920 自适应，≤1550 走紧凑档。
import { C, T } from '../theme/tokens';

export type CarMetrics = {
  // 外壳
  rail: number; header: number; pad: number; gap: number; mainGap: number; mainPadB: number;
  // rail
  railPadT: number; railPadX: number; railPadB: number; railGap: number; tabsGap: number;
  brandFs: number; brandImg: number; brandMb: number; brandGap: number; brandText: boolean;
  tabMinH: number; tabFs: number; tabIcon: number; tabGap: number; tabRadius: number; tabPadV: number;
  railPlayerMinH: number; railPlayerFs: number; railPlayerIcon: number; railPlayerRadius: number; railPlayerGap: number;
  // header
  headPadV: number; headGap: number; crumbFs: number; actionsGap: number;
  btn: number; headBtnRadius: number; btnIcon: number;
  searchW: number; searchH: number; searchPadX: number; searchFs: number; searchIcon: number; searchRadius: number; searchGap: number;
  avatar: number; avatarFs: number;
  // 播放面板
  panelPad: number; panelGap: number; panelRadius: number;
  nowheadFs: number; qualityMinH: number; qualityFs: number; qualityRadius: number; qualityPadX: number;
  coverVh: number; coverMax: number; coverRadius: number; expand: number; expandIcon: number; expandInset: number;
  titleFs: number; titleMb: number; artistFs: number; artistMinH: number; seekH: number; seekTrack: number; seekThumb: number; timeFs: number;
  ctrl: number; play: number; ctrlIcon: number;
  toolMinH: number; toolFs: number; toolIcon: number; toolRadius: number; toolGap: number; toolPadV: number;
  nextFs: number; nextPadT: number; nextMinH: number; showNextUp: boolean;
  // 内容通用
  pillH: number; pillPadX: number; pillFs: number; pillRadius: number; pillGap: number;
  secMinH: number; secMt: number; secMb: number; textBtnFs: number; textBtnMinH: number;
  btnMinH: number; btnFs: number; btnRadius: number;
  cardMin: number; cardRadius: number; cardAspect: number;
  cardNamePadT: number; cardNamePadX: number; cardMetaPadT: number; cardMetaPadB: number;
  title: number; meta: number; h2: number;
  // 首页 highlights
  hlCols: [number, number, number];
  dailyH: number; dailyRadius: number; dailyPadL: number; dailyPadR: number;
  dailySpanFs: number; dailyH2Fs: number; dailyPFs: number;
  dailyPlay: number; dailyPlayR: number; dailyPlayB: number;
  shortcutPad: number; shortcutGap: number; shortcutRadius: number;
  shortcutIcon: number; shortcutIconRadius: number; shortcutIconSvg: number;
  shortcutBFs: number; shortcutSmallFs: number; shortcutSmallMt: number; shortcutColumn: boolean;
  // 最近播放
  resumeCols: number; resumeGap: number; resumePad: number; resumeRadius: number;
  resumeImg: number; resumeImgRadius: number; resumeBFs: number; resumeSmallFs: number;
  recPlay: number; recPlayR: number; recPlayB: number;
  // 专注播放页
  pHeadH: number; pHeadPadV: number; pHeadPadX: number;
  pBackH: number; pBackPadX: number; pBackRadius: number; pBackFs: number; pBackGap: number;
  pTabH: number; pTabFs: number; pTabPadX: number; pTabRadius: number; pTabGap: number;
  pToolGap: number; pToolMinW: number; pToolH: number; pToolFs: number; pToolRadius: number;
  pGridColA: number; pGridColB: number; pGridPadX: number; pGridPadT: number; pGridPadB: number; pGridMaxW: number;
  pDiscVh: number; pDiscMax: number; pDiscRadius: number;
  pEyebrowFs: number; pTitleFs: number; pTitleMt: number; pTitleMb: number; pTitleLh: number;
  pArtistFs: number; pArtistMinH: number;
  pStageH: number; pLyricRow: number; pLyricFs: number; pCaptionFs: number; pCaptionSmallFs: number;
  pTimelineMt: number; pTimeFs: number; pTransportPadV: number; pTransportGap: number;
  pCtrl: number; pPlay: number; pCtrlIcon: number;
  pToolsGap: number; pToolBtnMinH: number; pToolBtnPadX: number; pToolBtnFs: number; pToolBtnRadius: number; pToolIcon: number;
};

const FULL: CarMetrics = {
  rail: 112, header: 80, pad: 24, gap: 18, mainGap: 24, mainPadB: 24,
  railPadT: 18, railPadX: 12, railPadB: 18, railGap: 12, tabsGap: 4,
  brandFs: 14, brandImg: 36, brandMb: 0, brandGap: 10, brandText: false,
  tabMinH: 66, tabFs: 18, tabIcon: 28, tabGap: 8, tabRadius: 18, tabPadV: 10,
  railPlayerMinH: 70, railPlayerFs: 16, railPlayerIcon: 26, railPlayerRadius: 16, railPlayerGap: 8,
  headPadV: 16, headGap: 24, crumbFs: 32, actionsGap: 12,
  btn: 60, headBtnRadius: 18, btnIcon: 26,
  searchW: 320, searchH: 60, searchPadX: 22, searchFs: 18, searchIcon: 24, searchRadius: 18, searchGap: 14,
  avatar: 32, avatarFs: 18,
  panelPad: 18, panelGap: 12, panelRadius: 24,
  nowheadFs: 18, qualityMinH: 40, qualityFs: 15, qualityRadius: 10, qualityPadX: 10,
  coverVh: 0.24, coverMax: 220, coverRadius: 18, expand: 44, expandIcon: 24, expandInset: 10,
  titleFs: 30, titleMb: 6, artistFs: 19, artistMinH: 36, seekH: 32, seekTrack: 4, seekThumb: 12, timeFs: 16,
  ctrl: 64, play: 84, ctrlIcon: 30,
  toolMinH: 56, toolFs: 16, toolIcon: 23, toolRadius: 14, toolGap: 8, toolPadV: 8,
  nextFs: 16, nextPadT: 14, nextMinH: 40, showNextUp: false,
  pillH: 54, pillPadX: 24, pillFs: 20, pillRadius: 16, pillGap: 10,
  secMinH: 48, secMt: 24, secMb: 14, textBtnFs: 18, textBtnMinH: 52,
  btnMinH: 54, btnFs: 19, btnRadius: 14,
  cardMin: 190, cardRadius: 18, cardAspect: 1.15,
  cardNamePadT: 14, cardNamePadX: 16, cardMetaPadT: 7, cardMetaPadB: 16,
  title: 22, meta: 17, h2: 26,
  hlCols: [1.7, 1, 1],
  dailyH: 170, dailyRadius: 20, dailyPadL: 26, dailyPadR: 90,
  dailySpanFs: 16, dailyH2Fs: 30, dailyPFs: 17,
  dailyPlay: 60, dailyPlayR: 22, dailyPlayB: 24,
  shortcutPad: 24, shortcutGap: 18, shortcutRadius: 20,
  shortcutIcon: 66, shortcutIconRadius: 20, shortcutIconSvg: 30,
  shortcutBFs: 24, shortcutSmallFs: 17, shortcutSmallMt: 12, shortcutColumn: false,
  resumeCols: 3, resumeGap: 16, resumePad: 12, resumeRadius: 16,
  resumeImg: 64, resumeImgRadius: 10, resumeBFs: 21, resumeSmallFs: 17,
  recPlay: 52, recPlayR: 12, recPlayB: 94,
  pHeadH: 80, pHeadPadV: 10, pHeadPadX: 36,
  pBackH: 60, pBackPadX: 22, pBackRadius: 18, pBackFs: 20, pBackGap: 10,
  pTabH: 56, pTabFs: 22, pTabPadX: 30, pTabRadius: 16, pTabGap: 8,
  pToolGap: 12, pToolMinW: 60, pToolH: 60, pToolFs: 18, pToolRadius: 16,
  pGridColA: 460, pGridColB: 600, pGridPadX: 40, pGridPadT: 12, pGridPadB: 28, pGridMaxW: 1440,
  pDiscVh: 0.52, pDiscMax: 460, pDiscRadius: 24,
  pEyebrowFs: 17, pTitleFs: 48, pTitleMt: 8, pTitleMb: 10, pTitleLh: 1.25,
  pArtistFs: 24, pArtistMinH: 40,
  pStageH: 176, pLyricRow: 50, pLyricFs: 26, pCaptionFs: 20, pCaptionSmallFs: 13,
  pTimelineMt: 14, pTimeFs: 18, pTransportPadV: 18, pTransportGap: 30,
  pCtrl: 72, pPlay: 92, pCtrlIcon: 34,
  pToolsGap: 12, pToolBtnMinH: 58, pToolBtnPadX: 20, pToolBtnFs: 19, pToolBtnRadius: 16, pToolIcon: 24,
};

const COMPACT: CarMetrics = {
  ...FULL,
  rail: 96, pad: 20, gap: 14, mainGap: 20, mainPadB: 20,
  railPadX: 10,
  brandFs: 12,
  tabFs: 17,
  crumbFs: 28, actionsGap: 8,
  btn: 54,
  searchW: 240, searchFs: 16,
  panelRadius: 20,
  nowheadFs: 16, titleFs: 26, artistFs: 17,
  play: 72, ctrl: 56,
  pillH: 50, pillPadX: 20, pillFs: 18,
  cardMin: 160, title: 20, meta: 16, h2: 24,
  hlCols: [1.5, 1, 1],
  dailyH: 148, dailyPadL: 20, dailyPadR: 70,
  dailyH2Fs: 26, dailyPFs: 16,
  dailyPlay: 52, dailyPlayR: 16, dailyPlayB: 20,
  shortcutPad: 18, shortcutGap: 10,
  shortcutIcon: 40, shortcutIconRadius: 12, shortcutIconSvg: 24,
  shortcutBFs: 21, shortcutSmallFs: 16, shortcutSmallMt: 6, shortcutColumn: true,
};

/** 画布宽 ≤1550 走紧凑档（原型 @media(max-width:1550px)） */
export function carMetrics(canvasW: number): CarMetrics {
  return canvasW <= 1550 ? COMPACT : FULL;
}

/** 左播放面板宽：原型 --car-dock: clamp(280px,18.5vw,356px) */
export function carDockWidth(canvasW: number): number {
  return Math.max(280, Math.min(356, Math.round(canvasW * 0.185)));
}

/** 面板封面边长：原型 min(100%,24vh,220px)（矮屏档）——vh 按逻辑画布高 720 计 */
export function carCoverSize(panelInnerW: number, M: CarMetrics, canvasH = 720): number {
  return Math.round(Math.min(panelInnerW, canvasH * M.coverVh, M.coverMax));
}

/** 专注播放页封面边长：原型 min(100%,52vh,460px) */
export function carDiscSize(colW: number, M: CarMetrics, canvasH = 720): number {
  return Math.round(Math.min(colW, canvasH * M.pDiscVh, M.pDiscMax));
}

/** 专注播放页两列间距：原型 clamp(40px,5vw,96px) */
export function carPlayerGap(canvasW: number): number {
  return Math.round(Math.max(40, Math.min(96, canvasW * 0.05)));
}

/** 配色：结构色走共享 token（与 HD/手机同源），车机专有项按原型取值 */
export const carColors = () => ({
  bg: C.bg,
  surface: C.surface,
  surface2: C.surface2,
  border: '#FFFFFF14',        // 原型生效 --border
  text: C.text,
  text2: C.text2,
  text3: T.light ? C.text3 : '#90959C', // 原型生效 --text3（HD/网页同值；手机 token 更深，车机取浅以保可读）
  brand: C.brand,
  on: C.onBrand,
  tabInk: C.brandText,            // 原型 --tab-ink（深色=品牌绿，浅色=深绿）
  heart: C.heart,
  track: T.light ? '#00000022' : '#ffffff27', // 进度槽未播段（原型 seek 渐变）
  brandTint: T.light ? '#1ED76022' : '#1ED7601f', // color-mix(brand 12%, bg)
  heartTint: T.light ? '#FF5A7622' : '#FF5A761f',
  scrim: '#11121488',             // 封面展开钮/推荐卡播放钮底
  chip: '#111214b8',              // 时长/序号角标底
  dailyScrim: ['#102923ed', '#0a1b2670', '#122a2a22'] as [string, string, string],
});
export type CarColors = ReturnType<typeof carColors>;
