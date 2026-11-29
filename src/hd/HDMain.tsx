// HD(车机/TV)主壳 —— 对齐桌面版:左侧 174dp 侧栏(发现/我的乐库/歌单 三组)
// + 内容区(层叠保状态) + 底部 64dp 桌面式播放条
// 业务层(播放引擎/音源/媒体库)全复用 phone 版,仅 UI 形态不同
import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Image, Platform } from 'react-native';
const IS_WEB = Platform.OS === 'web';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '../theme/Icon';
import { C, H, SH, fmtSec  } from './hdtokens';
import { HDTouch } from './HDTouch';
import { subSearchSeed } from '../state/searchSeed'; // [老板 1110] 播放页点歌手→切搜索 tab
import { useSeekBar } from '../hooks/useSeekBar'; // R6 全 app 统一 seek
import { usePlayer, usePlayerProgress } from '../state/PlayerProvider';
import { onSettings, settings, useSettings } from '../services/settings';
import { hdRestart, hdWebReload } from './hdruntime';
import { effectiveBottomInset } from './hdstyle';
import { IS_CAR_DEVICE } from '../services/appversion';
import { toast } from '../components/Dialog';
import { enqueueDownload, isWebServerMode } from '../services/downloads';
import { webDownloadActionItems } from './hdmenubuilders';
import { hdActions } from './HDActions';
import { hdNav, hdInnerRef } from './hdnav';
import { useFav } from '../state/useFav';
import { HDCollect } from './HDCollect';
import { NavigationContainer, DefaultTheme, StackActions, NavigationIndependentTree } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { HDHome } from './HDHome';
import { HDSearch } from './HDSearch';
import { HDBoards } from './HDBoards';
import { HDDiscover } from './HDDiscover';
import { HDPodcast } from './HDPodcast';
import { HDMy } from './HDMy';
import { HDLibrary } from './HDLibrary';
// lx84:内容区嵌套栈内页(侧栏恒固定,内页只在右侧切换;TV 设置族走根栈,v1.2.5 起 web 也内页化)
import { HDPlayerSafe } from './HDPlayer';
import { HDPlaylistDetailScreen } from './HDPlaylistDetail';
import { HDAuthLoginScreen } from './HDAuthLogin';
import { HDQueueScreen } from './HDQueue';
import { HDCommentsScreen } from './HDComments';
import { PlayerSettingsScreen } from '../screens/PlayerSettingsScreen';
import { ImportPlaylistScreen } from '../screens/ImportPlaylistScreen';
import { FxScreen } from '../screens/FxScreen';
import { HDFxScreen } from './HDFxScreen'; // v3.20(老板):web/pc 重构版均衡器与音效页
import { LicenseScreen } from '../screens/LicenseScreen'; // [D1 WP2] 授权与升级(双侧注册铁律)
import { ProviderBrowseRoute } from '../screens/MediaLibsScreen';
import { CloudLibraryScreen } from '../screens/CloudLibraryScreen'; // [KAI 20261008 老板 02:28] 云曲库轨道入口存在但屏幕从未注册=railNav 静默无操作=留发现页
import { MyLibAlbumRoute, MyLibArtistRoute } from '../screens/MyLibraryScreen';
import { PublicLibraryScreen, PublicLibAlbumRoute, PublicLibArtistRoute, PublicLibWallRoute } from '../screens/PublicLibraryScreen'; // ④公共曲库(LEO v2.2 规格④)+全墙页
import { ServerLocalLibraryScreen } from '../screens/ServerLocalLibraryScreen'; // [web]本地曲库(服务器侧目录,升级稿 §二)
import { ArtistFavScreen } from '../screens/ArtistFavScreen'; // lx161:收藏歌手
import { HDArtistDetailScreen } from './HDArtistDetail';
import { AlbumFavScreen } from '../screens/AlbumFavScreen'; // v1.2.9 桌面:收藏专辑入口
import { HDAlbumDetailScreen } from './HDAlbumDetail';
import { ProviderEditScreen } from '../screens/ProviderEditScreen';
import { ProviderDetailScreen } from '../screens/ProviderDetailScreen';
import { HDDownloadsScreen } from './HDDownloads';
import { HDDeviceMusicScreen } from './HDDeviceMusic';
import { SearchScreen } from '../screens/SearchScreen';
import { RoutePage } from '../screens/RouteScreen';
import { SourcesScreen, AccountScreen } from '../screens/SourcesAccountScreens';
import { AuthSignupScreen } from '../screens/AuthSignupScreen';
// v1.2.5 桌面:设置族内页化——侧栏恒固定,设置也在内容区加载(老板);TV 仍走根栈全屏(lx84 定夺不变)
import { HDSettingsScreen } from './HDSettings';
import { BasicSettingsScreen, ThemeScreen, AboutScreen, DownloadsSettingsScreen, BackupSettingsScreen } from '../screens/SettingSubScreens';
import { ManualScreen, DeployGuideScreen, FaqScreen, ChangelogScreen } from '../screens/HelpScreens';

