# 车机样式统一规范 · 1204b（取色卡 / 播放氛围 / 安全区）

> 老板令：产品 token 统一、视觉统一、功能闭环。本轮以 car 版为重点，基线取完成度最高的 docker（HD Web `op.mubey.top:9527`）与 `src/hdnext/style.ts` 的 nm2 卡片。
> 上一轮（1204a，69fdf2c）建立取色层；本轮（1204b）补三件事：**取色亮度归一**、**无封面 / 歌手圆图 / 播放氛围收敛**、**车机安全区与主题锁定**。

## 一、取色唯一真源

| 端 | 实现 | 入口 |
|---|---|---|
| web / 桌面 | 离屏 canvas 32×32 采样 | `src/services/coverTint.ts` → `sampleCoverRgb()` |
| 原生（Android car/tv/phone） | Kotlin `NextMusicCoverTint`（48px 降采样，同算法） | 同文件 → `sampleCoverRgbNative()` |
| 车机消费层 | 主题投影 + 渐变 + 描边 | `src/car/tintcard.tsx` |

算法（跨端一致）：全量平均作回退基准 → 高饱和簇（sat>0.18 且 lum>30）按饱和度加权 → 簇占比 ≥6% 用加权值，否则用平均 → 限幅 18..240 → 失败回退中性。

## 二、亮度归一（1204b 关键改动）

问题：直接拿封面平均色上色，浅色封面（白底书法、米色专辑图）会把暗色卡染成灰白块，白字不可读；深色封面又几乎看不出色。

口径：**取色结果按相对亮度等比缩放到主题目标亮度，色相和饱和度不变。**

| 主题 | 目标亮度 | 说明 |
|---|---|---|
| 深色（车机默认） | 58 | 卡面统一为「暗色里透一点封面色」 |
| 纯黑 | 46 | 预留档 |
| 浅色 | 196 | 手机/桌面浅色主题 |

`projectTint(rgb, theme)` 实现在 `tintcard.tsx`；所有卡片、播客卡、续播行、歌手圆环、播放页氛围底共用同一份输出。

**效果**：不同封面的卡亮度一致（采样卡底 37–42，页面底 18），只保留色相差异，不再出现某张卡特别亮或特别黑。

## 三、卡片两档（车机档 = web 档 × 系数）

| 卡类型 | 渐变（180deg） | 描边 | 组件 |
|---|---|---|---|
| 全铺封面卡（grid 档） | web 0.17 / 0.33 / 0.46 × **0.85** | `rgba(tint,.16)` | CarRecCard、CarSongCard、CarPodcastCard |
| 行卡（recent 档） | web 0.10 / 0.22 / 0.30 × **0.85** | `rgba(tint,.24)` | CarResumeItem |
| 无封面 / 取色失败 | 不铺渐变，卡面 = `surface` | `c.border` | 同上（no-tint 态） |

- 系数 0.85：车机卡面大、文字区高，直接用 web 原 alpha 会糊成整块色；浅色主题反向 ×1.25。
- 无封面态不再用中性 `40,40,40` 造黑洞（播客页大面积无图时整页发黑），改回 surface+border，与 web 空态一致。
- 当前播放态：CarSongCard 描边优先用品牌色。
- TintLayer 必须是卡片容器**第一个子节点**。

## 三之二、横向单行轨（1204c，对齐 HD rail）

车机横屏宽度固定，卡片行一律单行、不折行、横向滚动、不显示滚动条，与 docker/桌面 HD 的 `.rail-x` / `.sys-single-row` 同规则：

| 位置 | 车机 | HD 对应 |
|---|---|---|
| 为你推荐 / 我的歌单 | `CarRail`（snap=卡宽+间距） | `.product-wall` rail-x |
| 最近播放 | `CarRail`（3 列卡宽） | `.sys-recent-cards` / `.recent-song-grid` |
| 本周精选 / 已下载 | `CarRail` | `.rail-x` |
| 播客卡行 | `CarRail` | `.rail-x` |
| 频道胶囊 / 来源胶囊 | `CarRail` 无 snap | `.hd-inline-options` |

