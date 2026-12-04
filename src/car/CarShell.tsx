// CarShell.tsx —— 车机外壳 v2（1:1 对齐 CAR 原型 car.js / car.css）
// rail(品牌 + 6 导航 + 播放) + header(返回 + 面包屑 + 搜索胶囊 + 主题/设置/头像) + main(左播放面板 + 内容区)
// 内容区：首页/车机安全区走车机原生页；其余路由复用 src/hdnext 原生页面族（功能闭环 + 视觉同源），
// 由 carcss.ts 覆写为车机度量。画布：高恒 720、宽 1280~1920 自适应，落在「系统 insets + 手动让位」安全区内。
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BackHandler, Image, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, type IconName } from '../theme/Icon';
import { useApp, resolveAvatar } from '../state/AppState';
import { settings, useSettings } from '../services/settings';
import type { SongItem } from '../services/server';
import { MAIN_ROUTES, NM2FormContext, NM2NavContext, ROUTE_TITLES, type NM2Nav, type NM2Route } from '../hdnext/router';
import { ModalHost, Screen } from '../hdnext/HDMain';
import { GridTuning } from '../hdnext/ui';
import { setNM2Nav } from '../hdnext/global';
import { View as Nm2ViewRaw, Nm2Viewport as Nm2ViewportRaw, setNm2ExtraCss } from '../hdnative/rn';
// 垫片组件是 forwardRef 无 props 类型（hdnext 侧同类报错为历史噪声），车机侧显式收口成宽松组件类型
const Nm2View = Nm2ViewRaw as unknown as React.ComponentType<any>;
const Nm2Viewport = Nm2ViewportRaw as unknown as React.ComponentType<any>;
import { carCss } from './carcss';
import { carColors, carDockWidth, carMetrics, type CarColors, type CarMetrics } from './carmetrics';
import { CarHome } from './CarHome';
import { CarPanel } from './CarPanel';
import { CarPlayer } from './CarPlayer';
import { CarSettings } from './CarSettings';
import { CarExplore } from './CarExplore';
import { CarBoards } from './CarBoards';
import { CarPodcast } from './CarPodcast';
import { CarMyMusic } from './CarMyMusic';
import { CarLibrary } from './CarLibrary';
import { CarTouch } from './CarTouch';
import brandMark from '../assets/brand/mark.png';

/** 车机最小呼吸边距（dp）：ROM 报 0 insets 时的兜底，真车再靠手动让位补足顶栏/底 dock */
const CAR_MIN_EDGE = 10;
const CANVAS_H = 720;
const CANVAS_MIN_W = 1280;
const CANVAS_MAX_W = 1920;

/** 原型 car.js navigation：推荐/探索/榜单/播客/我的/媒体库 */
const RAIL: { key: string; icon: IconName; label: string }[] = [
  { key: 'home', icon: 'home', label: '推荐' },
  { key: 'explore', icon: 'search', label: '探索' },
  { key: 'boards', icon: 'ranking', label: '榜单' },
  { key: 'podcast', icon: 'podcast', label: '播客' },
  { key: 'mymusic', icon: 'heart', label: '我的' },
  { key: 'library', icon: 'library', label: '媒体库' },
];

const MY_GROUP = new Set(['favorites', 'recent', 'mymusic', 'import', 'artist', 'album']);
const LIB_GROUP = new Set(['library', 'provider', 'providers', 'cloud', 'public', 'device']);
const LOCAL_TITLES: Record<string, string> = { carsettings: '车机安全区' };
/** 车机面包屑标题：与 CAR 原型 car.js 的 titles 表一致（原型 explore=探索音乐） */
const CAR_TITLES: Record<string, string> = { explore: '探索音乐', home: '为我推荐' };