// 对齐桌面版侧栏:发现 = 为我推荐/播客/探索/榜单
/* [产品包HD] 顶条面包屑页名映射 */
const TOPBAR_NAMES: Record<string, string> = { Tabs: '为我推荐', Player: '正在播放', Queue: '播放队列', PlaylistDetail: '歌单', Discover: '探索', MediaLibs: '媒体库', Downloads: '下载管理', DeviceMusic: '本地音乐', Comments: '评论', ArtistDetail: '歌手', AlbumDetail: '专辑', Settings: '设置', Search: '搜索', ImportPlaylist: '导入歌单', Fx: '音效', Sources: '音源管理', Account: '账号', CloudLibrary: '云曲库', PublicLibrary: '公共曲库', MyLibrary: '我的音乐', BoardsSquare: '排行榜' };
// Web 基线:顶栏返回钮仅内页显示;侧栏直达的根级页不返回(对齐 #headerBack 默认 hidden,updatePageBack 控制)
const ROOT_ROUTES = new Set(['Tabs', 'Discover', 'BoardsSquare', 'MyLibrary', 'MediaLibs', 'CloudLibrary', 'PublicLibrary']);

const InnerStack = createNativeStackNavigator();
const hdInnerTheme = { ...DefaultTheme, colors: { ...DefaultTheme.colors, background: C.bg, card: C.bg, text: C.text, primary: C.brand, border: 'transparent' } };
// lx127:内容区→播放条 焦点桥(不可见,滚到内容底部后 DOWN 直达播放条;老板:D-pad 只有绕侧栏底部才能进)
// #015:条高 2→8(2px 焦点引擎难命中)+导出 usePbFocusTarget 供末行卡显式 nextFocusDown
let pbBridgeHandle: number | null = null;
const pbBridgeSubs = new Set<() => void>();
export function usePbFocusTarget(): number | null {
  const [h, setH] = useState(pbBridgeHandle);
  useEffect(() => { const f = () => setH(pbBridgeHandle); pbBridgeSubs.add(f); return () => { pbBridgeSubs.delete(f); }; }, []);
  return h;
}
export function FocusBridge({ active }: { active?: boolean }) {
  const [, tick] = useState(0);
  useEffect(() => { const f = () => tick(n => n + 1); pbBridgeSubs.add(f); return () => { pbBridgeSubs.delete(f); }; }, []);
  if (!active || pbBridgeHandle == null) return null;
  return (
    <HDTouch style={{ height: 8, marginTop: 4 }} focusStyle={false} onPress={() => {}} nextFocusDown={pbBridgeHandle} />
  );
}

// 侧栏 tab 点击:切 tab 同时把内容区栈收回首屏(内页开着时点侧栏=回内容首页,桌面司约)
const hdInnerPop = () => {
  try {
    if (hdInnerRef.isReady()) hdInnerRef.dispatch(StackActions.popToTop());
  } catch { /* 栈未就绪忽略 */ }
};

// 侧栏跳转:内容栈先回底再进新页(侧栏=顶级导航,桌面司约——避免返回时落回上一个内页)
const railNav = (s: string, p?: object) => {
  hdInnerPop();
  hdNav()?.navigate(s, p);
};

