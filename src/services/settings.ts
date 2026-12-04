// 全局应用设置：MMKV 持久化 + 轻量订阅（跨组件响应）
// 注意：不要 import theme/tokens（tokens 反向依赖本模块做启动期主题，避免循环）
import { useState, useEffect } from 'react';
import { Platform, NativeModules } from 'react-native';
import { createMMKV } from 'react-native-mmkv';

const kv = createMMKV({ id: 'nextmusic-settings' });

export type Quality = '128k' | '320k' | 'flac';

export interface AppSettings {
  syncSettingsCloud?: boolean; // v3.28:播放设置云端同步开关(HDSettings 使用,类型此前缺失)
  // 播放
  playQuality: Quality;          // 默认播放音质（在线取链）
  // 下载
  downloadQuality: Quality;
  maxConcurrent: number;         // 同时下载数
  downloadDir: 'public' | 'custom';  // vc84：public=公共音乐目录(默认) / custom=SAF 自选目录
  downloadTreeUri: string;      // custom 模式 SAF tree uri
  // 外观（重启生效：启动时覆写 C token）
  pureBlack: boolean;
  accent: string;                // hex
  light: boolean;                // 浅色主题（桌面 Web 同款浅色盘）
  textSize: 'normal' | 'large';  // 字体大小：标准 / 较大（对齐基线 setProductText）
  uiScale: string;               // HD 界面缩放档位(90%/100%/110%/125%,重启生效)
  showTabLabels: boolean;
  // 启动
  startupPage: 'home' | 'explore' | 'my';
  restorePlayback: boolean;
  // 备份
  backupPlaylists: boolean;
  backupHistory: boolean;
  backupSettings: boolean;
  // 关于页：检查更新的元数据地址（update.json）
  updateUrl: string;
  sourceCatalogUrl: string;  // vc87：音源目录页（一键同步更新用）
  // ===== lxserver 原版播放器设置全量对齐（v2 DEFAULT_SETTINGS 同构） =====
  itemsPerPage: number;                 // 每页条数(20,'all'=全部)
  defaultEntry: string;                 // 默认入口: search|songlist|leaderboard|favorites|localmusic
  enablePublicSources: boolean;         // 显示公开源
  enableServerSources: boolean;         // 1203:使用服务器音源总开关(关→本机只用自定义源解析)
  enableProxyPlayback: boolean;         // 播放走代理
  enableProxyDownload: boolean;         // 下载走代理
  enableAutoProxy: boolean;             // 自动代理
  enableCustomProxy: boolean;           // 自定义代理
  customProxyUrl: string;               // 代理模板({url} 占位)
  enableOnlyDownloadMode: boolean;      // 仅下载模式
  hotSearchLimit: number;               // 热搜数量
  lyricFontSize: number;                // 歌词字号倍数
  lyricFontFamily: string;              // 歌词字体
  switchPlaylistOnSearchPlay: boolean;  // 搜索播放切换队列
  switchPlaylistOnSongListPlay: boolean;// 歌单播放切换队列
  showSidebarSongInfo: boolean;         // 侧栏封面
  enableCrossfade: boolean;             // 淡入淡出
  keepScreenAwake: boolean;             // 屏幕常亮
  enableKeyboardShortcuts: boolean;     // 键盘快捷键
  showLyricTranslation: boolean;        // 歌词翻译
  showLyricRoma: boolean;               // 歌词罗马音
  swapLyricTransRoma: boolean;          // 交换翻译/罗马音
  autoCompactPlaybar: boolean;          // 自动精简控制栏
  enableAutoSwitchSource: boolean;      // 自动换源
  enableAutoSwitchApiSource: boolean;   // 自动解析换源
  enableAutoSkipOnError: boolean;       // 失败自动下一曲
  enableAutoDegradeQuality: boolean;    // 自动降低音质
  playbackErrorPriority: string;        // 失败处理优先级 platform,quality,next
  enablePreloader: boolean;             // 预读下一首
  enableSmtcLyric: boolean;             // SMTC 歌词(桌面)
  showFooterVisualizer: boolean;        // 底部可视化
  footerVisualizerStyle: string;        // bars|pulse|...
  showDetailVisualizer: boolean;        // 播放页可视化
  detailVisualizerStyle: string;
  visualizerOpacity: number;
  visualizerGlobalStyle: string;
  enableServerCache: boolean;           // 服务器缓存歌曲
  enableServerLyricCache: boolean;      // 服务器歌词缓存
  embedLyricToFile: boolean;            // 下载嵌入歌词
  serverCacheLocation: string;          // data|root
  serverCacheNamingPattern: string;     // simple|standard
  enableRemaster: boolean;              // 下载目录洗版
  enableLyricCache: boolean;            // 本地歌词缓存
  enableSongUrlCache: boolean;          // 链接缓存
  enableLyricGlow: boolean;             // 歌词荧光
  enablePersistentToken: boolean;       // 持久化 Token
  playerBackground: string;             // 播放页背景 blur|solid|dark
  carModeUi: boolean;                   // carlink:手机包内嵌车机模式(切 HD 大屏 UI)
  formForce: 'auto' | 'phone' | 'car' | 'hd';  // vc185 三合一调试:最终形态显式覆盖(auto=环境自动判定;TV 上测 car/hd 用)
  hdBottomInset: number;                // HD/车机底部系统栏让位高度(车机 dock bar 覆盖播放条时调大;1028 老板令)
  // [1204 车机安全区] 车机顶栏/底 dock 多为 ROM 悬浮窗,系统 insets 读不到 → 手动让位(dp),叠在 insets 之上
  carSafeTop: number;                   // 顶部状态栏额外让位
  carSafeBottom: number;                // 底部 dock bar 额外让位
  carSafeLeft: number;                  // 左侧让位(竖屏车机/异形屏)
  carSafeRight: number;                 // 右侧让位
  carSafeGuide: boolean;                // 显示安全区参考线(真车校准用)
  saveAccountSettingsToFile: boolean;   // 账号设置存文件
  autoUpdateNetworkList: boolean;       // 自动更新网络歌单
  networkListAutoCheckInterval: string; // 检测间隔 6h
  favoriteSidebarOrder: string[];       // 收藏侧栏排序
  preferServerCache: boolean;           // 优先缓存播放
  cacheMode: 'file' | 'link';           // 缓存方式: file=歌曲文件落盘 / link=仅存取链链接
  remoteSyncUrl: string;                // 远程同步地址
  remoteSyncCode: string;               // 远程同步连接码
  enableClientModeSync: boolean;        // 客户端模式同步
  lastRemoteSyncMode: string;           // 上次远程同步模式
  deduplicatePlaylistByQuality: boolean;// 同 ID 歌曲仅最高音质
  favPickSheet: boolean;               // 收藏行为(老板 1124):true=点收藏弹面板选歌单 / false=直接进「我喜欢的」
  enableLocalServer: boolean;          // #409/#417:桌面独有,内嵌本地后端(127.0.0.1:9527)开关
}