规则：
- `showsHorizontalScrollIndicator={false}` + `overScrollMode="never"`，滚动条不出现；
- 卡片轨带 `snapToInterval = 卡宽 + gap`、`decelerationRate="fast"`，停手停在整卡，不会停半张；
- 列表不再 `slice(0, N)` 截断，超出部分靠滑动；
- 胶囊轨不加 snap（宽度不一）。

对应实现：`src/car/cards.tsx` 的 `CarRail`。

## 四、歌手圆图（1204b 统一）

同一实体不再两副面孔：原「收藏的歌手」用方卡、「歌手」tab 用圆图，现统一为 `CarArtistTile`。

- 圆图 72 / 84（面板内 2 列），外环 `rgba(tint,.44)` 2px，随封面取色；
- 名称居中在圆下方（`M.title` 字号），无图走 CarArt 音符占位。

## 五、播放页氛围底

- 顶部封面色光晕：`rgba(tint,.34) → rgba(tint,.10) @0.45 → 页面底色`。
- 不做整图高斯模糊：白/黑封面模糊后会把整屏染成灰片（实测已回退该方案）。
- 无封面 / 取色失败：走纯色渐变，不出现空洞。

## 六、车机安全区（顶栏 / 底部 dock）

- 画布 = 逻辑高 720、宽 1280–1920 自适应，只落在安全区内。
- `safeTop = max(systemInsets.top, 10) + 手动让位`；底部同理。10dp 是 ROM 报 0 insets 时的最小呼吸边距。
- 车机安全区页新增**快速预设**：手机/平板模拟（0/0）、真车（56/72）、只让顶栏 56、只让 dock 72；沿用 4dp 步进微调 + 红带/绿框参考线。
- 实测：套用 56/72 后画布整体内缩，系统状态栏与手势条不再压内容。

## 七、主题锁定深色

车机形态固定 `dark`（`Nm2Viewport` 只认 dark/light，纯黑无对应样式会破相；浅色下白字压白底同样不可用）。进入 car 时若残留 `light` 会强制回深色；头部与播放页的主题切换按钮已移除。

## 八、跨端覆盖对照

| 能力 | docker(HD Web) | car | 状态 |
|---|---|---|---|
| 歌单卡 | nm2 cover-card | CarRecCard | ✅ 取色 |
| 歌曲卡 | nm2 song-card | CarSongCard | ✅ 取色 |
| 播客卡 | nm2 podcast-card | CarPodcastCard | ✅ 取色 |
| 续播行 | nm2 recent-card | CarResumeItem | ✅ 取色 |
| 歌手 | artist-tile | CarArtistTile | ✅ 圆图+取色环 |
| 播放页 | player backdrop | CarPlayer 光晕 | ✅ 取色 |
| 主题 | 深/浅 | 深色锁定 | ⚠️ 端适配 |
| 安全区 | 浏览器无 | insets+预设 | ✅ 车机专属 |

## 九、待同步 / 已知项

1. **web 侧亮度归一**：`NextMusic-HD-Web/card-tint.js` 仍是原算法，浅色封面在 web 上同样会发灰。建议把 `projectTint`（目标亮度 58 / 196）同步进去，一处改动三端一致；本轮未动线上 9527。
2. hdnext 复用页（设置、账号、全部设置）在车机上横向拉伸偏宽、行距偏大，属车机 token 覆写缺口，未在本轮范围内。
3. 播客数据缺封面时只能走 no-tint 态，属数据层问题。

## 十、验证

- 构建：`NextMusic/android` → `JAVA_HOME=/opt/jdk-17.0.21+9 ./gradlew assemblePhoneRelease`（三合一包 `com.mubeyworks.nextmusic`，车机形态运行时自适应；独立 `.hd` flavor 已移除）。
- 设备：LG（LM-V409N，adb `LMV409N5d910afc`，1920×1080 横屏模拟），设置 → 外观 → 界面形态 → 车机。
- 截图：`NextMusic/.work/shots-1204b/`。