// v1.2.7 桌面(老板:全面核查统一,更适配桌面规范):phone 桥接屏缩放适配层——
// HD 屏 token=桌面px×0.75,phone 屏是原生 px;v1.2.6 缩放源修正后并排密度差一截(设置子页字体特大)。
// 全部桥接 phone 屏(队列/评论/Fx/媒体库族/下载/榜单广场/搜索/设置族/账号族)包 0.75 缩放,与 HD 屏密度统一;
// TV/原生侧原样返回组件,零 diff。Route(投屏弹层)除外——absolute 弹层定位不适用 transform 缩放
// [KAI 20261001] 桥接缩放包装必须按原组件缓存——原先每次调用新建 W 组件身份，
// 而 HDMain JSX 里内联调用（component={withPhoneScale(X)}）→ HDMain 每次重淄=全部桥接屏
// 整树重挂(状态/手势/滚动全灭+focus effect 重跑)。缓存后同原组件恒同身份，重淮不重挂。
const phoneScaleCache = new Map<React.ComponentType<Record<string, unknown>>, React.ComponentType<Record<string, unknown>>>();
export const withPhoneScale = (Cmp: React.ComponentType<Record<string, unknown>>) => {
  if (!IS_WEB) return Cmp;
  const hit = phoneScaleCache.get(Cmp);
  if (hit) return hit;
  // web: CSS zoom 替代 transform scale——zoom 参与布局,ScrollView 尺寸/滚轮坐标自动适配
  // (transform 0.75 下 RNW ScrollView 计算布局尺寸按未缩放值,底部内容不可达=裁切,老板实测)
  const W = (props: Record<string, unknown>) => (
    <div style={{ width: '100%', height: '100%', zoom: 0.75, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
      <Cmp {...props} />
    </div>
  );
  W.displayName = 'PhoneScale';
  phoneScaleCache.set(Cmp, W);
  return W;
};

// v1.2.5 桌面平台探测(win/linux 品牌行顶入轨道,mac 轨道留给红绿灯)
const NM_PLAT = IS_WEB ? String((globalThis as unknown as { nmDesktop?: { platform?: string } }).nmDesktop?.platform || '') : '';
const NM_MAC = NM_PLAT === 'darwin';
const HAS_DESKTOP_BRIDGE = !!NM_PLAT; // 空串=纯浏览器(服务端部署),Electron web=平台字符串

export function HDMain() {
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<number>(0);
  // [老板 1110] 播放页点歌手:种词即切搜索 tab + inner 栈收回首屏(否则停在歌单页=「跳回歌单」);词由 HDSearch 订阅/晚挂载取词消费
  useEffect(() => subSearchSeed(() => { setTab(2); hdInnerPop(); }), []);
  const [pbCollect, setPbCollect] = useState<import('../services/server').SongItem | null>(null);
  const [innerRoute, setInnerRoute] = useState<string>('Tabs'); // 常驻 bar 按内页路由显隐(Player 时隐藏)
  const showBack = !ROOT_ROUTES.has(innerRoute);
  // 1028 车机适配:底部安全让位(星愿实测系统栏 112px，设置可覆盖)响应式镜像(设置改即生效;播放条整体抬升)
  // 取 max(运行时 insets.bottom, effectiveBottomInset())——其他品牌车机 insets 真实值更大时跟随(宁多勿压)
  const [botLift, setBotLift] = useState(Math.max(insets.bottom, effectiveBottomInset()));
  useEffect(() => onSettings(() => setBotLift(Math.max(insets.bottom, effectiveBottomInset()))), [insets.bottom]);
  const s = useSettings();
  const { playing } = usePlayer();
  const [innerP, setInnerP] = useState<Record<string, unknown> | null>(null); // v3.27:内页 params(歌单/历史/账号选中态)
  // 面包屑标题:详情屏按参数区分 收藏/最近/普通歌单(对齐 Web #breadcrumb 随页变)
  const topTitle = innerRoute === 'PlaylistDetail'
    ? (innerP?.localId === 'loves' ? '我喜欢的' : innerP?.history ? '最近播放' : (TOPBAR_NAMES.PlaylistDetail || '歌单'))
    : (TOPBAR_NAMES[innerRoute] || '为我推荐');

  // [KAI 20261001] Tabs 屏 children 稳定引用——只随 tab 变;HDMain 无关重渲不再级联进 Tabs 屏
  const tabsChildren = useCallback(() => <TabsHost tab={tab} setTab={setTab} />, [tab, setTab]);

  return (
    <View style={[st.screen, { paddingLeft: insets.left, paddingTop: Math.max(insets.top, IS_CAR_DEVICE ? 72 : 0) }]}>
      {/* 1028 星愿安全区:左侧只跟运行时 insets(实车实测固定 96 兑底致无左 bar 车型空一大块——老板实测回退);顶部 72 保留(实锤重叠过) */}
      {/* [产品包HD 批3] 上层行:侧栏+内容区(播放条全宽拉通,侧栏止于播放条上方——设计 #hdSidebar bottom:var(--bar)) */}
      <View style={{ flex: 1, flexDirection: 'row' as const }}>
      {/* ===== 侧栏(桌面版结构) ===== */}
      <View style={IS_WEB ? st.sidebarWrapWeb : st.sidebarWrap}>
        {IS_WEB ? (
          /* v1.2.5 桌面(老板:brand 在导航占太高):品牌行独立于滚动区——
           * win/linux 负 margin 顶入 36px 顶部轨道(轨道透明,整行仍是拖拽面,品牌不可点无副作用);
           * mac 轨道留给红绿灯,品牌行紧在轨道下方 */
          <View style={(NM_MAC || !HAS_DESKTOP_BRIDGE) ? st.brandRowMac : st.brandRowRail}>
            <Image source={require('../assets/brand/mark.png')} style={NM_MAC ? st.logoMarkMac : st.logoMarkRail} />
            <View style={{ flex: 1, flexDirection: 'row', alignItems: 'flex-end' }}>
              <Text style={st.brandNameWeb}>Next<Text style={{ color: C.brand }}>Music</Text></Text>
              <Text style={{ fontSize: 8, letterSpacing: 2, color: C.text3, marginLeft: 5, marginBottom: 1 }}>HD</Text>
            </View>
          </View>
        ) : null}
        <ScrollView
          style={{ flex: 1, backgroundColor: C.bg }}
          contentContainerStyle={{ paddingTop: IS_WEB ? 4 : 3, paddingBottom: 6, gap: 2 }}
          showsVerticalScrollIndicator={false}
        >
          {!IS_WEB ? (
            <View style={st.brandRow}>
              <Image source={require('../assets/brand/mark.png')} style={st.logoMark} />
              <View style={{ flex: 1 }}>
                <Text style={st.brandName}>Next<Text style={{ color: C.brand }}>Music</Text></Text>
              </View>
            </View>
          ) : null}

          {/* Web 基线 productNavHTML 三组:发现 / 我的音乐 / 曲库(分组标题 product-nav-group) */}
          <Group label="发现" top={0} />
          <NavItem icon="home" label="为我推荐" active={(innerRoute === 'Tabs' && tab === 0)} first onPress={() => { setTab(0); hdInnerPop(); }} />
          <NavItem icon="search" label="探索" active={innerRoute === 'Discover'} onPress={() => railNav('Discover')} />
          <NavItem icon="ranking" label="榜单" active={innerRoute === 'BoardsSquare'} onPress={() => railNav('BoardsSquare')} />
          <NavItem icon="podcast" label="播客" active={innerRoute === 'Tabs' && tab === 1} onPress={() => { setTab(1); hdInnerPop(); }} />
          <Group label="我的音乐" />
          <NavItem icon="heart" label="我喜欢的" iconColor={C.heart} active={innerRoute === 'PlaylistDetail' && innerP?.localId === 'loves'} onPress={() => railNav('PlaylistDetail', { title: '我喜欢的', localId: 'loves' })} />
          <NavItem icon="history" label="最近播放" active={innerRoute === 'PlaylistDetail' && innerP?.title === '播放历史'} onPress={() => railNav('PlaylistDetail', { title: '播放历史', history: true })} />
          <NavItem icon="queue" label="我的音乐" active={innerRoute === 'MyLibrary'} onPress={() => railNav('MyLibrary')} />
          <Group label="曲库" />
          <NavItem icon="library" label="媒体库" active={innerRoute === 'MediaLibs' || innerRoute === 'ProviderBrowse' || innerRoute === 'CloudLibrary' || innerRoute === 'PublicLibrary' || innerRoute === 'LocalLibBrowse' || innerRoute === 'ServerLocalLib'} onPress={() => railNav('MediaLibs')} />

        </ScrollView>
      </View>

      {/* ===== 内容区(lx84:嵌套栈——内页只在此切换,侧栏恒固定) ===== */}
      <View style={st.body}>
      {/* #topbar: 面包屑(内页才显返回) + 全局搜索 + 设置齿轮 + 账号头像 —— 对齐 Web header#topbar(无时钟/主题切换/语音钮) */}
      <View style={st.hdTop}>
        {showBack ? (
          <HDTouch style={st.topIconBtn} focusStyle={st.topIconFocus} hoverBg={false} onPress={() => hdInnerPop()}>
            <Icon name="back" size={18} color={C.text2} />
          </HDTouch>
        ) : null}
        <Text style={[st.topTitle, showBack && { marginLeft: 10 }]} numberOfLines={1}>{topTitle}</Text>
        <View style={{ flex: 1 }} />
        <HDTouch style={st.hdSearch} focusStyle={st.searchFocus} focusBg={C.hover} hoverBg={false} onPress={() => { setTab(2); hdInnerPop(); }}>
          <Icon name="search" size={16} color={C.text3} />
          <Text style={{ color: C.text3, fontSize: 13.5, marginLeft: 8, flex: 1 }}>搜索歌曲、歌手、专辑</Text>
          {IS_WEB ? <Text style={{ color: C.text3, fontSize: 10, borderWidth: 1, borderColor: C.border, borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2 }}>⌘K</Text> : null}
        </HDTouch>
        <HDTouch style={st.topIconBtn} focusStyle={st.topIconFocus} hoverBg={false} title={s.light ? '切换深色主题' : '切换浅色主题'}
          onPress={() => { settings.set('light', !s.light); if (IS_WEB) hdWebReload(); else hdRestart(playing); }}>
          <Icon name={s.light ? 'moon' : 'sun'} size={18} color={C.text2} />
        </HDTouch>
        <HDTouch style={st.topIconBtn} focusStyle={st.topIconFocus} hoverBg={false} onPress={() => railNav('Settings')}>
          <Icon name="settings" size={18} color={C.text2} />
        </HDTouch>
        <HDTouch style={st.topAccount} focusStyle={st.topAccountFocus} hoverBg={false} onPress={() => railNav('Account')}>
          <Text style={{ color: C.onBrand, fontWeight: '800', fontSize: 13 }}>M</Text>
        </HDTouch>
      </View>
        <NavigationIndependentTree>
        <NavigationContainer ref={hdInnerRef} theme={hdInnerTheme} onStateChange={() => { try { const r = hdInnerRef.getCurrentRoute() as unknown as { name?: string; params?: object } | undefined; setInnerRoute(r?.name || 'Tabs'); setInnerP((r?.params as Record<string, unknown>) || null); } catch { /* ignore */ } }}>
          {/* 坞108:TV 转场必须直切;坞57:fade 有变亮中间态 */}
          {/* [KAI 20261001] freezeOnBlur 关闭——冻结快照层事件死点:匿名态媒体库可见但点击无反应无焦点(老板 12:50 报障,浏览器实证:登录态同环境正常/匿名态 Pressable 零响应);冻结屏量级有限性能可接受 */}
          <InnerStack.Navigator screenOptions={{ headerShown: false, animation: 'none', contentStyle: { backgroundColor: C.bg }, freezeOnBlur: false }}>
            {/* [KAI 20261001] Tabs children 稳定化:原内联箭头函数每次 HDMain 重淄换身份，
            与屏无关的重渲(风暴期 281 次/3s)全部级联进 Tabs 屏;useCallback 只随 tab 变 */}
            <InnerStack.Screen name="Tabs">{tabsChildren}</InnerStack.Screen>
            <InnerStack.Screen name="Player" component={HDPlayerSafe} />
            <InnerStack.Screen name="Queue" component={HDQueueScreen} />
            <InnerStack.Screen name="Route" component={RoutePage} options={{ presentation: 'transparentModal' }} />
            <InnerStack.Screen name="Comments" component={HDCommentsScreen} />
            <InnerStack.Screen name="PlaylistDetail" component={HDPlaylistDetailScreen} />
            <InnerStack.Screen name="Search" component={withPhoneScale(SearchScreen)} />
            <InnerStack.Screen name="PlayerSettings" component={withPhoneScale(PlayerSettingsScreen)} />
            <InnerStack.Screen name="ImportPlaylist" component={ImportPlaylistScreen} />
            {/* v3.20:web 全宽 HD 版 Fx(注释放 Navigator 内会炸——lx168 红线,注释放表达式内) */}
            <InnerStack.Screen name="Fx" component={IS_WEB ? HDFxScreen : withPhoneScale(FxScreen)} />
            {/* [D1 WP2] HD 侧授权页——FeatureSheet 升级 CTA 落点(注释独占一行:行尾注释留空格=JSX 字符串子节点,navigator 拒收) */}
            <InnerStack.Screen name="License" component={withPhoneScale(LicenseScreen)} />
            <InnerStack.Screen name="MediaLibs" component={HDLibrary} />
            {/* [KAI 20261008] 云曲库注册补齐(lx168 红线:注释放 Navigator 内会炸,同独占一行才安全) */}
            <InnerStack.Screen name="CloudLibrary" component={withPhoneScale(CloudLibraryScreen)} />
            {/* [产品包HD 批3] 我的音乐=设计稿 mymusic 布局(HDMy),手机版 MyLibraryScreen 退役于 HD 形态 */}
            <InnerStack.Screen name="MyLibrary" component={HDMy} />
            <InnerStack.Screen name="MyLibAlbum" component={withPhoneScale(MyLibAlbumRoute)} />
            <InnerStack.Screen name="MyLibArtist" component={withPhoneScale(MyLibArtistRoute)} />
            {/* ④公共曲库三路由(浏览+专辑/歌手详情;phone 桥接缩放同 MyLibrary 族) */}
            <InnerStack.Screen name="PublicLibrary" component={withPhoneScale(PublicLibraryScreen)} />
            <InnerStack.Screen name="ServerLocalLib" component={withPhoneScale(ServerLocalLibraryScreen)} />
            <InnerStack.Screen name="PublicLibAlbum" component={withPhoneScale(PublicLibAlbumRoute)} />
            {/* [老板 1011 13:01 破案] HD 壳独立导航器缺全墙注册=查看全部静默死根因(注释独占一行——行内注释会变 navigator 子节点炸,lx168 红线) */}
            <InnerStack.Screen name="PublicLibWall" component={withPhoneScale(PublicLibWallRoute)} />
            <InnerStack.Screen name="PublicLibArtist" component={withPhoneScale(PublicLibArtistRoute)} />
            <InnerStack.Screen name="ArtistFavs" component={withPhoneScale(ArtistFavScreen)} />
            <InnerStack.Screen name="AlbumFavs" component={withPhoneScale(AlbumFavScreen)} />
            <InnerStack.Screen name="ArtistDetail" component={HDArtistDetailScreen} />
            <InnerStack.Screen name="AlbumDetail" component={HDAlbumDetailScreen} />
            <InnerStack.Screen name="ProviderEdit" component={withPhoneScale(ProviderEditScreen)} />
            <InnerStack.Screen name="ProviderBrowse" component={withPhoneScale(ProviderBrowseRoute)} />
            <InnerStack.Screen name="ProviderDetail" component={withPhoneScale(ProviderDetailScreen)} />
            <InnerStack.Screen name="Downloads" component={HDDownloadsScreen} />
            <InnerStack.Screen name="BoardsSquare" component={HDBoards} />
            <InnerStack.Screen name="Discover" component={HDDiscover} />
            <InnerStack.Screen name="DeviceMusic" component={HDDeviceMusicScreen} />
            <InnerStack.Screen name="Sources" component={SourcesScreen} />
            <InnerStack.Screen name="Account" component={withPhoneScale(AccountScreen)} />
            {/* v1.2.5 桌面:设置族内页化(老板:设置也作为内页加载,左边导航固定);TV 不注册,仍走根栈全屏 */}
            {IS_WEB ? (
              <>
                <InnerStack.Screen name="Settings" component={HDSettingsScreen} />
                <InnerStack.Screen name="BasicSettings" component={withPhoneScale(BasicSettingsScreen)} />
                <InnerStack.Screen name="Theme" component={withPhoneScale(ThemeScreen)} />
                <InnerStack.Screen name="About" component={withPhoneScale(AboutScreen)} />
                <InnerStack.Screen name="Manual" component={withPhoneScale(ManualScreen)} />
                <InnerStack.Screen name="DeployGuide" component={withPhoneScale(DeployGuideScreen)} />
                <InnerStack.Screen name="Faq" component={withPhoneScale(FaqScreen)} />
                <InnerStack.Screen name="Changelog" component={withPhoneScale(ChangelogScreen)} />
                <InnerStack.Screen name="BackupSettings" component={withPhoneScale(BackupSettingsScreen)} />
                <InnerStack.Screen name="DownloadsSettings" component={withPhoneScale(DownloadsSettingsScreen)} />
              </>
            ) : null}
            <InnerStack.Screen name="AuthLogin" component={HDAuthLoginScreen} />
            <InnerStack.Screen name="AuthSignup" component={withPhoneScale(AuthSignupScreen)} />
          </InnerStack.Navigator>
        </NavigationContainer>

        </NavigationIndependentTree>
      </View>
      </View>
      {/* [产品包HD 批3] 全宽播放条(设计 #hdPlaybar 横贯屏宽)——从 body 提出,流内贴底 */}
      {innerRoute !== 'Player' ? (
        <View style={{ zIndex: 30, paddingBottom: IS_CAR_DEVICE ? botLift : 0 }} collapsable={false}>
          <HDPlayBar onCollect={setPbCollect} />
        </View>
      ) : null}
      {pbCollect ? <View style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, zIndex: 999 }}><HDCollect song={pbCollect} onClose={() => setPbCollect(null)} /></View> : null}
    </View>
  );
}