// lx34 清理：autoplay/gapless/volumeNormalize/viz*/autoBackup/proxy/wifiOnly 无真实实现，选项与存储键一并移除；
// 旧备份/旧持久化里的多余键在 load 合并时无害残留，不迁移。

export const DEFAULTS: AppSettings = {
  playQuality: '320k',
  downloadQuality: '320k',
  maxConcurrent: 3,
  downloadDir: 'public',
  downloadTreeUri: '',
  pureBlack: false,
  accent: '#1ED760',
  light: false,
  textSize: 'normal',
  uiScale: Platform.OS === 'web' ? '100%' : ((NativeModules.AppVersionInfo as { uiMode?: string } | undefined)?.uiMode === 'car' ? '150%' : '100%'), // 1203 老板令:桌面端 1:1 对齐 Docker Web,默认 100%;车机 150%(1028 老板令);其他 100%。缩放由 html zoom 统一施加,勿在 shell 再叠一层
  showTabLabels: true,
  startupPage: 'home',
  restorePlayback: true, // 全端默认开：冷启动恢复队列+当前曲（暂停态），点播放才取链续播——不卡启动、不丢上下文（lx45）
  backupPlaylists: true,
  backupHistory: false,
  backupSettings: true,
  updateUrl: '',
  sourceCatalogUrl: '',
  // ===== v2 默认值(与原版 DEFAULT_SETTINGS 逐项一致) =====
  itemsPerPage: 20,
  defaultEntry: 'favorites',
  enablePublicSources: true,
  enableServerSources: true,
  enableProxyPlayback: false,
  enableProxyDownload: false,
  enableAutoProxy: true,
  enableCustomProxy: false,
  customProxyUrl: '',
  enableOnlyDownloadMode: true,
  hotSearchLimit: 20,
  lyricFontSize: 1.25,
  lyricFontFamily: '',
  switchPlaylistOnSearchPlay: true,
  switchPlaylistOnSongListPlay: true,
  showSidebarSongInfo: false,
  enableCrossfade: true,
  keepScreenAwake: true,
  enableKeyboardShortcuts: true,
  showLyricTranslation: true,
  showLyricRoma: false,
  swapLyricTransRoma: false,
  autoCompactPlaybar: true,
  enableAutoSwitchSource: true,
  enableAutoSwitchApiSource: true,
  enableAutoSkipOnError: true,
  enableAutoDegradeQuality: true,
  playbackErrorPriority: 'platform,quality,next',
  enablePreloader: true,
  enableSmtcLyric: true,
  showFooterVisualizer: true,
  footerVisualizerStyle: 'bars',
  showDetailVisualizer: false,
  detailVisualizerStyle: 'pulse',
  visualizerOpacity: 0.5,
  visualizerGlobalStyle: 'blocks',
  enableServerCache: true,
  enableServerLyricCache: true,
  embedLyricToFile: true,
  serverCacheLocation: 'root',
  serverCacheNamingPattern: 'simple',
  enableRemaster: false,
  enableLyricCache: true,
  enableSongUrlCache: true,
  enableLyricGlow: true,
  enablePersistentToken: false,
  playerBackground: 'blur',
  carModeUi: false,
  formForce: 'auto',
  hdBottomInset: 0,
  carSafeTop: 0,
  carSafeBottom: 0,
  carSafeLeft: 0,
  carSafeRight: 0,
  carSafeGuide: false,
  saveAccountSettingsToFile: true,
  autoUpdateNetworkList: false,
  networkListAutoCheckInterval: '6h',
  favoriteSidebarOrder: [],
  preferServerCache: true,
  cacheMode: 'file',
  remoteSyncUrl: '',
  remoteSyncCode: '',
  enableClientModeSync: false,
  lastRemoteSyncMode: 'merge_remote_local',
  deduplicatePlaylistByQuality: true,
  favPickSheet: true, // 默认弹面板选歌单(老板 1124);关闭=红心一键进「我喜欢的」
  enableLocalServer: false, // 桌面内嵌本地后端默认关,手动开启
};

