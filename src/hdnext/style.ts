import { Platform } from 'react-native';

/** Docker Web HD 设计层。只负责新 UI；业务数据仍走 services/state/lxengine。 */
export const NM2_STYLE_ID = 'nm2-docker-hd';
export const NM2_CSS = String.raw`
[data-nm2="shell"]{
  --nm2-bg:#121212;--nm2-rail:#121212;--nm2-surface:#1a1a1a;--nm2-elev:#232323;
  --nm2-hover:#2a2a2a;--nm2-text:#fff;--nm2-text2:#b3b3b3;--nm2-text3:#989898;
  --nm2-brand:#1ed760;--nm2-onbrand:#06130b;--nm2-border:rgba(255,255,255,.055);
  --nm2-pill-on:#fff;--nm2-pill-on-text:#121212;
  --nm2-shadow:0 18px 45px rgba(0,0,0,.22);
  /* 1203 全局固定样式：页面节奏、圆角与卡片尺寸统一从这里取，不要在单页里另写一套 */
  --nm2-page-gap:22px;--nm2-section-gap:14px;--nm2-card-gap:18px;
  --nm2-radius-sm:8px;--nm2-radius-md:12px;--nm2-radius-lg:16px;--nm2-radius-xl:22px;
  --nm2-card-pad:20px;--nm2-card-min:100px;--nm2-motion:180ms;
  display:grid!important;grid-template-columns:216px minmax(0,1fr);grid-template-rows:74px minmax(0,1fr) 100px;
  width:100%;height:100%;min-width:0;min-height:0;overflow:hidden;background:var(--nm2-bg);color:var(--nm2-text);
  font-family:-apple-system,BlinkMacSystemFont,"SF Pro Text","Segoe UI Variable Text","Segoe UI",system-ui,"PingFang SC",sans-serif;
}
[data-nm2="shell"][data-theme="light"]{--nm2-bg:#f6f7f9;--nm2-rail:#f0f1f4;--nm2-surface:#fff;--nm2-elev:#e9ebef;--nm2-hover:#e1e4e9;--nm2-text:#20242a;--nm2-text2:#5c626c;--nm2-text3:#8a9099;--nm2-border:rgba(20,25,30,.09);--nm2-shadow:0 18px 45px rgba(25,35,45,.10);--nm2-pill-on:#253b2e;--nm2-pill-on-text:#fff}
[data-nm2="shell"][data-theme="black"]{--nm2-bg:#000;--nm2-rail:#000;--nm2-surface:#111;--nm2-elev:#1b1b1b;--nm2-hover:#242424}
[data-nm2="shell"][data-layout="plain"]{display:flex!important;flex-direction:column}
[data-nm2="shell"] *{box-sizing:border-box}
[data-nm2="sidebar"]{grid-column:1;grid-row:1/4;z-index:8;min-height:0;padding:25px 15px 12px;background:var(--nm2-rail);border-right:1px solid var(--nm2-border);display:flex;flex-direction:column}
[data-nm2="brand"]{height:45px;padding:0 13px;margin-bottom:24px;display:flex;flex-direction:row;align-items:center;gap:9px;cursor:pointer}
[data-nm2="brand"] [data-nm2="brand-mark"]{width:26px;height:26px;border-radius:7;flex:0 0 26px}
[data-nm2="brand-name"]{font-size:21px;line-height:26px;font-weight:750;letter-spacing:-.8px;color:var(--nm2-text)}
[data-nm2="brand-badge"]{align-self:flex-start;margin-top:1px;padding:1px 4px;border-radius:4px;background:rgba(30,215,96,.13);color:var(--nm2-brand);font-size:8px;font-weight:800}
[data-nm2="nav-scroll"]{flex:1;min-height:0}
[data-nm2="nav-group"]{margin-bottom:8px}
[data-nm2="nav-label"]{padding:23px 16px 10px;margin:0;color:var(--nm2-text3);font-size:10px;font-weight:600;letter-spacing:1px}
[data-nm2="nav-item"]{min-height:48px;margin:2px 0;padding:0 16px;border-radius:8px;display:flex;flex-direction:row;align-items:center;gap:14px;color:var(--nm2-text2);cursor:pointer;transition:background .15s,color .15s,transform .15s}
[data-nm2="nav-item"]:hover{background:var(--nm2-surface);color:var(--nm2-text)}
[data-nm2="nav-item"][data-active="1"]{background:var(--nm2-elev);color:var(--nm2-text);font-weight:600}
[data-nm2="nav-text"]{font-size:15px;color:inherit;white-space:nowrap}
[data-nm2="nav-item"][data-active="1"] [data-nm2="nav-text"]{color:var(--nm2-text)}
[data-nm2="side-foot"]{padding:15px 12px 0;border-top:1px solid var(--nm2-border);color:var(--nm2-text3);font-size:10px;line-height:16px}
[data-nm2="side-foot"] *{color:var(--nm2-text3)}
[data-nm2="topbar"]{grid-column:2;grid-row:1;z-index:12;min-width:0;height:74px;padding:0 30px;background:var(--nm2-bg);border-bottom:0;display:flex;flex-direction:row;align-items:center;gap:24px}
[data-nm2="crumb"]{min-width:0;display:flex;flex-direction:row;align-items:center;gap:10px}
[data-nm2="crumb-title"]{max-width:330px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--nm2-text2);font-size:14px;font-weight:500}
[data-nm2="top-spacer"]{flex:1}
[data-nm2="global-search"]{flex:1;max-width:420px;min-width:150px;height:44px;padding:0 17px;border:1px solid transparent;border-radius:24px;background:var(--nm2-elev);display:flex;flex-direction:row;align-items:center;gap:11px;color:var(--nm2-text2);cursor:pointer}
[data-nm2="global-search"]:hover{border-color:rgba(30,215,96,.38);background:var(--nm2-elev)}
[data-nm2="search-placeholder"]{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:14px;color:var(--nm2-text3)}
[data-nm2="kbd"]{padding:2px 5px;border:1px solid var(--nm2-border);border-radius:5px;font-size:9px;color:var(--nm2-text3);white-space:nowrap}
[data-nm2="icon-btn"]{width:42px;height:42px;flex:0 0 42px;border-radius:50%;display:flex;align-items:center;justify-content:center;color:var(--nm2-text2);cursor:pointer;transition:background .15s,color .15s,transform .12s}
[data-nm2="icon-btn"]:hover{background:var(--nm2-elev);color:var(--nm2-text)}
[data-nm2="icon-btn"]:active{transform:scale(.94)}
[data-nm2="avatar"]{width:38px;height:38px;flex:0 0 38px;border-radius:50%;background:#303030;color:#ddd;display:flex;align-items:center;justify-content:center;font-size:15px;font-weight:700;cursor:pointer;overflow:hidden}
[data-theme="light"] [data-nm2="avatar"]{background:#dbe3e9;color:#4b5864}
[data-nm2="content"]{grid-column:2;grid-row:2;min-width:0;min-height:0;overflow:hidden;background:var(--nm2-bg);position:relative}
[data-nm2="route"]{height:100%;min-height:0}
[data-nm2="page"]{padding:20px 30px 40px;min-width:0;gap:var(--nm2-page-gap)}
[data-nm2="page-head"]{min-height:58px;display:flex;flex-direction:row;align-items:center;justify-content:space-between;gap:20px}
[data-nm2="page-title"]{color:var(--nm2-text);font-size:29px;line-height:37px;font-weight:750;letter-spacing:-.8px}
[data-nm2="page-sub"]{margin-top:4px;color:var(--nm2-text2);font-size:12px;line-height:18px}
[data-nm2="section"]{min-width:0;display:flex;flex-direction:column;gap:var(--nm2-section-gap);margin:0}
[data-nm2="section-head"]{display:flex;flex-direction:column;gap:6px;min-height:0}
[data-nm2="section-title"]{color:var(--nm2-text);font-size:18px;font-weight:550;letter-spacing:-.25px;margin:0}
[data-nm2="section-note"]{color:var(--nm2-text2);font-size:13px;line-height:1.7;margin:0}
[data-nm2="section-more"]{align-self:flex-end;color:var(--nm2-text3);font-size:12px;cursor:pointer}
[data-nm2="section-more"]:hover{color:var(--nm2-brand)}
[data-nm2="pills"]{display:flex;flex-direction:row;flex-wrap:wrap;gap:8px;min-width:0}
[data-nm2="pill"]{height:34px;padding:0 16px;border:1px solid transparent;border-radius:999px;background:var(--nm2-surface);display:flex;align-items:center;justify-content:center;cursor:pointer;color:var(--nm2-text2);transition:all .15s}
[data-nm2="pill"]:hover{background:var(--nm2-elev);color:var(--nm2-text)}
[data-nm2="pill"][data-active="1"]{background:var(--nm2-pill-on);color:var(--nm2-pill-on-text);font-weight:650}
[data-nm2="pill-text"]{font-size:12px;color:var(--nm2-text2);white-space:nowrap}
[data-nm2="pill"][data-active="1"] [data-nm2="pill-text"]{color:var(--nm2-pill-on-text)}
[data-nm2="intro"]{display:flex;flex-direction:row;align-items:center;justify-content:space-between;gap:20px}
[data-nm2="greeting"]{color:var(--nm2-text);font-size:26px;font-weight:700;letter-spacing:-.5px}
[data-nm2="greeting-sub"]{margin-top:3px;color:var(--nm2-text2);font-size:12px}
[data-nm2="grid"]{display:grid!important;gap:14px;min-width:0;grid-template-columns:repeat(auto-fill,minmax(min(100%,184px),1fr))}
[data-nm2="grid"][data-variant="wide"]{grid-template-columns:repeat(auto-fill,minmax(230px,1fr))}
[data-nm2="grid"][data-variant="two"]{grid-template-columns:repeat(2,minmax(0,1fr))}
[data-nm2="grid"][data-variant="three"]{grid-template-columns:repeat(3,minmax(0,1fr))}
[data-nm2="grid"][data-variant="four"]{grid-template-columns:repeat(4,minmax(0,1fr))}
[data-nm2="grid"][data-variant="six"]{grid-template-columns:repeat(6,minmax(0,1fr))}
[data-nm2="grid"][data-variant="podcast"]{grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}
[data-nm2="grid"][data-variant="one"]{grid-template-columns:minmax(0,1fr)}
[data-nm2="grid"][data-variant="songs"]{grid-template-columns:repeat(auto-fill,minmax(min(100%,184px),1fr));gap:14px}
[data-nm2="home-intro"]{display:flex;flex-direction:row;align-items:center;gap:16px;margin:0 0 16px}
[data-nm2="greeting"]{display:none;flex:1;color:var(--nm2-text);font-size:26px;line-height:34px;font-weight:650;letter-spacing:-.8px}
[data-nm2="home-highlights"]{display:grid!important;grid-template-columns:minmax(0,1.45fr) minmax(0,1fr);gap:14px;min-width:0;margin-bottom:25px}
[data-nm2="daily-feature"]{position:relative;height:216px;overflow:hidden;border-radius:17px;background:#0f1f19;color:#fff;border:1px solid #dbe7d915;cursor:pointer}
[data-nm2="daily-art"]{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center 60%;filter:saturate(.95) contrast(1.03) brightness(.9);z-index:0}
[data-nm2="daily-shade"]{position:absolute;inset:0;background:linear-gradient(90deg,#09251cec 0%,#10251d66 42%,#10251d38 70%,#0e1f183d 100%);z-index:1}
[data-nm2="daily-open"]{position:absolute;left:28px;right:28px;bottom:72px;display:flex;flex-direction:column;gap:7px;z-index:2}
[data-nm2="daily-kicker"]{font-size:10px;letter-spacing:.08em;color:#deedff}
[data-nm2="daily-title"]{margin:13px 0 7px;font-size:35px;font-weight:650;line-height:1.25;letter-spacing:-.045em;color:#fff}
[data-nm2="daily-desc"]{font-size:12px;color:#d4e7ff}
[data-nm2="daily-play"]{position:absolute;bottom:25px;left:28px;display:flex;flex-direction:row;align-items:center;gap:7px;min-height:34px;padding:0 16px;border-radius:20px;background:var(--nm2-brand);color:#121212;font-size:11px;font-weight:650;box-shadow:0 4px 12px #0002;z-index:2}
[data-nm2="daily-play"]:hover{filter:brightness(1.1)}
[data-nm2="daily-play-text"]{color:#121212}
[data-nm2="listening-picks"]{display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}
[data-nm2="listening-pick"]{position:relative;isolation:isolate;overflow:hidden;padding:19px 16px;border-radius:14px;text-align:left;background:linear-gradient(125deg,#1f6b5c,#142647);color:#fff;border:1px solid #d1dfcc0f;cursor:pointer}
[data-nm2="listening-pick"][data-variant="love"]{background:linear-gradient(125deg,#5c297a,#1f3861)}
[data-nm2="listening-pick"][data-variant="classic"]{background:linear-gradient(125deg,#80381f,#381a2e)}
[data-nm2="listening-pick"][data-variant="recent"]{background:linear-gradient(125deg,#146b85,#1f2e47)}
[data-nm2="pick-copy"]{display:grid;gap:8px;position:relative;z-index:1;min-width:0}
[data-nm2="quick-title"]{color:#fff;font-size:15px;font-weight:600;letter-spacing:-.03em}
[data-nm2="quick-sub"]{font-size:10px;color:#ffffffc4}
[data-nm2="quick-img"]{position:absolute;width:76px;height:76px;right:-8px;bottom:-8px;object-fit:cover;border-radius:8px;transform:rotate(13deg);opacity:.88;z-index:-1;box-shadow:-12px -8px 25px #0002}
[data-theme="light"] [data-nm2="quick-title"],[data-theme="black"] [data-nm2="quick-title"]{color:var(--nm2-text)}
[data-theme="light"] [data-nm2="quick-sub"],[data-theme="black"] [data-nm2="quick-sub"]{color:var(--nm2-text3)}
[data-theme="light"] [data-nm2="cover-card"],[data-theme="light"] [data-nm2="song-card"],[data-theme="light"] [data-nm2="recent-card"],[data-theme="light"] [data-nm2="podcast-card"]{--tint-rgb:214,221,227;background:linear-gradient(155deg,rgba(var(--tint-rgb),.34),rgba(var(--tint-rgb),.10) 55%,#fff);border-color:rgba(var(--tint-rgb),.45)}
[data-nm2="cover-card"]{min-width:0;cursor:pointer;--tint-rgb:40,40,40;padding:10px;border:1px solid rgba(var(--tint-rgb),.24);border-radius:12px;background:linear-gradient(180deg,rgba(var(--tint-rgb),.10) 0%,rgba(var(--tint-rgb),.22) 72%,rgba(var(--tint-rgb),.30) 100%),var(--nm2-surface)}
[data-nm2="cover-wrap"]{aspect-ratio:1.3;border-radius:10px;overflow:hidden;background:var(--nm2-elev);position:relative;box-shadow:0 5px 18px rgba(0,0,0,.16);transition:transform .18s,box-shadow .18s}
[data-nm2="cover-card"]:hover [data-nm2="cover-wrap"]{transform:translateY(-3px);box-shadow:var(--nm2-shadow)}
[data-nm2="cover"]{width:100%;height:100%;background:var(--nm2-elev)}
[data-nm2="cover-fallback"]{width:100%;height:100%;display:flex;align-items:center;justify-content:center;background:linear-gradient(145deg,var(--nm2-elev),var(--nm2-surface));color:var(--nm2-text3)}
[data-nm2="cover-play"]{position:absolute;right:11px;bottom:11px;width:39px;height:39px;border-radius:50%;background:var(--nm2-brand);display:flex;align-items:center;justify-content:center;opacity:0;transform:translateY(5px);transition:opacity .16s,transform .16s;box-shadow:0 8px 22px rgba(0,0,0,.32)}
[data-nm2="cover-card"]:hover [data-nm2="cover-play"],[data-nm2="song-card"]:hover [data-nm2="cover-play"],[data-nm2="podcast-card"]:hover [data-nm2="cover-play"]{opacity:1;transform:translateY(0)}
[data-nm2="card-title"]{margin:11px 0 0;padding:0 2px;color:var(--nm2-text);font-size:15px;font-weight:550;line-height:20px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
[data-nm2="card-sub"]{margin:4px 0 0;padding:0 2px;color:var(--nm2-text2);font-size:12px;line-height:16px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
[data-nm2="song-card"]{min-width:0;cursor:pointer;--tint-rgb:40,40,40;padding:10px;border:1px solid rgba(var(--tint-rgb),.24);border-radius:12px;background:linear-gradient(180deg,rgba(var(--tint-rgb),.10) 0%,rgba(var(--tint-rgb),.22) 72%,rgba(var(--tint-rgb),.30) 100%),var(--nm2-surface)}
[data-nm2="song-art"]{aspect-ratio:1.3;border-radius:10px;overflow:hidden;background:var(--nm2-elev);position:relative}
[data-nm2="song-duration"]{position:absolute;right:7px;top:7px;padding:3px 6px;border-radius:6px;background:rgba(0,0,0,.58);color:#fff;font-size:9px}
[data-nm2="home-bottom"]{display:flex!important;flex-direction:column;gap:28px}
[data-nm2="recent-grid"]{display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px}
[data-nm2="recent-card"]{--tint-rgb:40,40,40;border-radius:12px;overflow:hidden;text-align:left;display:flex;flex-direction:column;background:linear-gradient(180deg,rgba(var(--tint-rgb),.10) 0%,rgba(var(--tint-rgb),.22) 72%,rgba(var(--tint-rgb),.30) 100%),var(--nm2-surface);border:1px solid rgba(var(--tint-rgb),.24);cursor:pointer}
[data-nm2="recent-card"]:hover{background:linear-gradient(180deg,rgba(var(--tint-rgb),.14) 0%,rgba(var(--tint-rgb),.28) 72%,rgba(var(--tint-rgb),.38) 100%),var(--nm2-elev)}
[data-nm2="recent-image"]{position:relative;width:100%;height:113px;overflow:hidden}
[data-nm2="heart-art"]{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:#00000024}
[data-nm2="recent-info"]{padding:13px 16px;min-height:73px}
[data-nm2="recent-title"]{color:var(--nm2-text);font-size:18px;font-weight:550;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
[data-nm2="recent-sub"]{margin-top:5px;color:var(--nm2-text3);font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
[data-nm2="mini-list"]{gap:5px}
[data-nm2="song-row"]{min-width:0;min-height:72px;padding:10px 14px;border-radius:12px;display:flex;flex-direction:row;align-items:center;gap:14px;cursor:pointer;color:var(--nm2-text2);transition:background .12s}
[data-nm2="song-row"]:hover{background:var(--nm2-surface)}
[data-nm2="song-row"][data-active="1"]{background:rgba(30,215,96,.08)}
[data-nm2="row-index"]{width:24px;flex:0 0 24px;text-align:center;color:var(--nm2-text3);font-size:14px;font-variant-numeric:tabular-nums}
[data-nm2="row-cover"]{width:54px;height:54px;flex:0 0 54px;border-radius:7px;overflow:hidden;background:var(--nm2-elev)}
[data-nm2="row-main"]{flex:1;min-width:0}
[data-nm2="row-title"]{color:var(--nm2-text);font-size:16px;font-weight:550;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
[data-nm2="row-title"][data-active="1"]{color:var(--nm2-brand)}
[data-nm2="row-sub"]{margin-top:4px;color:var(--nm2-text3);font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
[data-nm2="row-album"]{width:180px;flex:0 0 180px;color:var(--nm2-text3);font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
[data-nm2="row-time"]{width:44px;flex:0 0 44px;text-align:right;color:var(--nm2-text3);font-size:13px;font-variant-numeric:tabular-nums}
[data-nm2="row-action"]{opacity:0;width:30px;height:30px;display:flex;align-items:center;justify-content:center}
[data-nm2="song-row"]:hover [data-nm2="row-action"]{opacity:1}
[data-nm2="empty"]{min-height:150px;padding:28px;border:1px dashed var(--nm2-border);border-radius:15px;background:var(--nm2-surface);display:flex;align-items:center;justify-content:center;gap:9px;text-align:center}
[data-nm2="empty-title"]{color:var(--nm2-text);font-size:14px;font-weight:650}
[data-nm2="empty-sub"]{color:var(--nm2-text3);font-size:11px;line-height:18px}
[data-nm2="spinner"]{width:22px;height:22px;border:2px solid var(--nm2-elev);border-top-color:var(--nm2-brand);border-radius:50%;animation:nm2spin .8s linear infinite}
@keyframes nm2spin{to{transform:rotate(360deg)}}
[data-nm2="genre-card"]{height:146px;border-radius:18px;overflow:hidden;position:relative;cursor:pointer;background:linear-gradient(160deg,rgba(var(--tone,120,120,120),.26) 0%,rgba(var(--tone,120,120,120),.38) 55%,rgba(var(--tone,120,120,120),.48) 100%),var(--nm2-surface);border:0;transition:transform .16s}
[data-nm2="genre-card"]:hover{transform:translateY(-3px)}
[data-nm2="genre-art"]{position:absolute;top:1px;right:0;bottom:1px;left:auto;width:105px;height:calc(100% - 2px);object-fit:cover;object-position:center;opacity:1;z-index:0;-webkit-mask-image:linear-gradient(90deg,transparent 0%,#000 26%);mask-image:linear-gradient(90deg,transparent 0%,#000 26%)}
[data-nm2="genre-shade"]{position:absolute;left:16px;right:110px;bottom:13px;top:auto;background:none;padding:0;display:flex;flex-direction:column;gap:9px;z-index:1}
[data-nm2="genre-en"]{position:static;color:#fff;opacity:.72;font-size:9px;line-height:11px;font-weight:600;letter-spacing:.14em;white-space:nowrap}
[data-nm2="genre-cn"]{position:static;margin:0;color:#fff;font-size:20px;line-height:28px;font-weight:600;letter-spacing:-.02em;text-shadow:0 2px 12px #0006}
[data-nm2="board-card"]{border-radius:12px;overflow:hidden;background:var(--nm2-surface);border:1px solid var(--nm2-border);cursor:pointer;transition:transform .16s,box-shadow .16s}
[data-nm2="board-card"]:hover{transform:translateY(-3px);box-shadow:var(--nm2-shadow)}
[data-nm2="board-card-art"]{min-height:110px;padding:18px;display:flex;flex-direction:column;align-items:flex-start;justify-content:center;gap:12px;color:#fff;position:relative;overflow:hidden}
[data-nm2="board-source"]{color:rgba(255,255,255,.72);font-size:11px}
[data-nm2="board-name"]{margin:0;color:#fff;font-size:17px;font-weight:650;line-height:1.35;min-height:44px}
[data-nm2="board-art-icon"]{position:absolute;right:-10px;bottom:-20px;opacity:.12;transform:rotate(-10deg);pointer-events:none}
[data-nm2="board-foot"]{display:flex;flex-direction:row;align-items:center;justify-content:space-between;padding:10px 16px;color:var(--nm2-text2);font-size:11px}
[data-nm2="podcast-card"]{--tint-rgb:40,40,40;min-width:0;padding:10px 10px 12px;border:1px solid rgba(var(--tint-rgb),.24);border-radius:12px;background:linear-gradient(180deg,rgba(var(--tint-rgb),.10) 0%,rgba(var(--tint-rgb),.22) 72%,rgba(var(--tint-rgb),.30) 100%),var(--nm2-surface);text-align:left;cursor:pointer;transition:background .15s,transform .15s}
[data-nm2="podcast-card"]:hover{background:linear-gradient(180deg,rgba(var(--tint-rgb),.14) 0%,rgba(var(--tint-rgb),.28) 72%,rgba(var(--tint-rgb),.38) 100%),var(--nm2-elev);transform:translateY(-2px)}
[data-nm2="podcast-cover"]{position:relative;overflow:hidden;min-height:110px;aspect-ratio:1.7;border-radius:8px}
[data-nm2="podcast-art"]{position:absolute;right:2px;top:15px;opacity:.23;transform:rotate(12deg)}
[data-nm2="podcast-nm"]{display:block;margin:10px 2px 5px;color:var(--nm2-text);font-size:14px;font-weight:600;line-height:1.4;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
[data-nm2="podcast-ar"]{display:block;margin:0 2px;color:var(--nm2-text3);font-size:10px;line-height:1.5;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
[data-nm2="detail-hero"]{min-height:196px;display:flex;flex-direction:row;align-items:flex-end;gap:25px;padding:12px 0 20px}
[data-nm2="detail-cover"]{width:176px;height:176px;flex:0 0 176px;border-radius:14px;overflow:hidden;background:var(--nm2-elev);box-shadow:var(--nm2-shadow)}
[data-nm2="detail-copy"]{flex:1;min-width:0;padding-bottom:4px}
[data-nm2="detail-title"]{margin-top:8px;color:var(--nm2-text);font-size:36px;line-height:44px;font-weight:700;letter-spacing:-.8px}
[data-nm2="detail-meta"]{margin-top:9px;color:var(--nm2-text2);font-size:16px;line-height:22px}
[data-nm2="detail-actions"]{margin-top:16px;display:flex;flex-direction:row;align-items:center;gap:10px;flex-wrap:wrap}
[data-nm2="btn"]{min-height:56px;padding:0 24px;border:1px solid var(--nm2-border);border-radius:28px;background:var(--nm2-surface);display:flex;flex-direction:row;align-items:center;justify-content:center;gap:10px;color:var(--nm2-text);cursor:pointer;transition:background .14s,transform .12s}
[data-nm2="btn"]:hover{background:var(--nm2-elev)}
[data-nm2="btn"]:active{transform:scale(.97)}
[data-nm2="btn"][data-variant="primary"]{border-color:var(--nm2-brand);background:var(--nm2-brand);color:var(--nm2-onbrand)}
[data-nm2="btn"][data-variant="primary"]:hover{background:#37e477}
[data-nm2="btn"][data-variant="danger"]{color:#ff6b75}
[data-nm2="btn-text"]{color:var(--nm2-text);font-size:17px;font-weight:600;white-space:nowrap}
[data-nm2="btn"][data-variant="primary"] [data-nm2="btn-text"]{color:var(--nm2-onbrand)}
[data-nm2="song-list"]{min-width:0;gap:2px}
[data-nm2="search-box"]{height:52px;padding:0 16px;border:1px solid var(--nm2-border);border-radius:14px;background:var(--nm2-surface);display:flex;flex-direction:row;align-items:center;gap:11px}
[data-nm2="search-box"]:focus-within{border-color:var(--nm2-brand);box-shadow:inset 0 0 0 1px var(--nm2-brand),0 0 0 3px rgba(30,215,96,.12)}
[data-nm2="input"]{flex:1;min-width:0;height:100%;border:0;outline:none;background:transparent;color:var(--nm2-text);font-size:14px}
[data-nm2="hot-word"]{height:50px;padding:0 15px;border-radius:11px;background:var(--nm2-surface);display:flex;flex-direction:row;align-items:center;gap:13px;cursor:pointer}
[data-nm2="hot-word"]:hover{background:var(--nm2-elev)}
[data-nm2="hot-index"]{width:23px;color:#ab98df;font-size:14px;font-weight:750}
[data-nm2="artist-card"]{align-items:center;text-align:center;cursor:pointer;min-width:0}
[data-nm2="artist-art"]{width:100%;aspect-ratio:1;border-radius:50%;overflow:hidden;background:var(--nm2-elev)}
[data-nm2="library-sub"]{margin:6px 0 0;color:var(--nm2-text2);font-size:15px;line-height:21px}
/* 媒体库统一卡：Docker Web .media-card —— 2 列、100 高、48 图标、19/13 文案 */
[data-nm2="media-card"]{width:100%;min-height:var(--nm2-card-min);padding:var(--nm2-card-pad);border:1px solid var(--nm2-border);border-radius:var(--nm2-radius-md);background:var(--nm2-surface);display:flex;flex-direction:row;align-items:center;gap:16px;cursor:pointer;text-align:left;transition:background var(--nm2-motion),border-color var(--nm2-motion)}
[data-nm2="media-card"]:hover{background:var(--nm2-elev);border-color:rgba(255,255,255,.16)}
[data-nm2="media-card-icon"]{width:48px;height:48px;flex:0 0 48px;border-radius:11px;display:flex;align-items:center;justify-content:center;background:#262626;color:#ddd}
[data-nm2="media-card"][data-variant="public"] [data-nm2="media-card-icon"]{background:rgba(30,215,96,.12);color:var(--nm2-brand)}
[data-nm2="media-card"][data-variant="cloud"] [data-nm2="media-card-icon"]{background:rgba(96,165,250,.14);color:#8bbcfb}
[data-nm2="media-card"][data-variant="local"] [data-nm2="media-card-icon"]{background:rgba(255,255,255,.06);color:#c9c9c9}
[data-nm2="media-card"][data-variant="add"] [data-nm2="media-card-icon"]{background:rgba(30,215,96,.10);color:var(--nm2-brand)}
[data-nm2="media-card-copy"]{flex:1;min-width:0;display:flex;flex-direction:column;gap:7px}
[data-nm2="media-card-title"]{color:var(--nm2-text);font-size:19px;line-height:24px;font-weight:600;letter-spacing:-.3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
[data-nm2="media-card-sub"]{color:var(--nm2-text3);font-size:13px;line-height:18px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
[data-nm2="media-card"] > [data-nm2="media-card-arrow"]{flex:0 0 auto;color:var(--nm2-text3)}
[data-theme="light"] [data-nm2="media-card"]{background:#fff;border-color:rgba(20,25,30,.10)}
[data-theme="light"] [data-nm2="media-card-icon"]{background:#eef1f4;color:#485563}
[data-nm2="library-empty"]{width:280px;max-width:100%;min-height:252px;padding:35px 25px;border-radius:18px;border:1px solid var(--nm2-border);background:var(--nm2-surface);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;text-align:center}
[data-nm2="library-empty-title"]{color:var(--nm2-text);font-size:18px;font-weight:600;letter-spacing:-.3px}
[data-nm2="library-empty-sub"]{color:var(--nm2-text3);font-size:12px;line-height:18px;text-align:center}
[data-nm2="library-offline"]{width:100%;height:100px;margin-top:0;padding:22px;border-radius:16px;border:1px solid var(--nm2-border);background:var(--nm2-surface);display:flex;flex-direction:row;align-items:center;gap:16px;cursor:pointer;transition:background .16s,border-color .16s}
[data-nm2="library-offline"]:hover{background:var(--nm2-elev);border-color:rgba(255,255,255,.16)}
[data-nm2="library-offline-copy"]{display:flex;flex-direction:column;gap:5px;flex:1;min-width:0}
[data-nm2="library-offline-title"]{color:var(--nm2-text);font-size:20px;font-weight:600}
[data-nm2="library-offline-sub"]{color:var(--nm2-text3);font-size:13px}
[data-theme="light"] [data-nm2="library-offline"]{border-color:rgba(20,25,30,.10)}
[data-theme="light"] [data-nm2="library-offline"]:hover{background:rgba(20,25,30,.03);border-color:rgba(20,25,30,.18)}
[data-theme="light"] [data-nm2="library-empty"]{background:#fff;border-color:rgba(20,25,30,.08)}
/* 我的音乐：与 Docker Web #pg-mymusic 同节奏 —— 4 快捷卡(2×2,86 高) + 4 列歌单墙 */
[data-nm2="mymusic-quick"]{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin:0}
[data-nm2="quick-card"]{min-height:86px;padding:16px 18px;border:1px solid var(--nm2-border);border-radius:var(--nm2-radius-md);background:var(--nm2-surface);display:flex;flex-direction:row;align-items:center;gap:14px;cursor:pointer;text-align:left;transition:background var(--nm2-motion),border-color var(--nm2-motion)}
[data-nm2="quick-card"]:hover{background:var(--nm2-elev);border-color:rgba(255,255,255,.14)}
[data-nm2="quick-top"]{width:46px;height:46px;flex:0 0 46px;border-radius:11px;background:rgba(30,215,96,.10);display:flex;align-items:center;justify-content:center}
[data-nm2="quick-card"][data-variant="recent"] [data-nm2="quick-top"]{background:rgba(184,167,239,.13);color:#ad95eb}
[data-nm2="quick-card"][data-variant="favorite"] [data-nm2="quick-top"]{background:rgba(238,175,199,.13);color:#ed9cbb}
[data-nm2="quick-card"][data-variant="local"] [data-nm2="quick-top"]{background:rgba(255,255,255,.06)}
[data-nm2="quick-copy"]{min-width:0;display:flex;flex-direction:column;justify-content:center;gap:6px}
[data-nm2="quick-card"] [data-nm2="quick-title"]{color:var(--nm2-text);font-size:17px;line-height:22px;font-weight:600;letter-spacing:-.3px}
[data-nm2="quick-card"] [data-nm2="quick-sub"]{color:var(--nm2-text3);font-size:11px;line-height:16px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
[data-nm2="mymusic-section"]{margin:0;display:flex;flex-direction:column;gap:18px}
[data-nm2="mymusic-head"]{display:flex;flex-direction:row;align-items:center;gap:10px}
[data-nm2="mymusic-title"]{color:var(--nm2-text);font-size:23px;line-height:30px;font-weight:650;letter-spacing:-.4px}
[data-nm2="mymusic-count"]{color:var(--nm2-text3);font-size:13px}
[data-nm2="mymusic-import"]{margin-left:auto;display:flex;flex-direction:row;align-items:center;gap:5px;cursor:pointer;padding:6px 0}
[data-nm2="mymusic-import-text"]{color:var(--nm2-text2);font-size:14px}
[data-nm2="mymusic-import"]:hover [data-nm2="mymusic-import-text"]{color:var(--nm2-text)}
[data-nm2="playlist-grid"]{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:var(--nm2-card-gap);margin-top:0}
[data-nm2="playlist-tile"]{display:flex;flex-direction:column;min-width:0;border-radius:var(--nm2-radius-md);overflow:hidden;background:transparent;cursor:pointer}
[data-nm2="playlist-tile-cover"]{width:100%;aspect-ratio:1/1;border-radius:var(--nm2-radius-md);background:#202127;display:flex;align-items:center;justify-content:center;overflow:hidden}
[data-nm2="playlist-tile-cover"] img{transition:transform var(--nm2-motion)}
[data-nm2="playlist-tile"]:hover [data-nm2="playlist-tile-cover"] img{transform:scale(1.02)}
[data-nm2="playlist-tile-heart"]{width:100%;height:100%;display:flex;align-items:center;justify-content:center;background:linear-gradient(140deg,#2a2532,#1b1c23)}
[data-nm2="playlist-tile-foot"]{min-height:0;padding:12px 2px 0;background:transparent;display:flex;flex-direction:column;gap:5px}
[data-nm2="playlist-tile-name"]{color:var(--nm2-text);font-size:17px;line-height:23px;font-weight:550;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
[data-nm2="playlist-tile-sub"]{color:var(--nm2-text3);font-size:13px;line-height:18px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
[data-nm2="settings-card"]{min-height:116px;padding:20px;border:1px solid var(--nm2-border);border-radius:14px;background:var(--nm2-surface);display:flex;flex-direction:row;align-items:flex-start;gap:16px;cursor:pointer;text-align:left;transition:background .15s,transform .15s}
[data-nm2="settings-card"]:hover{background:var(--nm2-elev);transform:translateY(-2px)}
[data-nm2="settings-icon"]{width:26px;height:26px;flex:0 0 26px;margin-top:3px;display:flex;align-items:center;justify-content:center;color:var(--nm2-text2)}
[data-nm2="settings-copy"]{flex:1;min-width:0}
[data-nm2="settings-title"]{color:var(--nm2-text);font-size:20px;font-weight:600}
[data-nm2="settings-sub"]{margin-top:9px;color:var(--nm2-text3);font-size:14px;line-height:1.5}
[data-nm2="setting-row"]{min-height:76px;padding:16px 0;border-bottom:1px solid var(--nm2-border);display:flex;flex-direction:row;align-items:center;gap:24px}
[data-nm2="setting-copy"]{flex:1;min-width:0;display:flex;flex-direction:column;gap:5px}
[data-nm2="setting-label"]{color:var(--nm2-text);font-size:14px;font-weight:550;line-height:1.5}
[data-nm2="setting-help"]{color:var(--nm2-text3);font-size:12px;line-height:1.7;max-width:520px}
[data-nm2="setting-value"]{max-width:330px;color:var(--nm2-text2);font-size:13px;text-align:right;line-height:1.7}
[data-nm2="switch"]{width:42px;height:24px;flex:0 0 42px;padding:3px;border-radius:999px;background:var(--nm2-elev);cursor:pointer;display:flex;flex-direction:row;align-items:center}
[data-nm2="switch"][data-active="1"]{background:var(--nm2-brand);justify-content:flex-end}
[data-nm2="switch-dot"]{width:18px;height:18px;border-radius:50%;background:#fff;box-shadow:0 1px 5px rgba(0,0,0,.25)}
[data-nm2="form"]{width:min(520px,100%);margin:10px auto;padding:28px;border:1px solid var(--nm2-border);border-radius:20px;background:var(--nm2-surface);gap:16px}
[data-nm2="sys-form"]{display:flex;flex-direction:column;gap:16px;width:min(560px,100%);margin:20px 0 0}
/* 账号 hero 卡片 */
[data-nm2="server-hero"]{display:flex;flex-direction:row;align-items:center;gap:20px;padding:24px;border-radius:16px;background:var(--nm2-surface);border:1px solid var(--nm2-border);margin:0 0 18px}
[data-nm2="server-hero-info"]{min-width:0;display:flex;flex-direction:column;gap:6px}
[data-nm2="server-hero-name"]{color:var(--nm2-text);font-size:24px;font-weight:650;line-height:1.3}
[data-nm2="server-hero-host"]{color:var(--nm2-text3);font-size:14px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
[data-nm2="server-status"]{display:inline-flex;flex-direction:row;align-items:center;gap:6px;font-size:13px;color:var(--nm2-text3)}
[data-nm2="server-status"][data-variant="on"]{color:var(--nm2-brand)}
/* 账号信息组 */
[data-nm2="ux-group"]{display:flex;flex-direction:column;width:100%;padding:0 20px;margin:0 0 16px;border:1px solid var(--nm2-hover);border-radius:15px;background:var(--nm2-surface)}
[data-nm2="set"]{display:flex;flex-direction:row;align-items:center;justify-content:space-between;gap:24px;min-height:56px;padding:12px 0;border-bottom:1px solid rgba(255,255,255,.05)}
[data-nm2="set"]:last-child{border-bottom:0}
[data-nm2="k"]{flex:1 1 auto;min-width:0;line-height:1.5;color:var(--nm2-text);font-size:13px;font-weight:550}
[data-nm2="v"]{flex:0 1 55%;min-width:0;overflow-wrap:anywhere;text-align:right;line-height:1.5;color:var(--nm2-text3);font-size:12px}
[data-nm2="settings-actions"]{display:flex;flex-direction:row;flex-wrap:wrap;align-items:center;gap:10px;width:100%;justify-content:flex-start;margin:8px 0 0}
[data-nm2="form-status"]{color:var(--nm2-text2);font-size:13px;line-height:1.7}
[data-nm2="text-btn"]{margin-top:4px;align-self:flex-start}
[data-nm2="text-btn-text"]{color:var(--nm2-brand);font-size:13px}
[data-nm2="source-tools"]{display:flex;flex-direction:row;align-items:center;gap:10px;flex-wrap:wrap;margin:0 0 18px}
[data-nm2="source-tools"] [data-nm2="field-input"]{flex:1;min-width:180px}
[data-nm2="field"]{gap:7px}
[data-nm2="source-row"]{display:flex;flex-direction:row;align-items:center;justify-content:space-between;gap:20px;min-height:64px;padding:12px 0;border-bottom:1px solid var(--nm2-border)}
[data-nm2="src-ic"]{flex:0 0 38px;display:flex;align-items:center;justify-content:center}
[data-nm2="src-info"]{flex:1;min-width:0;display:flex;flex-direction:column;gap:7px}
[data-nm2="src-acts"]{flex:0 0 auto;display:flex;flex-direction:row;align-items:center;gap:10px}
[data-nm2="src-name"]{color:var(--nm2-text);font-size:14px;font-weight:550}
[data-nm2="src-ver"]{margin-left:8px;color:var(--nm2-text3);font-size:12px}
[data-nm2="src-sub"]{color:var(--nm2-text3);font-size:12px;line-height:1.6}
[data-nm2="src-state"]{font-size:12px;color:var(--nm2-text2)}
[data-nm2="src-plat"]{font-size:10px;color:var(--nm2-text3);border:1px solid var(--nm2-border);border-radius:6px;padding:2px 7px}
[data-nm2="field-label"]{color:var(--nm2-text2);font-size:11px;font-weight:600}
[data-nm2="field-input"]{height:45px;padding:0 13px;border:1px solid var(--nm2-border);border-radius:11px;background:var(--nm2-bg);color:var(--nm2-text);font-size:13px;outline:none}
[data-nm2="field-input"]:focus,[data-nm2="field-input"]:focus-within{border-color:var(--nm2-brand);box-shadow:inset 0 0 0 1px var(--nm2-brand),0 0 0 3px rgba(30,215,96,.12)}
[data-nm2="input"]:focus{outline:none}
[data-nm2="playbar"]{grid-column:1/3;grid-row:3;z-index:15;min-width:0;height:100px;padding:10px 24px;border-top:1px solid var(--nm2-border);background:var(--nm2-rail);display:grid!important;grid-template-columns:1fr 1.3fr 1fr;align-items:center;gap:24px}
[data-theme="light"] [data-nm2="playbar"]{background:var(--nm2-surface)}
[data-theme="black"] [data-nm2="playbar"]{background:#000}
[data-nm2="now"]{grid-column:1;min-width:0;display:flex;flex-direction:row;align-items:center;gap:13px}
[data-nm2="now-cover"]{width:58px;height:58px;flex:0 0 58px;border-radius:8px;overflow:hidden;background:var(--nm2-elev);cursor:pointer}
[data-nm2="now-copy"]{flex:1;min-width:0}
[data-nm2="now-title"]{color:var(--nm2-text);font-size:16px;font-weight:550;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;cursor:pointer}
[data-nm2="now-artist"]{margin-top:2px;color:var(--nm2-text3);font-size:12px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
[data-nm2="playback"]{grid-column:2;min-width:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:7px}
[data-nm2="transport"]{display:flex;flex-direction:row;align-items:center;justify-content:center;gap:16px}
[data-nm2="play-primary"]{width:42px;height:42px;border-radius:50%;background:var(--nm2-brand);color:var(--nm2-onbrand);display:flex;align-items:center;justify-content:center;cursor:pointer;transition:transform .12s}
[data-nm2="play-primary"]:hover{transform:scale(1.05)}
[data-nm2="seek-line"]{width:100%;display:flex;flex-direction:row;align-items:center;gap:9px}
[data-nm2="time"]{width:34px;flex:0 0 34px;color:var(--nm2-text3);font-size:9px;font-variant-numeric:tabular-nums;text-align:center}
[data-nm2="seek"]{flex:1;min-width:0;height:14px;display:flex;align-items:center;cursor:pointer;position:relative}
[data-nm2="seek-track"]{width:100%;height:3px;border-radius:3px;background:var(--nm2-elev);overflow:hidden}
[data-nm2="seek-fill"]{height:100%;border-radius:3px;background:var(--nm2-text2)}
[data-nm2="seek"]:hover [data-nm2="seek-fill"]{background:var(--nm2-brand)}
[data-nm2="bar-tools"]{grid-column:3;min-width:0;display:flex;flex-direction:row;align-items:center;justify-content:flex-end;gap:12px}
[data-nm2="bar-tools"] [data-nm2="icon-btn"]{width:42px;min-width:42px;flex:0 0 42px;height:42px;background:none}
[data-nm2="bar-tools"] [data-nm2="icon-btn"] svg{width:20px;height:20px}
[data-nm2="quality"]{height:26px;padding:0 8px;border:1px solid var(--nm2-border);border-radius:7px;color:var(--nm2-text2);font-size:9px;display:flex;align-items:center;justify-content:center;cursor:pointer}
[data-nm2="quality"] *{color:var(--nm2-text2)}
[data-nm2="player-overlay"]{grid-column:1/3;grid-row:1/4;z-index:60;min-width:0;min-height:0;background:var(--nm2-bg);position:relative;overflow:hidden;display:flex;flex-direction:column;isolation:isolate}
[data-nm2="player-overlay"]::after{content:"";position:absolute;inset:0;z-index:1;background:linear-gradient(180deg,rgba(8,10,13,.55) 0%,rgba(8,10,13,.26) 45%,rgba(8,10,13,.6) 100%);pointer-events:none}
[data-nm2="player-ambient"]{position:absolute;inset:0;overflow:hidden;background-color:transparent;background-size:cover;background-position:center;filter:blur(55px) saturate(1.1) brightness(.45);transform:scale(1.15);opacity:.55;pointer-events:none}
[data-nm2="focus-header"]{position:relative;z-index:2;flex-shrink:0;height:88px;padding:0 30px;display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:20px}
[data-nm2="focus-header"]>[data-nm2="btn"]{justify-self:start}
[data-nm2="player-view-tabs"]{display:flex;flex-direction:row;gap:9px;justify-content:center}
[data-nm2="view-tab"]{min-height:40px;padding:0 18px;border-radius:20px;display:flex;align-items:center;justify-content:center;color:var(--nm2-text2);cursor:pointer}
[data-nm2="view-tab"][data-active="1"]{background:#ffffff10;color:var(--nm2-text)}
[data-nm2="view-tab-text"]{font-size:14px;color:inherit;white-space:nowrap}
[data-nm2="focus-header-tools"]{display:flex;flex-direction:row;align-items:center;justify-content:flex-end;gap:10px}
[data-nm2="focus-grid"]{position:relative;z-index:2;flex:1;min-height:0;padding:16px 40px 48px;display:grid!important;grid-template-columns:minmax(0,420px) minmax(0,480px);align-content:center;justify-content:center;gap:7%}
[data-nm2="product-disc"]{position:relative;aspect-ratio:1;width:min(100%,48vh,420px);align-self:center;justify-self:center;will-change:transform;border-radius:50%}
[data-nm2="product-disc"][data-variant="playing"]{animation:nm2-disc-spin 24s linear infinite}
[data-nm2="disc-face"]{position:absolute;inset:0;width:100%;height:100%;border-radius:50%;object-fit:cover;box-shadow:0 35px 90px rgba(0,0,0,.45)}
[data-nm2="disc-cover"]{position:absolute;width:61.04%;height:61.04%;top:19.48%;left:19.48%;border-radius:50%;overflow:hidden;background:var(--nm2-elev)}
[data-nm2="disc-cover"]>*, [data-nm2="disc-cover"] img{border-radius:50%!important;overflow:hidden}
[data-nm2="disc-cover"] [data-nm2="cover-fallback"]{border-radius:50%}
@keyframes nm2-disc-spin{from{transform:rotate(0)}to{transform:rotate(360deg)}}
[data-nm2="focus-info"]{min-width:0;max-width:600px}
[data-nm2="eyebrow"]{color:var(--nm2-text3);font-size:11px;letter-spacing:.12em}
[data-nm2="focus-title"]{margin:16px 0 13px;color:var(--nm2-text);font-size:42px;line-height:50px;font-weight:550;letter-spacing:-.045em}
[data-nm2="focus-artist"]{margin-top:10px;color:var(--nm2-text2);font-size:20px}
[data-nm2="player-source"]{margin-top:14px;color:var(--nm2-text3);font-size:13px}
[data-nm2="timeline"]{margin-top:18px}
[data-nm2="focus-info"] [data-nm2="transport"]{gap:24px;justify-content:flex-start}
[data-nm2="focus-info"] [data-nm2="transport"] [data-nm2="icon-btn"]{width:60px;height:60px;flex:0 0 60px}
[data-nm2="focus-info"] [data-nm2="transport"] [data-nm2="play-primary"]{width:80px;height:80px}
[data-nm2="focus-tools"]{margin-top:26px;display:flex;flex-direction:row;align-items:center;flex-wrap:wrap;gap:12px}
[data-nm2="focus-tools"] [data-nm2="btn"]{border:1px solid #ffffff0d}
[data-nm2="focus-foot"]{display:none}
/* 播放页歌词：独立滚动区 + 当前行高亮/自动居中，布局对齐 Docker Web lyrics-scroll */
[data-nm2="focus-info"][data-variant="lyrics"]{align-self:stretch;display:flex;flex-direction:column;justify-content:center;min-height:0;max-width:600px}
[data-nm2="lyrics-head"]{margin:16px 0 2px;display:flex;flex-direction:column;gap:5px}
[data-nm2="lyrics-head-title"]{color:var(--nm2-text);font-size:27px;line-height:34px;font-weight:600;letter-spacing:-.6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
[data-nm2="lyrics-head-artist"]{color:var(--nm2-text2);font-size:13px;line-height:18px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
[data-nm2="lyrics-scroll"]{height:clamp(240px,38vh,420px);margin:8px 0 4px;overflow-y:auto;overflow-x:hidden;mask-image:linear-gradient(transparent,#000 14%,#000 88%,transparent);scrollbar-width:none}
[data-nm2="lyrics-scroll"]::-webkit-scrollbar{display:none}
[data-nm2="lyrics-inner"]{padding:24px 4px 28px;display:flex;flex-direction:column;gap:2px}
[data-nm2="lyric-line"]{padding:11px 0;cursor:pointer}
[data-nm2="lyric-text"]{color:var(--nm2-text3);font-size:clamp(17px,1.55vw,22px);line-height:1.45;font-weight:550;transition:color var(--nm2-motion),font-size var(--nm2-motion);white-space:pre-wrap}
[data-nm2="lyric-trans"]{margin-top:4px;color:var(--nm2-text3);font-size:12px;line-height:18px;opacity:.80}
[data-nm2="lyric-line"][data-variant="active"] [data-nm2="lyric-text"]{color:var(--nm2-brand);font-size:clamp(20px,1.8vw,26px);font-weight:650}
[data-nm2="lyric-line"][data-variant="active"] [data-nm2="lyric-trans"]{color:var(--nm2-text2);opacity:1}
[data-nm2="lyrics-empty"]{height:clamp(240px,38vh,420px);display:flex;flex-direction:column;align-items:flex-start;justify-content:center;gap:10px;color:var(--nm2-text3)}
[data-nm2="lyrics-empty-title"]{color:var(--nm2-text2);font-size:18px;font-weight:550}
[data-nm2="lyrics-empty-sub"]{font-size:12px;color:var(--nm2-text3)}
/* 全站唯一弹窗规范：Docker Web .dialog 540 / 22 / 28，所有 openModal 都走这里 */
[data-nm2="modal-backdrop"]{position:absolute;inset:0;z-index:80;background:rgba(0,0,0,.60);display:flex;align-items:center;justify-content:center;padding:24px;backdrop-filter:blur(8px)}
[data-nm2="modal"]{width:min(540px,100%);max-height:calc(100% - 48px);padding:26px 28px 22px;border:1px solid rgba(255,255,255,.08);border-radius:var(--nm2-radius-xl);background:var(--nm2-elev);box-shadow:0 25px 100px rgba(0,0,0,.40);overflow:auto}
[data-nm2="modal-head"]{margin:0 0 18px;display:flex;flex-direction:row;align-items:center;justify-content:space-between;gap:16px}
[data-nm2="modal-title"]{color:var(--nm2-text);font-size:24px;line-height:30px;font-weight:650;letter-spacing:-.5px}
[data-nm2="modal"] [data-nm2="setting-row"]{min-height:62px;padding:14px 0;gap:18px;border-bottom:1px solid var(--nm2-border)}
[data-nm2="modal"] [data-nm2="setting-row"]:last-child{border-bottom:0}
[data-nm2="modal"] [data-nm2="setting-label"]{font-size:15px;font-weight:550}
[data-nm2="modal"] [data-nm2="setting-help"]{font-size:12px;line-height:18px;color:var(--nm2-text3)}
[data-nm2="toast"]{position:absolute;left:50%;bottom:116px;z-index:100;transform:translateX(-50%);max-width:70%;padding:11px 18px;border:1px solid var(--nm2-border);border-radius:999px;background:var(--nm2-elev);color:var(--nm2-text);font-size:12px;box-shadow:var(--nm2-shadow)}
[data-nm2="focus-ring"]:focus-visible{outline:2px solid var(--nm2-brand);outline-offset:2px}
@media(max-width:1180px){[data-nm2="grid"][data-variant="six"]{grid-template-columns:repeat(3,minmax(0,1fr))}[data-nm2="highlights"]{grid-template-columns:minmax(0,1.25fr) minmax(300px,1fr)}[data-nm2="row-album"]{display:none}[data-nm2="playbar"]{grid-template-columns:180px 1fr 180px;padding:0 15px;gap:10px}[data-nm2="playbar"] [data-nm2="quality"]{display:none}}
@media(max-width:1050px){[data-nm2="home-highlights"]{grid-template-columns:1fr}[data-nm2="daily-feature"]{height:216px}[data-nm2="listening-picks"]{grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}[data-nm2="listening-pick"]{padding:19px 16px}[data-nm2="quick-img"]{display:none}[data-nm2="grid"][data-variant="podcast"]{grid-template-columns:repeat(2,minmax(0,1fr))}[data-nm2="recent-grid"]{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:900px){[data-nm2="shell"]{grid-template-columns:150px minmax(0,1fr);grid-template-rows:68px minmax(0,1fr) 88px}[data-nm2="sidebar"]{padding:20px 10px 14px}[data-nm2="brand-name"]{font-size:14px}[data-nm2="topbar"]{padding:0 14px;gap:10px}[data-nm2="crumb-title"]{max-width:120px;font-size:15px}[data-nm2="global-search"]{width:170px;min-width:120px}[data-nm2="page"]{padding:23px 24px 38px}[data-nm2="highlights"]{grid-template-columns:1fr}[data-nm2="daily"]{height:215px}[data-nm2="grid"][data-variant="three"]{grid-template-columns:repeat(2,minmax(0,1fr))}[data-nm2="grid"][data-variant="podcast"]{grid-template-columns:repeat(2,minmax(0,1fr))}[data-nm2="recent-grid"]{grid-template-columns:repeat(2,minmax(0,1fr))}[data-nm2="home-bottom"]{grid-template-columns:1fr}[data-nm2="playbar"]{grid-template-columns:150px 1fr 168px;padding:0 14px;gap:10px}[data-nm2="focus-grid"]{padding:28px 4%;gap:5%;grid-template-columns:minmax(200px,.8fr) minmax(260px,1.2fr)}[data-nm2="focus-title"]{font-size:32px;line-height:40px}}
@media(max-width:800px){[data-nm2="listening-picks"]{grid-template-columns:repeat(2,minmax(0,1fr))}[data-nm2="listening-pick"]{min-height:66px}}
input:focus-visible,textarea:focus-visible{outline:none}
/* ---- 浅色主题：深色渐变卡片改为浅底深字，避免白字压浅底 ---- */
[data-theme="light"] [data-nm2="daily-feature"]{background:#eef3ee;border-color:#4a5a6b14}
[data-theme="light"] [data-nm2="daily-shade"]{background:linear-gradient(90deg,#f6f7f9e6 0%,#f6f7f955 42%,#f6f7f928 70%,transparent 100%)}
[data-theme="light"] [data-nm2="daily-kicker"],[data-theme="light"] [data-nm2="daily-desc"]{color:var(--nm2-text3)}
[data-theme="light"] [data-nm2="daily-title"]{color:var(--nm2-text)}
[data-theme="light"] [data-nm2="listening-pick"]{background:linear-gradient(125deg,#e7efe6,#e6ecf3);border-color:#4a5a6b12}
[data-theme="light"] [data-nm2="listening-pick"][data-variant="love"]{background:linear-gradient(125deg,#f0e6f4,#e9ecf4)}
[data-theme="light"] [data-nm2="listening-pick"][data-variant="classic"]{background:linear-gradient(125deg,#f4e8e2,#efe9ee)}
[data-theme="light"] [data-nm2="listening-pick"][data-variant="recent"]{background:linear-gradient(125deg,#e5eff3,#e9ecf3)}
[data-theme="light"] [data-nm2="quick-title"]{color:var(--nm2-text)}
[data-theme="light"] [data-nm2="quick-sub"]{color:var(--nm2-text3)}
[data-theme="light"] [data-nm2="nav-item"]:hover{background:#eff1f0}
[data-theme="light"] [data-nm2="nav-item"][data-active="1"]{background:linear-gradient(90deg,#e3f6e9 0%,#f1faf4 70%,#fff 100%);box-shadow:inset 0 0 0 1px rgba(24,59,39,.10);color:#183b27}
[data-theme="light"] [data-nm2="nav-item"][data-active="1"]::before{background:#1c8c4a;box-shadow:none}
[data-theme="light"] [data-nm2="nav-item"][data-active="1"] [data-nm2="nav-text"]{color:#183b27}
[data-nm2="shell"][data-text-size="large"] [data-nm2="nav-text"],
[data-nm2="shell"][data-text-size="large"] [data-nm2="crumb-title"],
[data-nm2="shell"][data-text-size="large"] [data-nm2="page-title"],
[data-nm2="shell"][data-text-size="large"] [data-nm2="section-title"],
[data-nm2="shell"][data-text-size="large"] [data-nm2="setting-label"],
[data-nm2="shell"][data-text-size="large"] [data-nm2="setting-help"],
[data-nm2="shell"][data-text-size="large"] [data-nm2="setting-value"],
[data-nm2="shell"][data-text-size="large"] [data-nm2="quick-title"],
[data-nm2="shell"][data-text-size="large"] [data-nm2="quick-sub"],
[data-nm2="shell"][data-text-size="large"] [data-nm2="src-name"]{font-size:1.08em}
@media(prefers-reduced-motion:reduce){[data-nm2="shell"] *{animation:none!important;transition:none!important;scroll-behavior:auto!important}}

/* ================= 1203 桌面端 1:1 对齐 Docker Web(/music/) =================
   基准全部取自 web 实测(hd.css/forms.css 计算值,1440x900):
   topbar 78px / 侧栏 216px·tab 44px·r11 / 搜索 284x40·r12 / 浮层播放条 84px·r18
   页面 padding 0 32 32 / section 标题 20px·600 / hero 200px·r18 / 卡片 6 列 gap14 */
[data-nm2="shell"]{position:relative;grid-template-columns:216px minmax(0,1fr);grid-template-rows:78px minmax(0,1fr)}

[data-nm2="sidebar"]{padding:26px 14px 20px}
[data-nm2="brand"]{height:26px;padding:0 12px;margin-bottom:23px;gap:9px}
[data-nm2="brand"] [data-nm2="brand-mark"]{width:22px;height:22px;flex:0 0 22px;border-radius:6px}
[data-nm2="brand-name"]{font-size:21px;line-height:26px;font-weight:750;letter-spacing:-.8px}
[data-nm2="brand-badge"]{margin-top:0;padding:1px 4px;font-size:8px}
[data-nm2="nav-label"]{padding:23px 16px 10px;font-size:10px;font-weight:600;letter-spacing:1px}
[data-nm2="nav-item"]{min-height:44px;margin:3px 0;padding:0 14px;gap:12px;border-radius:11px;position:relative;overflow:hidden;transition:background .18s ease,color .18s ease,box-shadow .18s ease}
[data-nm2="nav-item"]:hover{background:rgba(255,255,255,.055);color:var(--nm2-text)}
[data-nm2="nav-item"][data-active="1"]{background:linear-gradient(90deg,rgba(30,215,96,.18) 0%,rgba(30,215,96,.06) 58%,rgba(30,215,96,0) 100%);box-shadow:inset 0 0 0 1px rgba(30,215,96,.16);color:var(--nm2-text);font-weight:600}
[data-nm2="nav-item"][data-active="1"]::before{content:"";position:absolute;left:5px;top:50%;transform:translateY(-50%);width:3px;height:16px;border-radius:2px;background:var(--nm2-brand);box-shadow:0 0 8px rgba(30,215,96,.55)}
[data-nm2="nav-text"]{font-size:14px;font-weight:500}
[data-nm2="nav-item"][data-active="1"] [data-nm2="nav-text"]{font-weight:600}

[data-nm2="topbar"]{height:78px;padding:0 32px;gap:28px}
[data-nm2="crumb"]{gap:12px}
[data-nm2="crumb-title"]{max-width:none;font-size:26px;line-height:34px;font-weight:650;letter-spacing:-1.17px;color:var(--nm2-text)}
[data-nm2="topbar"] [data-nm2="icon-btn"]{width:38px;height:38px;flex:0 0 38px;border-radius:12px}
[data-nm2="global-search"]{flex:0 0 284px;width:284px;max-width:284px;height:40px;padding:0 14px;margin-right:8px;border:1px solid #2a2a2a;border-radius:12px;background:rgba(26,26,26,.8);gap:11px}
[data-theme="light"] [data-nm2="global-search"]{border-color:rgba(20,25,30,.10);background:rgba(255,255,255,.9)}
[data-nm2="global-search"]:hover{border-color:rgba(30,215,96,.38);background:rgba(26,26,26,.9)}
[data-nm2="search-placeholder"]{font-size:13px;color:var(--nm2-text2)}
[data-nm2="kbd"]{font-size:10px;padding:1px 5px}
[data-nm2="avatar"]{width:38px;height:38px;flex:0 0 38px;border-radius:12px;font-size:14px;font-weight:650}

[data-nm2="page"]{padding:0 32px 112px;gap:0}
[data-nm2="page-head"]{min-height:0;margin:0 0 4px;justify-content:flex-start}
[data-nm2="page-title"]{display:none}
[data-nm2="page-sub"]{margin:0;color:var(--nm2-text3);font-size:13px;line-height:20px}

[data-nm2="section"]{margin:0 0 26px;gap:0}
[data-nm2="section-head"]{flex-direction:row;align-items:center;justify-content:space-between;margin:23px 0 14px;min-height:26px}
[data-nm2="section-title"]{margin:0;font-size:20px;line-height:26px;font-weight:600;letter-spacing:-.6px}
[data-nm2="section-more"]{align-self:auto;font-size:13px;color:var(--nm2-text3)}
[data-nm2="section-note"]{display:none}

[data-nm2="pills"]{gap:8px}
[data-nm2="pill"]{height:36px;padding:0 18px;border-radius:999px;background:#1a1a1a;color:var(--nm2-text2);gap:7px}
[data-nm2="pill"]:hover{background:#232323}
[data-nm2="pill-text"]{font-size:14px;font-weight:500}
[data-nm2="pill"][data-active="1"]{background:rgba(30,215,96,.075);color:var(--nm2-text);font-weight:600}
[data-nm2="pill"][data-active="1"] [data-nm2="pill-text"]{color:#fff;font-weight:600}
[data-theme="light"] [data-nm2="pill"]{background:#eceff2;color:var(--nm2-text2)}
[data-theme="light"] [data-nm2="pill"][data-active="1"]{background:#253b2e;color:#fff}
[data-theme="light"] [data-nm2="pill"][data-active="1"] [data-nm2="pill-text"]{color:#fff}

[data-nm2="home-intro"]{margin:0 0 20px;height:36px;align-items:center}
[data-nm2="home-highlights"]{grid-template-columns:minmax(0,1.5fr) minmax(0,1fr);gap:16px;margin-bottom:0}
[data-nm2="daily-feature"]{height:200px;border-radius:18px;border:1px solid rgba(255,255,255,.05);box-shadow:0 12px 28px rgba(0,0,0,.07)}
[data-nm2="daily-open"]{left:29px;right:120px;bottom:64px;gap:0}
[data-nm2="daily-kicker"]{font-size:11px;letter-spacing:.04em;color:#cfe6d8}
[data-nm2="daily-title"]{margin:10px 0 8px;font-size:36px;line-height:45px;font-weight:600;letter-spacing:-1.98px}
[data-nm2="daily-desc"]{font-size:13px;color:#d7e6dc}
[data-nm2="daily-play"]{left:29px;bottom:20px;height:36px;padding:0 18px;border-radius:18px;gap:8px;font-size:13px}
[data-nm2="daily-play-text"]{font-size:13px;font-weight:650}
[data-nm2="listening-picks"]{gap:16px}
[data-nm2="listening-pick"]{padding:15px 104px 14px 19px;border-radius:12px}
[data-nm2="quick-title"]{font-size:16px;line-height:20px;font-weight:800;letter-spacing:.2px}
[data-nm2="quick-sub"]{font-size:11.5px;line-height:15px;color:rgba(255,255,255,.72)}
[data-nm2="quick-img"]{width:76px;height:76px;right:14px;bottom:14px;border-radius:8px;transform:rotate(-10deg);box-shadow:-7px -5px 16px #0000002e}

[data-nm2="grid"]{gap:14px;grid-template-columns:repeat(auto-fill,minmax(168px,1fr))}
[data-nm2="cover-card"],[data-nm2="song-card"]{padding:0;border:1px solid rgba(var(--tint-rgb),.16);border-radius:12px;overflow:hidden;background:linear-gradient(180deg,rgba(var(--tint-rgb),.17) 0%,rgba(var(--tint-rgb),.33) 70%,rgba(var(--tint-rgb),.46) 100%),var(--nm2-surface);transition:background .16s,border-color .16s,transform .16s}
[data-nm2="cover-card"]:hover,[data-nm2="song-card"]:hover{background:linear-gradient(180deg,rgba(var(--tint-rgb),.22) 0%,rgba(var(--tint-rgb),.40) 70%,rgba(var(--tint-rgb),.54) 100%),var(--nm2-elev);border-color:rgba(var(--tint-rgb),.26)}
[data-nm2="cover-wrap"],[data-nm2="song-art"]{aspect-ratio:1.077;border-radius:12px 12px 0 0}
[data-nm2="card-title"]{margin:0;padding:10px 12px 0;font-size:15px;line-height:21px;font-weight:600}
[data-nm2="card-sub"]{margin:0;padding:4px 12px 11px;font-size:12px;line-height:17px;color:var(--nm2-text3)}
[data-nm2="cover-play"]{width:36px;height:36px;right:10px;bottom:10px}

[data-nm2="playbar"]{position:absolute;left:16px;right:16px;bottom:12px;z-index:30;height:84px;padding:10px 18px;border:1px solid #2a2a2a;border-radius:18px;background:rgba(26,26,26,.92);backdrop-filter:blur(24px);box-shadow:0 8px 32px rgba(0,0,0,.2);grid-template-columns:1fr 1.3fr 1fr;gap:20px;align-items:center}
[data-theme="light"] [data-nm2="playbar"]{background:rgba(255,255,255,.94);border-color:rgba(20,25,30,.10);box-shadow:0 -4px 24px rgba(37,54,75,.06)}
[data-theme="black"] [data-nm2="playbar"]{background:rgba(0,0,0,.92);border-color:#ffffff14}
[data-nm2="now"]{gap:13px;align-items:center}
[data-nm2="now-state"]{display:block;font-size:10px;line-height:13px;font-weight:500;letter-spacing:.3px;color:var(--nm2-text3);text-transform:none}
[data-nm2="now-copy"]{gap:1px}
[data-nm2="avatar"]{width:38px;height:38px;flex:0 0 38px;border-radius:12px;background:transparent;display:flex;align-items:center;justify-content:center}
[data-nm2="avatar"]:hover{background:var(--nm2-elev)}
[data-nm2="avatar-dot"]{width:29px;height:29px;border-radius:50%;overflow:hidden;background:var(--nm2-brand);display:flex;align-items:center;justify-content:center}
[data-nm2="avatar-initial"]{font-size:12px;font-weight:600;line-height:14px;color:#06130b}
[data-nm2="now-cover"]{width:52px;height:52px;flex:0 0 52px;border-radius:10px;box-shadow:0 4px 12px rgba(0,0,0,.13)}
[data-nm2="now-title"]{font-size:15px;font-weight:550;line-height:20px}
[data-nm2="now-artist"]{margin-top:0;font-size:12px;color:var(--nm2-text2)}
[data-nm2="playback"]{gap:3px}
[data-nm2="transport"]{gap:14px}
[data-nm2="play-primary"]{width:36px;height:36px}
[data-nm2="seek"]{height:12px}
[data-nm2="time"]{width:38px;flex:0 0 38px;font-size:11px;color:var(--nm2-text2)}
[data-nm2="bar-tools"]{gap:12px}
[data-nm2="bar-tools"] [data-nm2="icon-btn"]{width:36px;min-width:36px;flex:0 0 36px;height:36px}
[data-nm2="bar-tools"] [data-nm2="icon-btn"] svg{width:18px;height:18px}
[data-nm2="quality"]{height:32px;min-width:64px;padding:0 10px;border:1px solid var(--nm2-border);border-radius:8px;display:flex;align-items:center;justify-content:center;background:transparent;cursor:pointer}
[data-nm2="quality"]:hover{background:rgba(255,255,255,.06)}
[data-nm2="quality-text"]{font-size:11px;line-height:14px;letter-spacing:.2px;color:var(--nm2-text2);white-space:nowrap}

/* 设置页:3 列紧凑卡(web .settings-grid/.settings-card) */
[data-nm2="settings-grid"]{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px;margin-top:20px}
[data-nm2="settings-card"]{display:flex;flex-direction:row;align-items:center;gap:17px;min-height:110px;padding:23px;border:1px solid rgba(255,255,255,.09);border-radius:15px;background:rgba(255,255,255,.035);cursor:pointer;transition:background .15s,border-color .15s,transform .15s}
[data-nm2="settings-card"]:hover{background:rgba(255,255,255,.07);border-color:rgba(255,255,255,.18);transform:translateY(-1px)}
[data-nm2="settings-icon"]{width:40px;height:40px;flex:0 0 40px;border-radius:12px;background:var(--nm2-elev);display:flex;align-items:center;justify-content:center}
[data-nm2="settings-copy"]{display:flex;flex-direction:column;gap:6px;min-width:0}
[data-nm2="settings-title"]{font-size:16px;line-height:22px;font-weight:550;color:var(--nm2-text)}
[data-nm2="settings-sub"]{font-size:13px;line-height:20px;color:var(--nm2-text2)}
[data-theme="light"] [data-nm2="settings-card"]{border-color:rgba(20,25,30,.09);background:#fff}
[data-theme="light"] [data-nm2="settings-icon"]{background:#eceff2}
[data-theme="light"] [data-nm2="settings-quality"],[data-theme="light"] [data-nm2="quality"]{border-color:rgba(20,25,30,.12)}

/* 1203 逐页对齐:页面副标题隐藏(web 无)、按钮 36 高、横排 rail、歌单 hero、空面板 */
[data-nm2="page-sub"]{display:none}
[data-nm2="page"] [data-nm2="btn"]{min-height:36px;padding:0 16px;border-radius:18px;border-color:rgba(255,255,255,.09);background:#1f1f1f}
[data-nm2="page"] [data-nm2="btn"]:hover{background:#2a2a2a}
[data-nm2="page"] [data-nm2="btn"][data-variant="primary"]{background:var(--nm2-brand);border-color:var(--nm2-brand)}
[data-nm2="page"] [data-nm2="btn"][data-variant="primary"]:hover{background:#37e477}
[data-nm2="page"] [data-nm2="btn-text"]{font-size:13px;font-weight:600}
[data-nm2="page"] [data-nm2="btn"] svg{width:15px;height:15px}
[data-theme="light"] [data-nm2="page"] [data-nm2="btn"]{background:#fff;border-color:rgba(20,25,30,.12)}

[data-nm2="rail-x"]{display:flex;flex-direction:row;gap:14px;overflow-x:auto;overflow-y:hidden;scrollbar-width:none;-ms-overflow-style:none;padding-bottom:2px;scroll-behavior:smooth}
[data-nm2="rail-x"]::-webkit-scrollbar{display:none;width:0;height:0}
[data-nm2="rail-item"]{flex:0 0 182px;width:182px;min-width:182px;display:flex}

[data-nm2="panel-empty"]{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;min-height:220px;border:1px solid var(--nm2-border);border-radius:20px;background:rgba(255,255,255,.018)}
[data-nm2="panel-empty-text"]{font-size:15px;color:var(--nm2-text2)}

[data-nm2="playlist-hero"]{display:flex;flex-direction:row;gap:30px;align-items:center;padding:24px;margin-top:8px;border:1px solid var(--nm2-border);border-radius:20px;background:rgba(255,255,255,.018)}
[data-nm2="songpage-count"]{display:block;margin:14px 0 4px;font-size:12px;line-height:18px;color:var(--nm2-text3)}
[data-nm2="pl-hero-cover"]{position:relative;width:175px;height:175px;flex:0 0 175px;border-radius:14px;overflow:hidden;background:#1b1b1b;display:flex;align-items:center;justify-content:center}
[data-nm2="pl-hero-cover"] img,[data-nm2="pl-hero-cover"] svg{width:100%;height:100%;object-fit:cover}
[data-nm2="pl-hero-heart"]{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;pointer-events:none}
[data-nm2="pl-hero-copy"]{display:flex;flex-direction:column;gap:8px;min-width:0}
[data-nm2="pl-hero-kicker"]{font-size:11px;letter-spacing:.04em;color:var(--nm2-text2)}
[data-nm2="pl-hero-title"]{font-size:34px;line-height:42px;font-weight:700;letter-spacing:-1.2px;color:var(--nm2-text)}
[data-nm2="pl-hero-sub"]{font-size:13px;color:var(--nm2-text2)}
[data-nm2="pl-hero-actions"]{display:flex;flex-direction:row;align-items:center;gap:10px;margin-top:6px}
[data-nm2="pl-hero-actions"] [data-nm2="icon-btn"]{width:36px;height:36px;flex:0 0 36px;border-radius:18px;border:1px solid rgba(255,255,255,.09);background:#1f1f1f}

[data-nm2="server-hero-card"]{display:flex;flex-direction:row;align-items:center;gap:20px;padding:24px;margin:0 0 16px;border:1px solid var(--nm2-hover);border-radius:15px;background:rgba(255,255,255,.018)}
[data-nm2="server-hero-icon"]{width:56px;height:56px;flex:0 0 56px;border-radius:50%;background:#1f1f1f;display:flex;align-items:center;justify-content:center}
[data-nm2="server-hero-body"]{display:flex;flex-direction:column;gap:6px;min-width:0}
[data-nm2="server-hero-name"]{font-size:20px;font-weight:600;letter-spacing:-.3px;color:var(--nm2-text)}
[data-nm2="server-hero-desc"]{font-size:13px;line-height:19px;color:var(--nm2-text3)}
[data-nm2="server-actions"]{display:flex;flex-direction:row;gap:10px;margin:18px 0 16px}
[data-nm2="settings-actions"]{display:flex;flex-direction:row;flex-wrap:wrap;gap:10px;margin:0 0 16px}
[data-theme="light"] [data-nm2="panel-empty"],[data-theme="light"] [data-nm2="playlist-hero"],[data-theme="light"] [data-nm2="server-hero-card"]{background:rgba(20,25,30,.02);border-color:rgba(20,25,30,.08)}
[data-theme="light"] [data-nm2="server-hero-icon"]{background:#eceff2}

/* 音源管理:web 两张分组面板 */
[data-nm2="source-panel"]{margin:0 0 16px;border:1px solid var(--nm2-hover);border-radius:15px;background:rgba(255,255,255,.028);padding:20px}
[data-nm2="source-panel-head"]{display:flex;flex-direction:row;align-items:baseline;gap:10px;margin-bottom:14px}
[data-nm2="source-panel-title"]{font-size:20px;font-weight:600;letter-spacing:-.5px;color:var(--nm2-text)}
[data-nm2="source-panel-hint"]{font-size:11px;color:var(--nm2-text3)}
[data-nm2="source-panel-body"]{display:flex;flex-direction:column;gap:10px;min-width:0}
[data-nm2="source-panel-desc"]{font-size:13px;line-height:20px;color:var(--nm2-text2)}
[data-nm2="inline-link-text"]{font-size:13px;color:var(--nm2-brand)}
[data-nm2="source-url-row"]{display:flex;flex-direction:row;align-items:center;gap:16px;margin-top:4px}
[data-nm2="source-url-label"]{width:110px;flex:0 0 110px;font-size:13px;color:var(--nm2-text2)}
[data-nm2="source-tools"]{display:flex;flex-direction:row;align-items:center;gap:10px;margin-top:2px}
[data-nm2="source-foot"]{font-size:11px;line-height:18px;color:var(--nm2-text3)}
[data-theme="light"] [data-nm2="source-panel"]{background:#fff;border-color:rgba(20,25,30,.10)}

/* 设置子页:分组卡片(标题在卡内,行间细分隔) */
[data-nm2="section"][data-variant="panel"]{margin:0;gap:0;padding:4px 22px 6px;border:1px solid rgba(255,255,255,.08);border-radius:18px;background:rgba(255,255,255,.028)}
[data-nm2="section"][data-variant="panel"] [data-nm2="section-head"]{display:flex;flex-direction:column;align-items:flex-start;justify-content:flex-start;gap:3px;margin:16px 0 10px;padding:0;border:0;min-height:0}
[data-nm2="section"][data-variant="panel"] [data-nm2="section-title"]{font-size:15px;line-height:22px;font-weight:600;letter-spacing:-.1px}
[data-nm2="section"][data-variant="panel"] [data-nm2="section-note"]{display:block;margin:0;font-size:11.5px;line-height:17px;color:var(--nm2-text3);max-width:720px}
[data-nm2="section"][data-variant="panel"] [data-nm2="setting-row"]{min-height:64px;padding:14px 0;border-bottom:1px solid rgba(255,255,255,.055)}
[data-nm2="section"][data-variant="panel"] [data-nm2="setting-row"]:last-child{border-bottom:0}
[data-nm2="section"][data-variant="panel"] [data-nm2="pills"]{margin:2px 0 14px}
[data-nm2="section"][data-variant="panel"] [data-nm2="media-entry"]{background:rgba(255,255,255,.04)}
[data-nm2="section"][data-variant="panel"] [data-nm2="empty"]{border:0;background:transparent;min-height:112px;padding:18px 8px;gap:6px}
[data-theme="light"] [data-nm2="section"][data-variant="panel"]{background:#fff;border-color:rgba(20,25,30,.08)}
[data-theme="light"] [data-nm2="section"][data-variant="panel"] [data-nm2="setting-row"]{border-bottom-color:rgba(20,25,30,.07)}

[data-nm2="source-master"]{display:flex;flex-direction:row;align-items:center;justify-content:space-between;gap:24px;padding:13px 16px;margin:0 0 6px;border:1px solid rgba(255,255,255,.06);border-radius:12px;background:rgba(255,255,255,.025)}
[data-nm2="source-master-copy"]{display:flex;flex-direction:column;gap:4px;min-width:0;flex:1 1 auto}
[data-nm2="source-master-title"]{font-size:13px;font-weight:600;color:var(--nm2-text)}
[data-nm2="source-master-help"]{font-size:12px;line-height:18px;color:var(--nm2-text3)}
/* ===== 1203c 设置子页对齐 Docker Web settings-section ===== */
[data-nm2="section"][data-variant="panel"]{margin:0;gap:0;padding:20px;border:1px solid var(--nm2-hover);border-radius:15px;background:rgba(255,255,255,.028)}
[data-nm2="section"][data-variant="panel"] [data-nm2="section-head"]{display:grid!important;grid-template-columns:minmax(0,1fr) auto;align-items:center;column-gap:12px;row-gap:4px;margin:0 0 12px;padding:0;border:0;min-height:0}
[data-nm2="section"][data-variant="panel"] [data-nm2="section-title"]{grid-column:1;grid-row:1;font-size:20px;line-height:26px;font-weight:600;letter-spacing:-.5px;margin:0}
[data-nm2="section"][data-variant="panel"] [data-nm2="section-note"]{grid-column:1;grid-row:2;display:block;margin:0;font-size:12px;line-height:18px;color:var(--nm2-text3);max-width:none}
[data-nm2="section"][data-variant="panel"] [data-nm2="section-actions"]{grid-column:2;grid-row:1/span 2;margin:0;align-self:center;display:flex;flex-direction:row;align-items:center;gap:14px;flex:0 0 auto}
[data-nm2="section"][data-variant="panel"] [data-nm2="setting-row"]{min-height:64px;padding:15px 0;margin:0;background:transparent;border-bottom:1px solid rgba(255,255,255,.05)}
[data-nm2="section"][data-variant="panel"] [data-nm2="setting-row"]:last-child{border-bottom:0}
[data-nm2="section"][data-variant="panel"] [data-nm2="pills"]{margin:0 0 4px}
[data-nm2="section"][data-variant="panel"] [data-nm2="detail-actions"]{margin-top:16px}
[data-theme="light"] [data-nm2="section"][data-variant="panel"]{background:#fff;border-color:rgba(20,25,30,.10)}
[data-theme="light"] [data-nm2="section"][data-variant="panel"] [data-nm2="setting-row"]{background:transparent;border-bottom-color:rgba(20,25,30,.07)}
/* 桌面紧凑按钮：对齐 web .btn 38/10 */
[data-nm2="btn"]{min-height:38px;padding:0 16px;border-radius:10px;gap:8px}
[data-nm2="btn-text"]{font-size:14px}
[data-nm2="settings-actions"]{gap:12px}
/* 会员中心 */
[data-nm2="pro-badge-text"]{font-size:10px;font-weight:700;color:#3a2600;letter-spacing:.2px;line-height:18px}
[data-nm2="member-note"]{font-size:12.5px;line-height:19px;color:var(--nm2-text3);margin:0 0 20px}
[data-nm2="member-card"]{border:0;border-radius:0;padding:2px 0 6px;display:flex;flex-direction:row;align-items:center;justify-content:space-between;gap:20px}
[data-nm2="member-card-copy"]{display:flex;flex-direction:column;gap:7px;min-width:0}
[data-nm2="member-foot"]{font-size:12px;line-height:19px;color:var(--nm2-text3)}
[data-nm2="member-card-title"]{font-size:16px;font-weight:600;letter-spacing:-.2px;color:var(--nm2-text)}
[data-nm2="member-card-desc"]{font-size:12px;line-height:19px;color:var(--nm2-text3);max-width:860px}
[data-nm2="benefit-grid"]{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}
[data-nm2="benefit-card"]{border:1px solid var(--nm2-hover);border-radius:15px;padding:18px 20px;min-height:170px}
[data-nm2="benefit-title"]{font-size:13px;color:var(--nm2-text2);margin:0 0 14px}
[data-nm2="chip-wrap"]{display:flex;flex-direction:row;flex-wrap:wrap;gap:8px}
[data-nm2="chip"]{min-height:32px;padding:0 12px;border-radius:8px;background:#1f1f1f;border:1px solid rgba(255,255,255,.05);display:flex;flex-direction:row;align-items:center;gap:8px}
[data-nm2="chip-text"]{font-size:12.5px;color:var(--nm2-text2)}
[data-nm2="pro-badge"]{display:flex;flex-direction:row;align-items:center;justify-content:center;height:18px;padding:0 7px;border-radius:5px;background:linear-gradient(90deg,#ffd76a,#ffb21e);color:#3a2600;font-size:10px;font-weight:700;line-height:18px;letter-spacing:.2px}
[data-nm2="plan-grid"]{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px}
[data-nm2="plan-card"]{border:1px solid var(--nm2-hover);border-radius:15px;padding:20px;display:flex;flex-direction:column;gap:10px;min-height:300px}
[data-nm2="plan-name"]{font-size:16px;font-weight:600;letter-spacing:-.2px;color:var(--nm2-text)}
[data-nm2="plan-price-row"]{display:flex;flex-direction:row;align-items:baseline;gap:4px}
[data-nm2="plan-price"]{font-size:24px;font-weight:700;letter-spacing:-.7px;color:var(--nm2-text)}
[data-nm2="plan-price-unit"]{font-size:11px;font-weight:400;color:var(--nm2-text3);margin-left:4px}
[data-nm2="plan-plat"]{display:flex;flex-direction:row;flex-wrap:wrap;gap:6px}
[data-nm2="plan-plat-text"]{font-size:11px;color:var(--nm2-text2)}
[data-nm2="plan-plat-item"]{font-size:11px;color:var(--nm2-text2);background:rgba(255,255,255,.05);border-radius:6px;padding:3px 8px}
[data-nm2="plan-feat"]{font-size:12px;line-height:19px;color:var(--nm2-text3);flex:1}
[data-theme="light"] [data-nm2="member-card"],[data-theme="light"] [data-nm2="benefit-card"],[data-theme="light"] [data-nm2="plan-card"]{border-color:rgba(20,25,30,.10)}
[data-theme="light"] [data-nm2="chip"]{background:#eef1f4;border-color:rgba(20,25,30,.06)}
[data-theme="light"] [data-nm2="plan-plat-text"]{font-size:11px;color:var(--nm2-text2)}
[data-nm2="plan-plat-item"]{background:rgba(20,25,30,.05)}
/* 音效总开关 + 推子 */
[data-nm2="fx-master"]{display:flex;flex-direction:row;align-items:center;justify-content:space-between;gap:16px;margin:0 0 16px;padding:0 2px}
[data-nm2="fx-master-text"]{font-size:12.5px;color:var(--nm2-text3)}
[data-nm2="fx-master-right"]{display:flex;flex-direction:row;align-items:center;gap:12px}
[data-nm2="fx-master-label"]{font-size:12.5px;color:var(--nm2-text2)}
[data-nm2="fx-adv"]{border:1px solid var(--nm2-hover);border-radius:15px;margin:0 0 16px;overflow:hidden;background:rgba(255,255,255,.028)}
[data-theme="light"] [data-nm2="fx-adv"]{background:#fff}
[data-nm2="fx-adv"] [data-nm2="pro-badge-text"]{font-size:10px;line-height:17px;font-weight:700;color:#3a2600}
[data-nm2="fx-adv-copy"]{display:flex;flex-direction:column;gap:5px;min-width:0;flex:1 1 auto;align-items:flex-start}
[data-nm2="fx-adv-chev"]{flex:0 0 auto;display:flex;align-items:center;justify-content:center;transition:transform .18s ease}
[data-nm2="fx-adv-head"]{display:flex;flex-direction:row;align-items:center;justify-content:space-between;gap:16px;padding:20px;cursor:pointer;position:relative}
[data-nm2="fx-adv-titlerow"]{display:flex;flex-direction:row;align-items:center;gap:8px}
[data-nm2="fx-adv-title"]{font-size:16px;font-weight:600;letter-spacing:-.2px;color:var(--nm2-text)}
[data-nm2="fx-adv-sub"]{font-size:12px;color:var(--nm2-text3);margin-top:5px}
[data-nm2="fx-adv-body"]{padding:2px 16px 18px;display:flex;flex-direction:column;gap:12px}
[data-nm2="fx-sub"]{display:flex;flex-direction:column;gap:10px;padding:16px 18px;border:1px solid rgba(255,255,255,.06);border-radius:12px;background:rgba(255,255,255,.018)}
[data-nm2="fx-sub-head"]{display:flex;flex-direction:row;align-items:center;justify-content:space-between;gap:16px}
[data-nm2="fx-sub-actions"]{display:flex;flex-direction:row;align-items:center;gap:16px;flex:0 0 auto}
[data-nm2="fx-sub-title"]{font-size:14px;font-weight:600;color:var(--nm2-text)}
[data-nm2="fx-sub-note"]{font-size:11.5px;color:var(--nm2-text3)}
[data-nm2="fx-eq"]{display:flex;flex-direction:row;justify-content:space-between;gap:10px;padding:12px 0 10px;width:100%}
[data-nm2="fx-band"]{flex:1;display:flex;flex-direction:column;align-items:center;gap:10px;cursor:ns-resize;touch-action:none}
[data-nm2="fx-band-value"]{font-size:10.5px;color:var(--nm2-brand);font-variant-numeric:tabular-nums;white-space:nowrap}
[data-nm2="num-stepper"]{display:flex;flex-direction:row;align-items:center;gap:10px;flex:0 0 auto}
[data-nm2="num-btn"]{width:28px;height:28px;border-radius:8px;background:var(--nm2-elev);display:flex;align-items:center;justify-content:center}
[data-nm2="num-btn-text"]{font-size:14px;line-height:18px;color:var(--nm2-text2)}
[data-nm2="num-value"]{min-width:52px;text-align:center;font-size:12.5px;color:var(--nm2-text2);font-variant-numeric:tabular-nums}
[data-nm2="fx-band-track"]{flex:0 0 168px;min-height:168px;position:relative;width:4px;height:168px;border-radius:3px;background:rgba(255,255,255,.14);display:flex;justify-content:center}
[data-nm2="fx-band-fill"]{position:absolute;left:0;bottom:0;width:4px;border-radius:3px;background:var(--nm2-brand)}
[data-nm2="fx-band-knob"]{position:absolute;left:-4px;width:13px;height:13px;border-radius:50%;background:var(--nm2-brand);box-shadow:0 0 0 1px rgba(0,0,0,.25)}
[data-nm2="fx-band-zero"]{position:absolute;left:-7px;right:-7px;top:50%;height:1px;background:rgba(255,255,255,.10)}
[data-nm2="fx-band-knob-line"]{display:none}
[data-nm2="fx-band-freq"]{font-size:10.5px;color:var(--nm2-text3)}
[data-theme="light"] [data-nm2="fx-adv"]{border-color:rgba(20,25,30,.10)}
[data-theme="light"] [data-nm2="num-stepper"]{display:flex;flex-direction:row;align-items:center;gap:10px;flex:0 0 auto}
[data-nm2="num-btn"]{width:28px;height:28px;border-radius:8px;background:var(--nm2-elev);display:flex;align-items:center;justify-content:center}
[data-nm2="num-btn-text"]{font-size:14px;line-height:18px;color:var(--nm2-text2)}
[data-nm2="num-value"]{min-width:52px;text-align:center;font-size:12.5px;color:var(--nm2-text2);font-variant-numeric:tabular-nums}
[data-nm2="fx-band-track"]{flex:0 0 168px;min-height:168px;background:rgba(20,25,30,.12)}
@media(max-width:1180px){[data-nm2="plan-grid"]{grid-template-columns:repeat(2,minmax(0,1fr))}[data-nm2="benefit-grid"]{grid-template-columns:minmax(0,1fr)}}

@media(max-width:1180px){[data-nm2="home-highlights"]{grid-template-columns:minmax(0,1.25fr) minmax(300px,1fr)}[data-nm2="grid"]{grid-template-columns:repeat(auto-fill,minmax(158px,1fr))}}
@media(max-width:1050px){[data-nm2="home-highlights"]{grid-template-columns:1fr}[data-nm2="daily-feature"]{height:200px}}

/* 高级调音分组内行更紧凑，与卡片节奏一致 */
[data-nm2="fx-sub"] [data-nm2="setting-row"]{min-height:52px;padding:10px 0}
[data-nm2="fx-sub"] [data-nm2="num-row"]{min-height:52px;padding:10px 0}


/* 第三方媒体库：连接卡片（对齐 Web connectionCard） */
[data-nm2="conn-grid"]{display:flex;flex-direction:row;flex-wrap:wrap;gap:18px}
[data-nm2="conn-card"]{width:440px;max-width:100%;height:226px;min-height:226px;border:1px solid var(--nm2-border);border-radius:16px;background:var(--nm2-surface);overflow:hidden;display:flex;flex-direction:column;justify-content:space-between;transition:background .16s ease,border-color .16s ease}
[data-nm2="conn-card"]:hover{background:var(--nm2-elev);border-color:rgba(255,255,255,.16)}
[data-nm2="conn-main"]{display:flex;flex-direction:row;align-items:flex-start;gap:12px;padding:22px 22px 10px;cursor:pointer}
[data-nm2="conn-brand"]{width:44px;height:44px;flex:0 0 44px;border-radius:10px;background:var(--nm2-elev);display:flex;align-items:center;justify-content:center;padding:7px}
[data-nm2="conn-copy"]{flex:1;min-width:0;display:flex;flex-direction:column;gap:6px}
[data-nm2="conn-kicker"]{display:none}
[data-nm2="conn-name"]{font-size:20px;font-weight:650;letter-spacing:-.3px;color:var(--nm2-text)}
[data-nm2="conn-host"]{font-size:14px;line-height:20px;color:var(--nm2-text3)}
[data-nm2="conn-foot"]{display:flex;flex-direction:row;align-items:flex-end;justify-content:space-between;gap:16px;padding:0 22px 20px;border-top:0}
[data-nm2="conn-stat"]{font-size:13px;color:var(--nm2-text3)}
[data-nm2="conn-acts"]{display:flex;flex-direction:column;align-items:flex-end;gap:12px}
[data-nm2="conn-act"]{cursor:pointer}
[data-nm2="conn-act-text"]{font-size:13px;font-weight:500;color:var(--nm2-text2)}
[data-nm2="conn-act"]:hover [data-nm2="conn-act-text"]{color:var(--nm2-text)}
[data-nm2="conn-danger"]{font-size:13px;font-weight:500;color:#ff6b75}
[data-theme="light"] [data-nm2="conn-card"]{background:#fff;border-color:rgba(20,25,30,.10)}
[data-theme="light"] [data-nm2="conn-foot"]{border-top-color:rgba(20,25,30,.07)}
[data-theme="light"] [data-nm2="conn-brand"]{background:#eceff2}


/* 第三方媒体库详情：搜索条、目录、路径 */
[data-nm2="prov-tools"]{display:flex;flex-direction:row;align-items:center;gap:10px}
[data-nm2="prov-searchbox"]{flex:1;min-width:0;height:44px;padding:0 14px;border-radius:12px;background:var(--nm2-surface);border:1px solid var(--nm2-border);display:flex;flex-direction:row;align-items:center;gap:9px;transition:border-color .16s ease}
[data-nm2="prov-searchbox"]:focus-within{border-color:rgba(30,215,96,.5)}
[data-nm2="prov-search"]{height:100%;color:var(--nm2-text);font-size:14px;background:transparent;border:0;outline:none}
[data-nm2="prov-search"]::placeholder{color:var(--nm2-text3)}
[data-nm2="prov-path"]{display:flex;flex-direction:row;align-items:center;gap:12px;margin-top:16px;padding:10px 14px;border-radius:12px;background:var(--nm2-surface);border:1px solid var(--nm2-border)}
[data-nm2="prov-up"]{display:flex;flex-direction:row;align-items:center;gap:4px;cursor:pointer}
[data-nm2="prov-path-up"]{font-size:13px;color:var(--nm2-text2)}
[data-nm2="prov-path-text"]{flex:1;min-width:0;text-align:right;font-size:12px;color:var(--nm2-text3)}
[data-nm2="prov-dirs"]{display:flex;flex-direction:column;border:1px solid var(--nm2-border);border-radius:14px;background:var(--nm2-surface);overflow:hidden}
[data-nm2="prov-dir"]{display:flex;flex-direction:row;align-items:center;gap:12px;min-height:52px;padding:0 16px;border-bottom:1px solid rgba(255,255,255,.05);cursor:pointer}
[data-nm2="prov-dir"]:last-child{border-bottom:0}
[data-nm2="prov-dir"]:hover{background:rgba(255,255,255,.04)}
[data-nm2="prov-dir-name"]{flex:1;min-width:0;font-size:14px;color:var(--nm2-text)}
[data-theme="light"] [data-nm2="prov-searchbox"],[data-theme="light"] [data-nm2="prov-path"],[data-theme="light"] [data-nm2="prov-dirs"]{background:#fff;border-color:rgba(20,25,30,.10)}
[data-theme="light"] [data-nm2="prov-dir"]{border-bottom-color:rgba(20,25,30,.06)}


/* 第三方媒体库浏览：Hero、筛选与列表 */
[data-nm2="prov-hero"]{display:flex;flex-direction:row;align-items:center;gap:24px;padding:22px;border:1px solid var(--nm2-border);border-radius:22px;background:linear-gradient(120deg,rgba(30,215,96,.10),transparent 75%),var(--nm2-surface);margin-bottom:24px;min-width:0}
[data-nm2="prov-hero-art"]{width:116px;height:116px;flex:0 0 116px;border-radius:20px;background:var(--nm2-elev);display:flex;flex-direction:row;align-items:center;justify-content:center;overflow:hidden}
[data-nm2="prov-hero-info"]{min-width:0;flex:1;display:flex;flex-direction:column}
[data-nm2="prov-kicker"]{font-size:11px;line-height:16px;letter-spacing:1.6px;font-weight:650;color:var(--nm2-text2)}
[data-nm2="prov-title"]{margin:7px 0;font-size:30px;line-height:1.2;font-weight:750;letter-spacing:-.9px;color:var(--nm2-text)}
[data-nm2="prov-desc"]{font-size:14px;line-height:1.6;color:var(--nm2-text2)}
[data-nm2="prov-actions"]{display:flex;flex-direction:row;align-items:center;gap:10px;margin-top:12px}
[data-nm2="prov-tabs"]{margin-top:16px}
[data-nm2="prov-filter"]{display:flex;flex-direction:row;align-items:center;gap:10px;margin:18px 0 14px}
[data-nm2="prov-list"]{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
[data-nm2="prov-list-row"]{display:flex;flex-direction:row;align-items:center;gap:14px;padding:10px;min-width:0;background:var(--nm2-surface);border:1px solid var(--nm2-border);border-radius:14px;cursor:pointer;transition:background .16s ease,border-color .16s ease}
[data-nm2="prov-list-row"]:hover{background:var(--nm2-hover);border-color:rgba(255,255,255,.10)}
[data-nm2="prov-list-art"]{width:56px;height:56px;flex:0 0 56px;border-radius:10px;overflow:hidden}
[data-nm2="prov-list-copy"]{flex:1;min-width:0;display:flex;flex-direction:column;gap:5px}
[data-nm2="prov-list-name"]{font-size:14px;line-height:19px;font-weight:600;color:var(--nm2-text)}
[data-nm2="prov-list-sub"]{font-size:12px;line-height:16px;color:var(--nm2-text3)}
[data-theme="light"] [data-nm2="prov-hero"]{background:linear-gradient(120deg,rgba(30,215,96,.12),transparent 75%),#fff;border-color:rgba(20,25,30,.10)}
[data-theme="light"] [data-nm2="prov-list-row"]{background:#fff;border-color:rgba(20,25,30,.10)}
[data-theme="light"] [data-nm2="prov-title"]{color:#14191e}

[data-nm2="prov-tabs"] [data-nm2="pill"]{height:42px;padding:0 20px}
[data-nm2="prov-tabs"] [data-nm2="pill-text"]{font-size:14px;font-weight:600}

/* 听风 discovery：复刻 Web source-page-heading / product-wall / song-entry */
[data-nm2="source-head"]{display:flex;flex-direction:row;align-items:center;gap:15px;min-width:0;margin:2px 0 24px;padding:0;background:none;border:0}
[data-nm2="source-logo"]{width:48px;height:48px;flex:0 0 48px;display:flex;align-items:center;justify-content:center}
[data-nm2="source-title"]{min-width:0;flex:1;display:flex;flex-direction:column}
[data-nm2="source-small"]{font-size:10px;line-height:1.4;color:var(--nm2-text3);margin-bottom:5px}
[data-nm2="source-name"]{font-size:28px;line-height:1.1;font-weight:700;letter-spacing:-.8px;color:var(--nm2-text)}
[data-nm2="source-host"]{font-size:10px;line-height:1.5;color:var(--nm2-text3);margin-top:7px}
[data-nm2="source-switch-wrap"]{position:relative;flex:none;max-width:190px}
[data-nm2="source-switch"]{display:flex;flex-direction:row;align-items:center;gap:7px;height:35px;max-width:190px;padding:0 9px;border:1px solid var(--nm2-border);border-radius:6px;cursor:pointer;background:transparent}
[data-nm2="source-switch-text"]{font-size:11px;color:var(--nm2-text2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
[data-nm2="source-switch-caret"]{font-size:9px;color:var(--nm2-text3);flex:none}
[data-nm2="source-switch-menu"]{position:absolute;top:39px;right:0;z-index:40;min-width:180px;padding:5px;border:1px solid var(--nm2-border);border-radius:10px;background:var(--nm2-elev);box-shadow:0 14px 40px rgba(0,0,0,.35)}
[data-nm2="source-switch-item"]{padding:9px 10px;border-radius:7px;cursor:pointer}
[data-nm2="source-switch-item"]:hover{background:var(--nm2-hover)}
[data-nm2="source-switch-item-text"]{font-size:12px;color:var(--nm2-text)}
[data-nm2="source-switch-empty"]{display:block;padding:9px 10px;font-size:12px;color:var(--nm2-text3)}
[data-nm2="source-actions"]{display:flex;flex-direction:row;align-items:center;gap:7px;flex:none}
[data-nm2="source-actions"] [data-nm2="btn"]{min-height:37px;padding:0 16px;border-radius:20px}
[data-nm2="source-actions"] [data-nm2="btn-text"]{font-size:12px}
[data-nm2="source-actions"] [data-nm2="btn"] svg{width:15px;height:15px}
[data-nm2="source-actions"] [data-nm2="icon-btn"]{width:35px;height:35px;flex:0 0 35px;background:none}
[data-nm2="source-search"]{display:flex;flex-direction:row;align-items:center;gap:10px;min-height:43px;padding:0 13px;margin:0 0 20px;border:1px solid var(--nm2-border);border-radius:9px;background:var(--nm2-surface)}
[data-nm2="source-search"]:focus-within{border-color:rgba(30,215,96,.5)}
[data-nm2="source-search-hint"]{font-size:12px;color:var(--nm2-text3)}
[data-nm2="product-wall"]{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:18px}
[data-nm2="product-card"]{min-width:0;cursor:pointer;display:flex;flex-direction:column}
[data-nm2="product-cover"]{width:100%;aspect-ratio:1.3;border-radius:12px;overflow:hidden;background:var(--nm2-elev);transition:transform .18s ease}
[data-nm2="product-card"]:hover [data-nm2="product-cover"]{transform:translateY(-2px)}
[data-nm2="product-name"]{margin-top:12px;font-size:17px;line-height:22px;font-weight:550;color:var(--nm2-text);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
[data-nm2="product-sub"]{margin-top:5px;font-size:13px;line-height:17px;color:var(--nm2-text3);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
[data-nm2="provider-discovery"] [data-nm2="section-head"]{margin:25px 0 16px}
[data-nm2="provider-discovery"] [data-nm2="section-title"]{font-size:23px;line-height:29px;font-weight:650}
[data-nm2="provider-discovery"]{padding-bottom:96px}
[data-nm2="song-entry-list"]{display:flex;flex-direction:column;gap:2px}
[data-nm2="song-entry"]{display:flex;flex-direction:row;align-items:center;gap:4px;border-radius:12px;border:1px solid transparent;min-width:0}
[data-nm2="song-entry-main"]{display:flex;flex-direction:row;align-items:center;gap:16px;flex:1;min-width:0;min-height:82px;padding:10px 15px;border-radius:12px;cursor:pointer}
[data-nm2="song-entry-main"]:hover{background:rgba(255,255,255,.045)}
[data-nm2="song-entry-cover"]{width:54px;height:54px;flex:0 0 54px;border-radius:7px;overflow:hidden;background:var(--nm2-elev)}
[data-nm2="song-entry-copy"]{flex:1;min-width:0;display:flex;flex-direction:column}
[data-nm2="song-entry-name"]{font-size:18px;line-height:24px;font-weight:550;color:var(--nm2-text);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
[data-nm2="song-entry-sub"]{margin-top:5px;font-size:13px;line-height:18px;color:var(--nm2-text3);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
[data-nm2="song-entry-time"]{font-size:13px;color:var(--nm2-text3);margin-right:10px;font-variant-numeric:tabular-nums}
[data-nm2="song-entry"] [data-nm2="icon-btn"]{width:44px;height:52px;flex:0 0 44px;background:none}
[data-theme="light"] [data-nm2="source-switch-menu"]{background:#fff;box-shadow:0 14px 40px rgba(20,25,30,.16)}
[data-theme="light"] [data-nm2="product-cover"]{background:#e7eaee}
@media (max-width:1180px){[data-nm2="product-wall"]{grid-template-columns:repeat(4,minmax(0,1fr))}}
@media (max-width:1100px){[data-nm2="playlist-grid"]{grid-template-columns:repeat(3,minmax(0,1fr))}}
@media (max-width:900px){[data-nm2="playlist-grid"]{grid-template-columns:repeat(2,minmax(0,1fr))}[data-nm2="mymusic-quick"]{grid-template-columns:1fr}[data-nm2="grid"][data-variant="two"]{grid-template-columns:1fr}}
`;

export function mountNM2Styles() {
  if (Platform.OS !== 'web' || typeof document === 'undefined') return;
  const existing = document.getElementById(NM2_STYLE_ID) as HTMLStyleElement | null;
  const style = existing || document.createElement('style');
  style.id = NM2_STYLE_ID;
  style.textContent = NM2_CSS;
  if (!existing) document.head.appendChild(style);
}