/** 侧栏归组（原型 arrangeCarPage 的 selected 口径） */
function carGroupOf(route: NM2Route, origin: string): string {
  const n = route.name;
  if (n === 'boards') return 'boards';
  if (MY_GROUP.has(n)) return 'mymusic';
  if (n === 'playlist') return origin || 'mymusic';
  if (LIB_GROUP.has(n)) return 'library';
  if (n === 'home' || n === 'explore' || n === 'podcast') return n;
  return '';
}

function crumbOf(route: NM2Route): string {
  const p = route.params || {};
  if (route.name === 'playlist' || route.name === 'provider') return p.title || ROUTE_TITLES[route.name] || '详情';
  if (route.name === 'artist' || route.name === 'album') return p.title || p.name || ROUTE_TITLES[route.name] || '详情';
  return LOCAL_TITLES[route.name] || CAR_TITLES[route.name] || ROUTE_TITLES[route.name] || 'NextMusic';
}

export function CarShell() {
  const insets = useSafeAreaInsets();
  const { width: winW, height: winH } = useWindowDimensions();
  const s = useSettings();
  const app = useApp();

  // [1204 车机安全区] 系统 insets(真系统栏) + 手动让位(车机 ROM 悬浮顶栏/底 dock)→ 画布只落在安全区内
  // 最小呼吸边距：部分车机 ROM 报 0 insets，也不能让内容贴到屏幕边缘
  const safeTop = Math.max(insets.top, CAR_MIN_EDGE) + (s.carSafeTop || 0);
  const safeBottom = Math.max(insets.bottom, CAR_MIN_EDGE) + (s.carSafeBottom || 0);
  const safeLeft = Math.max(insets.left, 0) + (s.carSafeLeft || 0);
  const safeRight = Math.max(insets.right, 0) + (s.carSafeRight || 0);
  const availW = Math.max(320, winW - safeLeft - safeRight);
  const availH = Math.max(200, winH - safeTop - safeBottom);
  const scale = Math.min(availH / CANVAS_H, availW / CANVAS_MIN_W);
  const canvasW = Math.max(CANVAS_MIN_W, Math.min(CANVAS_MAX_W, Math.floor(availW / scale)));
  const originX = safeLeft + (availW - canvasW * scale) / 2;
  const originY = safeTop + (availH - CANVAS_H * scale) / 2;
  const M = carMetrics(canvasW);
  const dockW = carDockWidth(canvasW);
  const contentW = canvasW - M.rail - dockW - M.mainGap - M.pad * 2;
  const c = carColors();
  // [1204b] 车机锁定深色两档（深色/纯黑）：车载界面不做浅色，避免白字白底与夜间眩光
  const theme = 'dark' as const; // 车机固定深色（Nm2Viewport 只认 dark/light，纯黑无样式会破相）
  useMemo(() => setNm2ExtraCss(carCss(M)), [M]);
  // 从手机/桌面切过来时可能残留浅色主题：车机形态强制回深色
  useEffect(() => { if (s.light) settings.patch({ light: false }); }, [s.light]);

  // 路由栈（与 HDMain 同口径：主导航路由重置栈，其余入栈）
  const [history, setHistory] = useState<NM2Route[]>([{ name: 'home' }]);
  const [playerOpen, setPlayerOpen] = useState(false);
  const [modal, setModal] = useState<NM2Nav['modal']>(null);
  const [song, setSong] = useState<SongItem | null>(null);
  const [notice, setNotice] = useState('');
  const noticeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const originRef = useRef('home');
  const route = history[history.length - 1];

  const notify = useCallback((message: string) => {
    setNotice(message);
    if (noticeTimer.current) clearTimeout(noticeTimer.current);
    noticeTimer.current = setTimeout(() => setNotice(''), 2600);
  }, []);
  const go = useCallback((name: string, params?: Record<string, any>) => {
    setModal(null); setSong(null);
    if (name === 'player') { setPlayerOpen(true); return; }
    setPlayerOpen(false);
    setHistory(stack => {
      if (name === 'playlist') originRef.current = carGroupOf(stack[stack.length - 1], originRef.current);
      return MAIN_ROUTES.has(name) ? [{ name, params }] : [...stack.slice(-14), { name, params }];
    });
  }, []);
  const back = useCallback(() => { setPlayerOpen(false); setModal(null); setSong(null); setHistory(stack => (stack.length > 1 ? stack.slice(0, -1) : [{ name: 'home' }])); }, []);
  const reset = useCallback((name = 'home') => { setHistory([{ name }]); setPlayerOpen(false); setModal(null); setSong(null); }, []);
  const nav = useMemo<NM2Nav>(() => ({
    route, canBack: history.length > 1, go, back, reset,
    openPlayer: () => { setPlayerOpen(true); setModal(null); }, closePlayer: () => setPlayerOpen(false),
    modal, openModal: m => setModal(m), closeModal: () => { setModal(null); setSong(null); },
    songMenu: sg => { setSong(sg); setModal({ type: 'song', song: sg }); }, notify,
  }), [route, history.length, go, back, reset, modal, notify]);
  useEffect(() => { setNM2Nav(nav); return () => setNM2Nav(null); }, [nav]);
  useEffect(() => () => { if (noticeTimer.current) clearTimeout(noticeTimer.current); }, []);
  useEffect(() => {
    const h = BackHandler.addEventListener('hardwareBackPress', () => {
      if (playerOpen) { setPlayerOpen(false); return true; }
      if (modal) { setModal(null); setSong(null); return true; }
      if (history.length > 1) { back(); return true; }
      return false;
    });
    return () => h.remove();
  }, [playerOpen, modal, history.length, back]);

  const active = carGroupOf(route, originRef.current);
  const tuning = useMemo(() => ({ gap: M.gap, min: M.cardMin, car: true }), [M]);

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <View style={{ position: 'absolute', left: originX, top: originY, width: canvasW, height: CANVAS_H, transform: [{ scale }], transformOrigin: 'top left' }}>
        <Nm2Viewport w={contentW} k={1} theme={theme}>
          <Nm2View dataSet={{ nm2: 'shell', layout: 'plain', theme, variant: 'car' }} style={{ flex: 1 }}>
            <NM2NavContext.Provider value={nav}>
              <NM2FormContext.Provider value="car">
                <GridTuning.Provider value={tuning}>
                  <View style={{ flex: 1, flexDirection: 'row', minHeight: 0 }}>
                    {/* rail */}
                    <View style={{ width: M.rail, paddingTop: M.railPadT, paddingBottom: M.railPadB, paddingHorizontal: M.railPadX, alignItems: 'center', gap: M.railGap, borderRightWidth: 1, borderRightColor: c.border, backgroundColor: c.bg }}>
                      <View style={{ alignItems: 'center', gap: M.brandGap, marginBottom: M.brandMb }}>
                        <Image source={brandMark} style={{ width: M.brandImg, height: M.brandImg }} />
                        {M.brandText ? <Text style={{ color: c.text, fontSize: M.brandFs, letterSpacing: -0.4 }}>NextMusic</Text> : null}
                      </View>
                      <View style={{ flex: 1, width: '100%', gap: M.tabsGap }}>
                        {RAIL.map((t, i) => (
                          <RailTab key={t.key} M={M} c={c} icon={t.icon} label={t.label} active={active === t.key} first={i === 0} onPress={() => reset(t.key)} />
                        ))}
                      </View>
                      <CarTouch onPress={nav.openPlayer} accessibilityLabel="打开播放页"
                        style={{ width: '100%', minHeight: M.railPlayerMinH, borderRadius: M.railPlayerRadius, backgroundColor: c.surface, alignItems: 'center', justifyContent: 'center', gap: M.railPlayerGap }}>
                        <Icon name="wave" size={M.railPlayerIcon} color={c.tabInk} />
                        <Text style={{ color: c.text2, fontSize: M.railPlayerFs }}>播放</Text>
                      </CarTouch>
                    </View>

                    {/* 右列：header + main */}
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <CarHeader M={M} c={c} crumb={crumbOf(route)} canBack={nav.canBack} onBack={nav.back} onSearch={() => go('search', { focus: true })} onSettings={() => go('settings')} onAccount={() => go(app.token ? 'server' : 'login')} />
                      <View style={{ flex: 1, flexDirection: 'row', gap: M.mainGap, paddingHorizontal: M.pad, paddingBottom: M.mainPadB, minHeight: 0 }}>
                        <CarPanel M={M} width={dockW} />
                        <View style={{ flex: 1, minWidth: 0 }}>
                          {route.name === 'home' ? <CarHome ctx={{ M, K: 1, contentW }} />
                            : route.name === 'carsettings' ? <CarSettings M={M} />
                              : route.name === 'explore' ? <CarExplore ctx={{ M, K: 1, contentW }} />
                                : route.name === 'boards' ? <CarBoards ctx={{ M, K: 1, contentW }} />
                                  : route.name === 'podcast' ? <CarPodcast ctx={{ M, K: 1, contentW }} />
                                    : route.name === 'mymusic' ? <CarMyMusic ctx={{ M, K: 1, contentW }} />
                                      : route.name === 'library' ? <CarLibrary ctx={{ M, K: 1, contentW }} />
                                        : <Screen route={route} />}
                        </View>
                      </View>
                    </View>
                  </View>
                  {modal ? <ModalHost /> : null}
                  {playerOpen ? <CarPlayer M={M} canvasW={canvasW} onClose={nav.closePlayer} /> : null}
                  {notice ? (
                    <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: 28, alignItems: 'center', zIndex: 100 }}>
                      <View style={{ maxWidth: canvasW - 48, paddingHorizontal: 24, paddingVertical: 16, borderRadius: 18, backgroundColor: '#f5f5f5' }}>
                        <Text style={{ color: '#121212', fontSize: 19 }} numberOfLines={2}>{notice}</Text>
                      </View>
                    </View>
                  ) : null}
                </GridTuning.Provider>
              </NM2FormContext.Provider>
            </NM2NavContext.Provider>
          </Nm2View>
        </Nm2Viewport>
      </View>
      {s.carSafeGuide ? <SafeGuide top={safeTop} bottom={safeBottom} left={safeLeft} right={safeRight} /> : null}
    </View>
  );
}

