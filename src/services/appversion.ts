// 版本信息：优先读原生 BuildConfig（build.gradle 唯一真源），调试/异常时回退硬编码
import { Dimensions, NativeModules, PixelRatio, Platform } from 'react-native';

const native = NativeModules.AppVersionInfo as { versionName?: string; versionCode?: number; flavor?: string; uiMode?: string } | undefined;

// web 构建(vite define 注入,与 desktop/package.json 同源);原生读 BuildConfig;兜底回退
const webVersion = ((globalThis as { process?: { env?: { APP_VERSION?: string; APP_FLAVOR?: string } } }).process)?.env?.APP_VERSION; // v3.28:process 经 globalThis
export const APP_VERSION = native?.versionName
  ? `${native.versionName} (${native.versionCode})`
  : webVersion || '1.2.15';

// UI 形态：hd = 车机/TV 横屏壳（独立包名），phone = 手机竖版
const webFlavor = ((globalThis as { process?: { env?: { APP_FLAVOR?: string } } }).process)?.env?.APP_FLAVOR;
export const APP_FLAVOR: 'phone' | 'hd' = native?.flavor === 'hd' || webFlavor === 'hd' ? 'hd' : 'phone';
export const IS_HD = APP_FLAVOR === 'hd';

// 设备形态(1028 车机适配):car=车机(触摸为主+系统底部 dock bar)、tv=电视(遥控 D-pad)、normal=手机/桌面
// web 无原生模块→两者恒 false(桌面 web 有键盘,输入/让位按普通端处理)
export const IS_CAR_DEVICE = native?.uiMode === 'car';
export const IS_TV_DEVICE = native?.uiMode === 'tv' || Platform.isTV === true;

// [1203 三合一] Pad 也走 HD 横屏壳:最短边 >=600dp 视为平板(TV 已由 uiMode 判定)
const _win = Dimensions.get('window');
const _shortestDp = Math.min(_win.width, _win.height) / (PixelRatio.get() || 1);
export const IS_PAD_DEVICE = Platform.OS !== 'web' && _shortestDp >= 600;
// [老板令 1111 三版合一] phone 包自适应:TV/Pad 设备直接走 HD 大屏 UI(与 hd flavor 同形态)——单 APK 三态:phone/CarShell(TV/Pad 除外)/TV·Pad→HDMain
export const IS_HD_UI = IS_HD || (!IS_CAR_DEVICE && (IS_TV_DEVICE || IS_PAD_DEVICE));

// carlink(20260920 老板):手机包内嵌车机模式——CarLink/投屏/外接大屏时切 HD 大屏 UI(参照 hd 版)。
// 独立 hd 包恒 true;phone 包读设置(手动开关,v2 蓝牙车机自动检测)。闭包内即时读用 settings.get()。
import { settings } from './settings';
export function isCarUi(): boolean { return IS_HD || settings.get().carModeUi === true; }
