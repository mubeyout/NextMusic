// HD 主题/缩放 热重载工具
// 由 HDSettings 内的本地实现抽出，供 HDMain 等模块复用（merge 1204 时引用了本文件但未提交）
import { NativeModules } from 'react-native';
import { createMMKV } from 'react-native-mmkv';

const Restart = NativeModules.AppRestart as { restart: () => void } | undefined;
// lx48: 主题/缩放切换热重载(JS bundle reload,样式全量重建;音乐不断、无退出动画)
const HotReloadMod = NativeModules.AppReload as { reload: () => void } | undefined;

// resume = 重载前在播 → 标记断点续播(reload 后自动接同一首同一位置)
export const hdRestart = (resume?: boolean) => {
  try { createMMKV({ id: 'nextmusic-playback' }).set('rr', resume ? '1' : ''); } catch { /* ignore */ }
  setTimeout(() => { if (HotReloadMod?.reload) HotReloadMod.reload(); else Restart?.restart(); }, 350);
};

// web/桌面：设置已落 MMKV，整页 reload（各屏 StyleSheet 模块加载期固化旧色）
export const hdWebReload = () => {
  try { createMMKV({ id: 'nextmusic-playback' }).set('rr', '1'); } catch { /* ignore */ }
  setTimeout(() => { const l = (globalThis as { location?: { reload: () => void } }).location; l?.reload(); }, 200);
};