/** rail 导航项（原型 #tabs .tab：icon 28 / label 18 / min-height 66 / r18，on=品牌 12% 底 + tab-ink） */
function RailTab({ M, c, icon, label, active, first, onPress }: { M: CarMetrics; c: CarColors; icon: IconName; label: string; active: boolean; first?: boolean; onPress: () => void }) {
  return (
    <CarTouch onPress={onPress} tvFirst={first} accessibilityLabel={label}
      style={{ width: '100%', minHeight: M.tabMinH, paddingVertical: M.tabPadV, paddingHorizontal: 4, borderRadius: M.tabRadius, alignItems: 'center', justifyContent: 'center', gap: M.tabGap, backgroundColor: active ? c.brandTint : 'transparent' }}>
      <Icon name={icon} size={M.tabIcon} color={active ? c.tabInk : c.text2} />
      <Text style={{ color: active ? c.tabInk : c.text2, fontSize: M.tabFs, fontWeight: '600', lineHeight: Math.round(M.tabFs * 1.2) }} numberOfLines={1}>{label}</Text>
    </CarTouch>
  );
}

/** header：返回钮 + 面包屑 + 搜索胶囊 + 主题 + 设置 + 头像（原型 #topbar + car.js 注入的 .car-heading） */
function CarHeader({ M, c, crumb, canBack, onBack, onSearch, onSettings, onAccount }: {
  M: CarMetrics; c: CarColors; crumb: string; canBack: boolean; onBack: () => void; onSearch: () => void; onSettings: () => void; onAccount: () => void;
}) {
  const s = useSettings();
  const app = useApp();
  const [avatarErr, setAvatarErr] = useState(false);
  useEffect(() => { setAvatarErr(false); }, [app.avatar, app.base]);
  const avatar = resolveAvatar(app.avatar, app.base, app.token);
  const btn = { width: M.btn, height: M.btn, borderRadius: M.headBtnRadius, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, alignItems: 'center' as const, justifyContent: 'center' as const };
  return (
    <View style={{ height: M.header, paddingVertical: M.headPadV, paddingHorizontal: M.pad, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: M.headGap }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16, flex: 1, minWidth: 0 }}>
        {canBack ? (
          <CarTouch onPress={onBack} accessibilityLabel="返回上一页" style={btn}>
            <Icon name="back" size={M.btnIcon} color={c.text} />
          </CarTouch>
        ) : null}
        <Text style={{ color: c.text, fontSize: M.crumbFs, fontWeight: '700', letterSpacing: -1, flexShrink: 1 }} numberOfLines={1}>{crumb}</Text>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: M.actionsGap }}>
        <CarTouch onPress={onSearch} accessibilityLabel="搜索"
          style={{ width: M.searchW, height: M.searchH, paddingHorizontal: M.searchPadX, borderRadius: M.searchRadius, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, flexDirection: 'row', alignItems: 'center', gap: M.searchGap }}>
          <Icon name="search" size={M.searchIcon} color={c.text2} />
          <Text style={{ color: c.text2, fontSize: M.searchFs, flex: 1 }} numberOfLines={1}>搜索歌曲、歌手、专辑</Text>
        </CarTouch>
        <CarTouch onPress={onSettings} accessibilityLabel="设置" style={btn}>
          <Icon name="settings" size={M.btnIcon} color={c.text2} />
        </CarTouch>
        <CarTouch onPress={onAccount} accessibilityLabel="账号"
          style={{ width: M.avatar, height: M.avatar, borderRadius: M.avatar / 2, backgroundColor: c.brand, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', marginLeft: 4 }}>
          {avatar && !avatarErr
            ? <Image source={{ uri: avatar }} onError={() => setAvatarErr(true)} style={{ width: '100%', height: '100%' }} />
            : <Text style={{ color: '#111214', fontSize: M.avatarFs, fontWeight: '700' }}>{(app.username || 'M').slice(0, 1).toUpperCase()}</Text>}
        </CarTouch>
      </View>
    </View>
  );
}

