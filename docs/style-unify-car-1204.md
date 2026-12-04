# 样式统一规范 · 歌单/歌曲卡片封面取色 — 2026-12-04

> 1204b 起以 `docs/style-spec-car-1204.md` 为准（本文的取色算法/无封面态已被其取代）。

> 老板令：产品 token 统一、视觉统一。本次落地 car 版（车机）歌单卡/歌曲卡/播客卡/续播行，
> 与完成度最高的 docker（HD Web op.mubey.top:9527）对齐。基线 = `src/hdnext/style.ts` nm2 卡片 + `src/services/coverTint.ts`。

## 一、封面取色算法（唯一真源 `src/services/coverTint.ts`）

| 端 | 实现 | 模块 |
|---|---|---|
| web/desktop | 离屏 canvas 32×32 采样 | `sampleCoverRgb()` |
| native（Android，car/tv/phone） | Kotlin `CoverTintModule`（48px 降采样，同算法） | `NextMusicCoverTint.sample(uri)` |

算法（三端一致）：
1. 全量平均 RGB 为回退基准；
2. 高饱和簇（sat > 0.18 且 lum > 30）按饱和度加权；
3. 簇像素占比 ≥ 6% 用加权值，否则全量平均；
4. 限幅 18..240；失败回退中性 `40,40,40`（与 web `--tint-rgb` 默认同值）。

JS 入口：`useTintRgb(uri): "r,g,b" | null`（web→canvas，native→Kotlin，带 LruCache/Map 缓存）。

## 二、卡片取色背景（对齐 nm2 两档）

| 卡类型 | 渐变（180deg，linear） | 描边 | 车机组件 |
|---|---|---|---|
| 全铺封面卡（grid 档） | `rgba(tint,.17) 0% → rgba(tint,.33) 70% → rgba(tint,.46) 100%` 叠 `surface` | `rgba(tint,.16)` | CarRecCard（歌单/专辑/歌手）、CarSongCard（精选歌）、CarPodcastCard |
| 行卡（recent 档） | `rgba(tint,.10) 0% → rgba(tint,.22) 72% → rgba(tint,.30) 100%` 叠 `surface` | `rgba(tint,.24)` | CarResumeItem（最近播放续播条） |

- 实现层：`src/car/tintcard.tsx`（`useCarTint` / `tintBorder` / `TintLayer`）。TintLayer 必须是卡片容器**第一个子节点**——封面图盖住上半，文字区露出取色渐变。
- 当前播放态：CarSongCard 描边仍为 `c.brand`（优先于取色描边）。
- 无封面：CarArt 兜底 + 中性 tint，与 web 空态一致。

## 三、车机卡片度量（沿用 carpage.ts / carmetrics.ts，不变）

- 圆角：推荐卡 M.cardRadius；歌卡/播客卡 18；续播行 M.resumeRadius。
- 封面比例：1.15（歌卡/播客卡）；推荐卡 M.cardAspect。
- 字号：歌名 20/27、副行 16/22、时长角标 15/21（carpage SONG/PODCAST token，禁裸写）。
- 遗留可放宽项（未动）：空态条卡（surface+border）不取色——无封面无语义。

## 四、跨端对照表（功能闭环 checklist）

| 能力 | docker(HD Web) | car(CarShell) | 备注 |
|---|---|---|---|
| 歌单卡 | nm2 cover-card | CarRecCard ✅ | 首页/我的页复用 |
| 歌曲卡 | nm2 song-card | CarSongCard ✅ | 探索-本周精选 |
| 播客卡 | nm2 podcast-card | CarPodcastCard ✅ | 播客页 |
| 续播行 | nm2 recent-card | CarResumeItem ✅ | 首页最近播放 |
| 歌单详情 | PAGES.playlist | nav.go('playlist') ✅ | 远端/本地双参 |
| 歌曲菜单 | song-menu | nav.songMenu ✅ | 探索歌卡 ⋯ |
| 导入/收藏/下载 | 同 | 同 ✅ | 走 hdnext router |

## 五、验证

- 构建：`NextMusic/android && ./gradlew assemblePhoneRelease`（三合一包，车机/TV 形态运行时自适应；独立 `.hd` flavor 已移除）。
- 测试机：LG 手机（adb LMV409N5d910afc）安装后，设置 → 界面形态 → 「车机」强制 CarShell（`formForce=car`）。
- 真车注意：车机底部 dock bar 与顶部状态栏让位逻辑在 `CarShell`（整屏缩放与遥控首焦，1f0c00e），本轮未改动。