// 内容区首屏:四 tab 层叠(保状态) + 底部播放条
// lx91:懒挂载——首访才渲染(冷启动只挂 Home,不再四 tab 同时开火 8+ 网络请求);访问后保持存活
function TabsHost({ tab, setTab }: { tab: number; setTab: (i: number) => void }) {
  const [visited, setVisited] = useState<number[]>([0]);
  useEffect(() => { setVisited(v => (v.includes(tab) ? v : [...v, tab])); }, [tab]);
  return (
    <View style={{ flex: 1 }}>
      <View style={st.tabStack} collapsable={false}>
        <View style={[st.tabHost, tab !== 0 && st.tabOff]}>{visited.includes(0) ? <HDHome onGotoSearch={() => setTab(2)} /> : null}</View>
        <View style={[st.tabHost, tab !== 1 && st.tabOff]}>{visited.includes(1) ? <HDPodcast /> : null}</View>
        <View style={[st.tabHost, tab !== 2 && st.tabOff]}>{visited.includes(2) ? <HDSearch /> : null}</View>
        <View style={[st.tabHost, tab !== 3 && st.tabOff]}>{visited.includes(3) ? <HDBoards /> : null}</View>
      </View>
    </View>
  );
}

function Group({ label, top = 4 }: { label: string; top?: number }) {
  return <Text style={[st.group, { marginTop: top + 1 }, IS_WEB && { paddingHorizontal: 18 }]}>{label}</Text>;
}

