// carcss.ts —— 车机 CSS 覆写层（1:1 取自 CAR 原型 car.css 的 content 段）
// 作用对象：src/hdnext 原生页面族（explore/boards/podcast/mymusic/library/search/playlist/settings…）。
// 机制：setNm2ExtraCss() 把本层追加在 NM2_CSS 之后；所有规则带 [data-nm2="shell"][data-variant="car"] 祖先作用域，
//       HD/网页形态不命中（同属性的后写规则覆盖前写规则，故本层压过 NM2_CSS 的媒体查询档）。
// 取值：全部来自 carmetrics（标准/紧凑两档），不写死常量，避免两处度量漂移。
import type { CarMetrics } from './carmetrics';

const S = '[data-nm2="shell"][data-variant="car"]';

export function carCss(M: CarMetrics): string {
  const setCols = M.cardMin <= 160 ? 2 : 3;
  const setCardMinH = M.cardMin <= 160 ? 112 : 136;
  const setCardPad = M.cardMin <= 160 ? 20 : 24;
  // 注意：垫片 len() 不支持 min()/calc()，网格用 minmax(Npx,1fr)；宽度用 px + max-width:100%
  const cardWall = `repeat(auto-fill,minmax(${M.cardMin}px,1fr))`;
  return String.raw`
${S} [data-nm2="page"]{padding:0 2px ${M.mainPadB}px}
${S} [data-nm2="page-head"]{min-height:56px;margin:0 0 20px;justify-content:flex-start;gap:16px}
${S} [data-nm2="page-title"]{display:none}
${S} [data-nm2="page-sub"]{display:none}
${S} [data-nm2="section"]{gap:${M.gap}px}
${S} [data-nm2="section-head"]{flex-direction:row;align-items:center;gap:14px;min-height:${M.secMinH}px;margin:${M.secMt}px 0 ${M.secMb}px}
${S} [data-nm2="section"][data-variant="panel"]{padding:10px 22px 12px;border-radius:18px}
${S} [data-nm2="section"][data-variant="panel"] [data-nm2="section-head"]{flex-direction:column;align-items:flex-start;gap:6px;min-height:0;margin:14px 0 12px}
${S} [data-nm2="section"][data-variant="panel"] [data-nm2="section-title"]{font-size:${M.title}px;line-height:${Math.round(M.title * 1.35)}px;font-weight:700}
${S} [data-nm2="section"][data-variant="panel"] [data-nm2="section-note"]{font-size:${M.meta}px;line-height:${Math.round(M.meta * 1.5)}px}
${S} [data-nm2="section"][data-variant="panel"] [data-nm2="setting-row"]{min-height:82px;padding:16px 0}
${S} [data-nm2="section"][data-variant="panel"] [data-nm2="pills"]{margin:4px 0 16px}
${S} [data-nm2="section-title"]{font-size:${M.h2}px;font-weight:700;letter-spacing:-0.6px}
${S} [data-nm2="section-note"]{font-size:${M.meta}px;line-height:${Math.round(M.meta * 1.5)}px}
${S} [data-nm2="section-more"]{font-size:${M.textBtnFs}px;min-height:${M.textBtnMinH}px;padding:0 12px;border-radius:12px;margin-left:auto;color:#b3b3b3}
/* 筛选胶囊：原型 .home-filters / .pillbar —— h54 r16 fs20，on=品牌底深字 */
${S} [data-nm2="pills"]{gap:${M.pillGap}px;flex-wrap:wrap}
${S} [data-nm2="pill"]{height:${M.pillH}px;padding:0 ${M.pillPadX}px;border-radius:${M.pillRadius}px;background:#1a1a1a;border:1px solid transparent}
${S} [data-nm2="pill"][data-active="1"]{background:#1ed760;color:#111214;font-weight:650}
${S} [data-nm2="pill-text"]{font-size:${M.pillFs}px;color:#b3b3b3}
${S} [data-nm2="pill"][data-active="1"] [data-nm2="pill-text"]{color:#111214;font-weight:650}
/* 统一封面卡：封面 1.15 + 名称 + 副行 + 封面右下播放钮（原型 .card / .recommend-card） */
${S} [data-nm2="cover-card"]{padding:0;border:1px solid #ffffff0e;border-radius:${M.cardRadius}px;background:#1a1a1a}
${S} [data-nm2="song-card"]{padding:0;border:1px solid #ffffff0e;border-radius:${M.cardRadius}px;background:#1a1a1a}
${S} [data-nm2="podcast-card"]{padding:0;border:1px solid #ffffff0e;border-radius:${M.cardRadius}px;background:#1a1a1a}
${S} [data-nm2="cover-wrap"]{aspect-ratio:${M.cardAspect};border-radius:0}
${S} [data-nm2="song-art"]{aspect-ratio:${M.cardAspect};border-radius:0}
${S} [data-nm2="podcast-cover"]{aspect-ratio:${M.cardAspect};min-height:0;border-radius:0}
${S} [data-nm2="cover-play"]{opacity:1;transform:translateY(0px);width:${M.recPlay}px;height:${M.recPlay}px;right:${M.recPlayR}px;bottom:${M.recPlayR}px;background:#111214bf;border:1px solid #ffffff33}
${S} [data-nm2="card-title"]{margin:0;padding:${M.cardNamePadT}px ${M.cardNamePadX}px 0;font-size:${M.title}px;font-weight:600;line-height:${Math.round(M.title * 1.35)}px}
${S} [data-nm2="card-sub"]{margin:0;padding:${M.cardMetaPadT}px ${M.cardNamePadX}px ${M.cardMetaPadB}px;font-size:${M.meta}px;line-height:${Math.round(M.meta * 1.35)}px;color:#b3b3b3}
${S} [data-nm2="song-duration"]{right:12px;top:12px;padding:5px 8px;border-radius:7px;font-size:15px;background:#111214b8}
${S} [data-nm2="product-wall"]{grid-template-columns:${cardWall};gap:${M.gap}px}
${S} [data-nm2="product-card"]{border:1px solid #ffffff0e;border-radius:${M.cardRadius}px;overflow:hidden;background:#1a1a1a}
${S} [data-nm2="product-cover"]{aspect-ratio:${M.cardAspect};border-radius:0}
/* 歌曲行：触控高度 84（原型 drawer .song-entry 90 / 主列表大字号） */
${S} [data-nm2="song-row"]{min-height:84px;padding:12px 16px;border-radius:14px;gap:16px}
${S} [data-nm2="row-index"]{width:30px;flex:0 0 30px;font-size:17px}
${S} [data-nm2="row-cover"]{width:64px;height:64px;flex:0 0 64px;border-radius:10px}
${S} [data-nm2="row-title"]{font-size:${M.title}px;font-weight:600}
${S} [data-nm2="row-sub"]{margin-top:6px;font-size:${M.meta}px}
${S} [data-nm2="row-time"]{width:56px;flex:0 0 56px;font-size:${M.meta}px}
${S} [data-nm2="row-action"]{opacity:1;width:48px;height:48px}
${S} [data-nm2="song-entry-main"]{min-height:90px;padding:12px 16px;gap:16px}
${S} [data-nm2="song-entry-cover"]{width:64px;height:64px;flex:0 0 64px;border-radius:10px}
${S} [data-nm2="song-entry-name"]{font-size:${M.title}px;line-height:${Math.round(M.title * 1.35)}px}
${S} [data-nm2="song-entry-sub"]{margin-top:6px;font-size:${M.meta}px;line-height:${Math.round(M.meta * 1.35)}px}
${S} [data-nm2="song-entry-time"]{font-size:${M.meta}px}
/* 按钮与图标钮（原型 .btn min-height 54 / fs19 / r14） */
${S} [data-nm2="btn"]{min-height:${M.btnMinH}px;padding:0 22px;border-radius:${M.btnRadius}px;border:1px solid #ffffff0e;background:#1a1a1a}
${S} [data-nm2="btn-text"]{font-size:${M.btnFs}px;font-weight:600}
${S} [data-nm2="icon-btn"]{width:48px;height:48px;flex:0 0 48px;border-radius:14px;background:#1a1a1a}
${S} [data-nm2="empty"]{min-height:160px;padding:32px;border-radius:18px;border:1px solid #ffffff0e}
${S} [data-nm2="empty-title"]{font-size:20px}
${S} [data-nm2="empty-sub"]{font-size:17px;line-height:1.7}
/* 媒体库 / 我的音乐 */
${S} [data-nm2="media-card"]{min-height:108px;padding:20px 24px;border-radius:18px}
${S} [data-nm2="media-card-icon"]{width:56px;height:56px;flex:0 0 56px;border-radius:14px}
${S} [data-nm2="media-card-title"]{font-size:23px;line-height:30px}
${S} [data-nm2="media-card-sub"]{font-size:17px;line-height:24px}
${S} [data-nm2="library-empty"]{width:360px;min-height:280px;padding:35px;border-radius:18px}
${S} [data-nm2="library-empty-title"]{font-size:22px}
${S} [data-nm2="library-empty-sub"]{font-size:17px;line-height:24px}
${S} [data-nm2="library-offline"]{height:108px;padding:20px 24px;border-radius:18px}
${S} [data-nm2="library-offline-title"]{font-size:23px}
${S} [data-nm2="library-offline-sub"]{font-size:17px}
${S} [data-nm2="library-sub"]{font-size:17px;line-height:24px}
${S} [data-nm2="mymusic-quick"]{grid-template-columns:repeat(2,minmax(0,1fr));gap:${M.gap}px}
${S} [data-nm2="quick-card"]{min-height:104px;padding:20px;border-radius:18px;gap:16px}
${S} [data-nm2="quick-top"]{width:56px;height:56px;flex:0 0 56px;border-radius:14px}
${S} [data-nm2="quick-card"] [data-nm2="quick-title"]{font-size:22px;line-height:28px}
${S} [data-nm2="quick-card"] [data-nm2="quick-sub"]{font-size:17px;line-height:24px}
${S} [data-nm2="mymusic-title"]{font-size:26px;line-height:34px}
${S} [data-nm2="mymusic-count"]{font-size:17px}
${S} [data-nm2="mymusic-import-text"]{font-size:18px}
${S} [data-nm2="playlist-grid"]{grid-template-columns:${cardWall};gap:${M.gap}px}
${S} [data-nm2="playlist-tile"]{border-radius:${M.cardRadius}px}
${S} [data-nm2="playlist-tile-cover"]{border-radius:${M.cardRadius}px}
${S} [data-nm2="playlist-tile-foot"]{padding:14px 2px 0;gap:6px}
${S} [data-nm2="playlist-tile-name"]{font-size:${M.title}px;line-height:${Math.round(M.title * 1.35)}px}
${S} [data-nm2="playlist-tile-sub"]{font-size:${M.meta}px;line-height:${Math.round(M.meta * 1.35)}px}
/* 歌单/专辑/歌手详情头（原型 .playlist-hero：cover 136 / h1 32 / p 18） */
${S} [data-nm2="detail-hero"]{min-height:180px;gap:24px;padding:20px 0 24px}
${S} [data-nm2="detail-cover"]{width:136px;height:136px;flex:0 0 136px;border-radius:16px}
${S} [data-nm2="detail-title"]{font-size:32px;line-height:40px}
${S} [data-nm2="detail-meta"]{font-size:18px;line-height:24px}
${S} [data-nm2="detail-actions"]{margin-top:18px;gap:12px}
${S} [data-nm2="pl-hero-cover"]{width:136px;height:136px;flex:0 0 136px;border-radius:16px}
${S} [data-nm2="pl-hero-title"]{font-size:32px;line-height:40px}
${S} [data-nm2="pl-hero-sub"]{font-size:18px}
${S} [data-nm2="pl-hero-kicker"]{font-size:16px}
${S} [data-nm2="pl-hero-actions"]{gap:12px;margin-top:10px}
/* 榜单 / 流派 / 播客 */
${S} [data-nm2="board-card"]{border-radius:18px}
${S} [data-nm2="board-card-art"]{min-height:160px;padding:22px;gap:12px}
${S} [data-nm2="board-source"]{font-size:16px}
${S} [data-nm2="board-name"]{font-size:26px;min-height:56px}
${S} [data-nm2="board-foot"]{min-height:58px;padding:0 20px;font-size:18px}
${S} [data-nm2="genre-card"]{height:160px;border-radius:18px}
${S} [data-nm2="genre-cn"]{font-size:30px;line-height:38px}
${S} [data-nm2="genre-en"]{font-size:14px;line-height:18px}
${S} [data-nm2="podcast-nm"]{margin:14px 16px 6px;font-size:${M.title}px}
${S} [data-nm2="podcast-ar"]{margin:0 16px 16px;font-size:${M.meta}px}
/* 最近播放页 */
${S} [data-nm2="recent-grid"]{gap:${M.gap}px}
${S} [data-nm2="recent-card"]{border-radius:${M.cardRadius}px}
${S} [data-nm2="recent-image"]{height:150px}
${S} [data-nm2="recent-info"]{padding:16px 18px;min-height:88px}
${S} [data-nm2="recent-title"]{font-size:${M.title}px}
${S} [data-nm2="recent-sub"]{margin-top:6px;font-size:${M.meta}px}
/* 搜索（原型 .search-shell h64 / input fs24 / trends min-height 82） */
${S} [data-nm2="search-box"]{height:64px;margin-bottom:24px;padding:0 20px;border-radius:18px}
${S} [data-nm2="input"]{font-size:24px}
${S} [data-nm2="hot-word"]{height:82px;padding:18px 22px;border-radius:16px;gap:14px}
${S} [data-nm2="hot-index"]{width:30px;font-size:20px}
/* 设置：3 列卡 + 82 高行（原型 .settings-grid / .settings-card / .set） */
${S} [data-nm2="settings-grid"]{grid-template-columns:repeat(${setCols},minmax(0,1fr));gap:${M.gap}px;margin-top:0}
${S} [data-nm2="settings-card"]{min-height:${setCardMinH}px;padding:${setCardPad}px;border-radius:18px;gap:18px;align-items:center}
${S} [data-nm2="settings-icon"]{width:48px;height:48px;flex:0 0 48px;margin-top:0;border-radius:14px;background:#232323}
${S} [data-nm2="settings-title"]{font-size:22px}
${S} [data-nm2="settings-sub"]{margin-top:8px;font-size:17px;line-height:1.5}
${S} [data-nm2="setting-row"]{min-height:82px;padding:16px 22px;gap:18px}
${S} [data-nm2="setting-label"]{font-size:21px;font-weight:600;line-height:1.4}
${S} [data-nm2="setting-help"]{font-size:17px;line-height:1.6;max-width:640px}
${S} [data-nm2="setting-value"]{max-width:400px;font-size:17px;line-height:1.5}
${S} [data-nm2="switch"]{width:52px;height:30px;flex:0 0 52px;padding:3px}
${S} [data-nm2="switch-dot"]{width:24px;height:24px}
${S} [data-nm2="ux-group"]{padding:0 22px;margin:0 0 20px;border-radius:18px}
${S} [data-nm2="set"]{min-height:82px;padding:16px 0}
${S} [data-nm2="k"]{font-size:21px}
${S} [data-nm2="v"]{font-size:17px}
${S} [data-nm2="field-label"]{font-size:17px}
${S} [data-nm2="field-input"]{height:56px;padding:0 16px;border-radius:12px;font-size:20px}
${S} [data-nm2="form"]{width:640px;max-width:100%;padding:28px;border-radius:20px;gap:18px}
${S} [data-nm2="sys-form"]{gap:18px;width:640px;max-width:100%}
${S} [data-nm2="form-status"]{font-size:17px}
${S} [data-nm2="text-btn-text"]{font-size:18px}
${S} [data-nm2="server-hero"]{padding:24px;border-radius:18px;gap:20px;margin:0 0 20px}
${S} [data-nm2="server-hero-name"]{font-size:26px}
${S} [data-nm2="server-hero-host"]{font-size:17px}
${S} [data-nm2="server-status"]{font-size:17px}
${S} [data-nm2="source-tools"]{gap:12px;margin:0 0 20px}
${S} [data-nm2="source-row"]{min-height:82px;padding:16px 0}
${S} [data-nm2="src-name"]{font-size:20px}
${S} [data-nm2="src-sub"]{font-size:16px;line-height:1.5}
${S} [data-nm2="src-ver"]{font-size:16px}
${S} [data-nm2="src-state"]{font-size:16px}
${S} [data-nm2="src-plat"]{font-size:14px;padding:3px 9px}
${S} [data-nm2="src-ic"]{flex:0 0 48px}
${S} [data-nm2="conn-card"]{border-radius:18px;padding:20px}
${S} [data-nm2="prov-tabs"]{gap:${M.pillGap}px}
${S} [data-nm2="prov-list-row"]{min-height:76px;padding:14px 18px}
${S} [data-nm2="provider-discovery"]{padding-bottom:40px}
/* 弹窗（原型 .dialog：min(760px,100%) / padding 28 / r24 / 行 76） */
${S} [data-nm2="modal-backdrop"]{padding:24px}
${S} [data-nm2="modal"]{width:760px;max-width:100%;max-height:92%;padding:28px;border-radius:24px}
${S} [data-nm2="modal-head"]{margin:0 0 20px}
${S} [data-nm2="modal-title"]{font-size:28px;line-height:36px}
${S} [data-nm2="modal"] [data-nm2="setting-row"]{min-height:76px;padding:18px 0;gap:18px}
${S} [data-nm2="modal"] [data-nm2="setting-label"]{font-size:22px}
${S} [data-nm2="modal"] [data-nm2="setting-help"]{font-size:17px;line-height:1.5}
`;
}