function load(): AppSettings {
  try {
    const merged = { ...DEFAULTS, ...JSON.parse(kv.getString('settings') || '{}') } as AppSettings;
    if (merged.downloadDir !== 'custom') merged.downloadDir = 'public';
    // 1105 通用 APK:运行时自动检测 TV/car → 切 HD UI(手机包自动适配大屏设备)
    // [老板令 1107 10:29] 车机模式纯环境自动检测,双向钳制:uiMode∈{tv,car}→true;其余一律 false
    // (单向只开的年代手机手动开 true 后遗留无法回退——实锤;钳 false 自动纠正所有遗留态)
    // 测试通道(adb,无需 UI 开关): wm size 1920x720 + wm density 160 → 重启 → 宽屏≥1400dp 自动 car;reset 回 phone
    const _nmUi = (NativeModules.AppVersionInfo as { uiMode?: string } | undefined)?.uiMode;
    merged.carModeUi = _nmUi === 'tv' || _nmUi === 'car'; // vc84：默认公共;历史 private 归一
    if (kv.getString('lx45m') !== '1') { merged.restorePlayback = true; kv.set('lx45m', '1'); } // lx45：历史用户从未动过此开关也视默认开（老安装存量 false 覆盖新默认）
    // 1104 LEO 定位(实车元素小主因):车机旧存储 uiScale '100%' 压过新默认 150%(任何 settings.set 都固化全字段)——车机一次性迁移(用户后续主动改不受影响,迁移标记后不再触发)
    if ((NativeModules.AppVersionInfo as { uiMode?: string } | undefined)?.uiMode === 'car' && merged.uiScale === '100%' && kv.getString('car150m') !== '1') {
      merged.uiScale = '150%'; kv.set('car150m', '1'); kv.set('settings', JSON.stringify(merged));
    }
    // 1203 老板令(桌面端 1:1 对齐 Docker Web):旧默认 125% 已随"zoom² 叠乘"一起把界面撑大 56%,
    // 老安装里固化的 '125%' 一次性归一到 100%(用户之后手动改档不受影响,迁移标记后不再触发)
    if (Platform.OS === 'web' && merged.uiScale === '125%' && kv.getString('uis100m') !== '1') {
      merged.uiScale = '100%'; kv.set('uis100m', '1'); kv.set('settings', JSON.stringify(merged));
    }
    return merged;
  } catch { return { ...DEFAULTS }; }
}

let current: AppSettings = load();
const listeners = new Set<() => void>();

export const settings = {
  get(): AppSettings { return current; },
  set<K extends keyof AppSettings>(key: K, value: AppSettings[K]) {
    current = { ...current, [key]: value };
    kv.set('settings', JSON.stringify(current));
    listeners.forEach(fn => fn());
  },
  patch(p: Partial<AppSettings>) {
    current = { ...current, ...p };
    kv.set('settings', JSON.stringify(current));
    listeners.forEach(fn => fn());
  },
};

export function onSettings(fn: () => void) { listeners.add(fn); return () => { listeners.delete(fn); }; }

export function useSettings(): AppSettings {
  const [s, setS] = useState(current);
  useEffect(() => {
    const fn = () => setS(settings.get());
    listeners.add(fn);
    return () => { listeners.delete(fn); };
  }, []);
  return s;
}

// 外观 token 覆写已迁移到 theme/tokens.ts 的 applyBootTheme()（模块加载期执行，早于一切 StyleSheet.create）
// 运行时切换主题：改设置后需重启应用（RestartModule）才作用于已固化的样式

export const QUALITY_LABEL: Record<Quality, string> = {
  '128k': '128k 标准',
  '320k': '320k 高品质',
  'flac': 'FLAC 无损',
};