function NavItem({ icon, label, active, first, child, iconColor, onPress }: { icon: string; label: string; active?: boolean; first?: boolean; child?: boolean; iconColor?: string; onPress: () => void }) {
  return (
    <HDTouch style={[st.navItem, child && st.navItemChild, active && st.navItemOn]} focusStyle={st.navFocus} hoverBg={IS_WEB && !active ? C.hover : false} hasTVPreferredFocus={first}
      onPress={onPress}>
      <Icon name={icon as never} size={16} color={iconColor || C.text} />
      <Text style={[st.navLabel, active && { fontWeight: '700', color: C.text }]} numberOfLines={1}>{label}</Text>
    </HDTouch>
  );
}

// 桌面式播放条:左(封面+曲目+收藏) 中(控件+进度) 右(队列/音效/详情)——投屏入口已删(老板 09-14)
function HDPlayBar({ onCollect }: { onCollect?: (s: import('../services/server').SongItem) => void }) {
  const { current, playing, toggle, skipNext, skipPrev, queue, shuffle, repeat, setShuffle, cycleRepeat, seekTo } = usePlayer();
  const { position, duration } = usePlayerProgress(); // [1011 15:16] 进度独立订阅
  const { faved } = useFav(current); // lx103:收藏态展示(操作走选歌单面板)
  const pct = duration > 0 ? Math.min(1, position / duration) : 0;
  // R6 根治:HDPlayBar 底部条是全 app 第 4 处独立 seek 实现(R3 自加坐标层三病:左边距恒0/宽度量错元素/直写 audio 绕过通道)
  // → 统一 useSeekBar hook(pageX+实时 rect+seekTo 通道),全 app seek 只此一处实现
  const pbSeek = useSeekBar((pct) => { if (duration > 0) seekTo(pct * duration); });
  // v3.32(老板:web 下载缺选项):web 形态弹二选一(缓存到服务器/下载到本地);原生不变
  const dlCurrent = () => {
    if (!current) return;
    if (isWebServerMode()) { hdActions.menu('下载当前曲目', webDownloadActionItems([current])); return; }
    enqueueDownload([current]);
    toast('已加入下载队列');
  };

  return (
    <View style={st.playbar} {...(IS_WEB ? ({ dataSet: { nmPlaybar: '1' } } as never) : {})} /* dataSet RNW 运行时支持,RN 类型未收录 */>
      {/* 左 */}
      <View style={st.pbLeft}>
        <HDTouch style={st.pbCoverTouch} focusStyle={{ borderWidth: 2, borderColor: C.brand, borderRadius: 9 }} hoverBg={IS_WEB ? C.hover : false} onPress={() => hdNav()?.navigate('Player')}>
          {current?.img
            ? <Image source={{ uri: current.img }} style={st.pbArt} />
            : <View style={[st.pbArt, { backgroundColor: C.surface, alignItems: 'center', justifyContent: 'center' }]}><Icon name="music" size={14} color={C.text3} /></View>} {/* [审计 1010] ♪ 字形→真矢量 */}
        </HDTouch>
        <View style={{ minWidth: 0, flex: 1, gap: 1 }}>
          <Text style={st.pbTitle} numberOfLines={1}>{current?.name ?? '未在播放'}</Text>
          <Text style={st.pbSub} numberOfLines={1}>{current ? `${IS_CAR_DEVICE && duration > 0 ? `${fmtSec(duration)} · ` : ''}${current.singer}${current.albumName ? ` · ${current.albumName}` : ''}` : '从「探索」搜索或点击歌单开始'}</Text>
        </View>
        <HDTouch style={st.tool} focusStyle={st.toolFocus} hoverBg={IS_WEB ? C.hover : false} onPress={() => current && onCollect?.(current)}>
          <Icon name="heart" size={18} color={faved ? C.heart : C.text2} />
        </HDTouch>
      </View>

      {/* 中:控件 + 进度(两行同宽对齐——v1.1.6 修错位) */}
      <View style={st.pbCenter}>
        <View style={st.pbCtrls}>
          <HDTouch style={st.tool} focusStyle={st.toolFocus} hoverBg={IS_WEB ? C.hover : false} onPress={() => setShuffle(!shuffle)}>
            <Icon name="shuffle" size={13} active={shuffle} color={shuffle ? C.brand : C.text2} />
          </HDTouch>
          <HDTouch style={st.tool} focusStyle={st.toolFocus} hoverBg={IS_WEB ? C.hover : false} onPress={skipPrev}>
            <Icon name="previous" size={15} color={C.text} />
          </HDTouch>
          <HDTouch style={st.playBtn} focusStyle={st.playBtnFocus} glow={SH.brand} onPress={toggle}
            onLayout={e => { const h = (e.nativeEvent as unknown as { target: number }).target; if (h && h !== pbBridgeHandle) { pbBridgeHandle = h; pbBridgeSubs.forEach(f => f()); } }}>
            <Icon name={playing ? 'pause' : 'play'} size={15} color={C.onBrand} />
          </HDTouch>
          <HDTouch style={st.tool} focusStyle={st.toolFocus} hoverBg={IS_WEB ? C.hover : false} onPress={skipNext}>
            <Icon name="next" size={15} color={C.text} />
          </HDTouch>
          <HDTouch style={st.tool} focusStyle={st.toolFocus} hoverBg={IS_WEB ? C.hover : false} onPress={cycleRepeat}>
            <Icon name="repeat" size={13} active={repeat !== 'off'} color={repeat !== 'off' ? C.brand : C.text2} />
            {repeat === 'one' ? <Text style={st.toolRepOne}>1</Text> : null}
          </HDTouch>
        </View>
        {/* [设计令 1105] 车机 playerbar 隐藏进度行——时间码并入歌名副行,进度操作进全屏播放页 */}
        {!IS_CAR_DEVICE ? (
        <View style={st.pbProgRow}>
          <Text style={st.pbTime}>{fmtSec(position)}</Text>
          <View
            style={st.pbTrack}
            {...pbSeek.handlers}
          >
            <View style={{ flex: pct, backgroundColor: C.brand, borderRadius: 2 }} />
            <View style={{ flex: 1 - pct, backgroundColor: C.track, borderRadius: 2 }} />
          </View>
          <Text style={st.pbTime}>{fmtSec(duration)}</Text>
        </View>
        ) : null}
      </View>

      {/* 右:队列 · 下载 · 评论 · 全屏(对齐 Web #hd-bar-tools;收藏心形在左栏,音效进播放页/设置) */}
      <View style={st.pbRight}>
        <HDTouch style={st.tool} focusStyle={st.toolFocus} hoverBg={IS_WEB ? C.hover : false} onPress={() => hdNav()?.navigate('Queue')}>
          <Icon name="queue" size={14} color={C.text2} />
          {queue.length ? <View style={st.badge}><Text style={st.badgeText}>{queue.length > 99 ? '99' : queue.length}</Text></View> : null}
        </HDTouch>
        <HDTouch style={st.tool} focusStyle={st.toolFocus} hoverBg={IS_WEB ? C.hover : false} onPress={dlCurrent} title="下载">
          <Icon name="download" size={14} color={C.text2} />
        </HDTouch>
        <HDTouch style={st.tool} focusStyle={st.toolFocus} hoverBg={IS_WEB ? C.hover : false} onPress={() => hdNav()?.navigate('Comments')}>
          <Icon name="comments" size={14} color={C.text2} />
        </HDTouch>
        <HDTouch style={st.tool} focusStyle={st.toolFocus} hoverBg={IS_WEB ? C.hover : false} onPress={() => hdNav()?.navigate('Player')}>
          <Icon name="fullscreen" size={14} color={C.text} />
        </HDTouch>
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  navItemChild: { paddingLeft: 34 }, // [库族重设计v1 PartA] 子行统一缩进(与第三方现行 34 一致,不发明新值)
  screen: { flex: 1, flexDirection: 'column' as const, backgroundColor: C.bg }, // [产品包HD 批3] 纵向:上层行(侧栏+内容)+全宽播放条(设计 #app flex-col + #hdPlaybar 拉通)
  sidebarWrap: { width: H.sidebar, backgroundColor: '#161616', borderRightWidth: StyleSheet.hairlineWidth, borderRightColor: C.border }, // [1129] 对齐 Web --nav-surface #161616(去 glass 75% 透明)
  // v1.1.9 web:侧栏常驻最顶层(内页卡片 marginLeft 让位,zIndex 保证转场时侧栏不被卡片盖住)
  sidebarWrapWeb: { position: 'relative', zIndex: 50, width: 238, backgroundColor: C.bg, borderRightWidth: StyleSheet.hairlineWidth, borderRightColor: C.border }, // [产品包HD] #hdSidebar 238
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingTop: 2, paddingBottom: 4 },
  logoMark: { width: 34, height: 36 },
  logoText: { color: C.onBrand, fontSize: 13, fontWeight: '800' },
  brandName: { color: C.text, fontSize: 15, fontWeight: '800' },
  // v1.2.5 桌面品牌行(老板:brand 在导航占太高)——win/linux 顶入 36px 轨道,mac 在轨道下方紧凑行;
  // 自带底色:负 margin 顶出 Main 卡的区域透出的是 body 底色,浅色主题下会拼出深条
  brandRowRail: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 36, marginTop: -36, marginHorizontal: 8, paddingHorizontal: 10, marginBottom: 2, backgroundColor: C.bg },
  brandRowMac: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 40, marginHorizontal: 8, paddingHorizontal: 10, backgroundColor: C.bg },
  logoMarkRail: { width: 16, height: 17.5 }, // 槽位=nav icon 16px,文字起点与导航严格对齐(老板:logo 后没对齐)
  logoMarkMac: { width: 18, height: 19.75 }, // mac 轨道区稍大,仍对齐 nav 槽
  brandNameWeb: { color: C.text, fontSize: 13.5, fontWeight: '800', letterSpacing: 0.2 },
  group: { fontSize: 11, color: C.text3, paddingHorizontal: 14, paddingTop: 2, paddingBottom: 1, letterSpacing: 1, fontWeight: '600' }, // Web product-nav-group:11px/.07em/text3;TV 540dp 高收上距保 8 项首屏全显
  navItem: { flexDirection: 'row', alignItems: 'center', gap: 10, marginHorizontal: 12, marginVertical: 1, paddingHorizontal: 12, height: 38, borderRadius: 10 }, // Web .tab min-height44px×0.75≈33dp;行高压到 38,行间 1dp 分隔避免边界粘连误触
  navItemOn: { backgroundColor: C.brandDim },
  navFocus: { borderWidth: 2, borderColor: C.brand, borderRadius: 9 },
  navLabel: { color: C.text, fontSize: H.font.md, fontWeight: '500', flex: 1 }, // [老板 1011 15:35 浅色] text2→text:浅色下侧栏标签太浅;层级靠字重500/700+brandDim底
  body: { flex: 1 },
  hdTop: { height: 64, flexDirection: 'row' as const, alignItems: 'center' as const, paddingHorizontal: 24, backgroundColor: C.bg, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: C.border }, // Web --header 74 CSS×0.75≈56,留余量 64
  topIconBtn: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginLeft: 10 }, // Web .topbar-icon 44
  topTitle: { color: C.text, fontSize: 17, fontWeight: '700' },
  topAccount: { width: 38, height: 38, borderRadius: 19, backgroundColor: C.brand, alignItems: 'center', justifyContent: 'center', marginLeft: 10 }, // Web .topbar-account 圆钮
  topIconFocus: { borderWidth: 2, borderColor: C.brand, borderRadius: 12 },
  topAccountFocus: { borderWidth: 2, borderColor: '#ffffff', borderRadius: 19 },
  searchFocus: { borderWidth: 2, borderColor: C.brand, borderRadius: 10 },
  hdSearch: { flexDirection: 'row' as const, alignItems: 'center' as const, width: 420, height: 44, borderRadius: 10, backgroundColor: C.surface2, paddingHorizontal: 14 }, // [产品包HD] global-search 420x44
  tabStack: { flex: 1 },
  tabHost: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  tabOff: { display: 'none' as const, elevation: 0 },
  // 播放条(批3:设计 #hdPlaybar——实底非磨砂/100h@web/三段 grid 1fr 1.3fr 1fr → RN flex 比例)
  playbar: {
    height: IS_WEB ? 100 : H.playbar, flexDirection: 'row', alignItems: 'center', paddingHorizontal: IS_WEB ? 24 : 18, gap: IS_WEB ? 24 : 18,
    backgroundColor: C.surface, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: C.border,
  },
  pbLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1, minWidth: 0 },
  // 中列:控件行与进度行同容器同宽对齐(v1.1.6 修错位——原 alignSelf:stretch+maxWidth 导致两行错切)
  pbCenter: { flex: 1, alignItems: 'center', gap: 4 },
  pbCtrls: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  pbProgRow: { flexDirection: 'row', alignItems: 'center', gap: 7, width: '100%', maxWidth: 460, justifyContent: 'center' },
  pbCoverTouch: { borderRadius: 9 },
  pbArt: { width: 40, height: 40, borderRadius: 9 },
  pbTitle: { color: C.text, fontSize: H.font.md, fontWeight: '600' },
  pbSub: { color: C.text2, fontSize: H.font.sm },
  tool: { width: 26, height: 26, borderRadius: 7, alignItems: 'center', justifyContent: 'center' },
  toolFocus: { borderWidth: 2, borderColor: C.brand, borderRadius: 7 },
  toolRepOne: { position: 'absolute', right: -1, top: -1, color: C.brand, fontSize: 8, fontWeight: '800' },
  playBtn: { width: 32, height: 32, borderRadius: 16, backgroundColor: C.brand, alignItems: 'center', justifyContent: 'center' },
  playBtnFocus: { borderWidth: 2, borderColor: '#FFFFFF', borderRadius: 16 },
  pbTime: { color: C.text2, fontSize: 8, fontVariant: ['tabular-nums'], minWidth: 26 }, // [老板 1011 15:35 浅色] text3→text2
  pbTrack: { flex: 1, height: 3, borderRadius: 2, flexDirection: 'row' },
  pbRight: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  badge: { position: 'absolute', right: -3, bottom: -3, minWidth: 12, height: 12, borderRadius: 6, backgroundColor: C.brand, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 2 },
  badgeText: { color: C.onBrand, fontSize: 7, fontWeight: '700' },
});