/** [1204] 安全区参考线：真车上对照车机顶栏/底 dock 校准让位值(红带=让位区,绿框=画布安全区) */
function SafeGuide({ top, bottom, left, right }: { top: number; bottom: number; left: number; right: number }) {
  const band = { position: 'absolute' as const, backgroundColor: 'rgba(255,59,48,0.38)' };
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }}>
      {top > 0 ? <View style={[band, { left: 0, right: 0, top: 0, height: top }]} /> : null}
      {bottom > 0 ? <View style={[band, { left: 0, right: 0, bottom: 0, height: bottom }]} /> : null}
      {left > 0 ? <View style={[band, { left: 0, top: 0, bottom: 0, width: left }]} /> : null}
      {right > 0 ? <View style={[band, { right: 0, top: 0, bottom: 0, width: right }]} /> : null}
      <View style={{ position: 'absolute', left: left, top, right: right, bottom, borderWidth: 2, borderColor: 'rgba(30,215,96,0.9)' }} />
      <View style={{ position: 'absolute', left: left + 8, top: top + 8, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, backgroundColor: 'rgba(0,0,0,0.72)' }}>
        <Text style={{ color: '#fff', fontSize: 13 }}>{`安全区让位 上${top} 下${bottom} 左${left} 右${right}（dp）`}</Text>
      </View>
    </View>
  );
}
