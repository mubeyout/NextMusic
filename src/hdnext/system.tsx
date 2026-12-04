import React, { useEffect, useRef, useState } from 'react';
import { Image, Platform, Text, TextInput, View } from './rn';
import SafX from 'react-native-saf-x';
import { Icon } from '../theme/Icon';
import { useApp, resolveAvatar } from '../state/AppState';
import { api, resolveAdminUrl } from '../services/server';
import { settings, useSettings, QUALITY_LABEL, type AppSettings, type Quality } from '../services/settings';
import { addSourceByUrl, addSourceFromFile, loadSources, removeSource, sourceHealthCheck, toggleSource, type CustomSource } from '../services/customSource';
import { activeCount, clearFails, downloadFails, downloads, fmtBytes, isWebServerMode, retryFails, subscribeDownloads, webDownloadLocal, webDownloadToServer } from '../services/downloads';
import { library } from '../state/library';
import { readKeys, writeKeys } from '../state/favorites';
import { refetchAndBump } from '../services/sync';
import { lxapi } from '../services/lxapi';
import type { SongItem } from '../services/server';
import { usePlayer } from '../state/PlayerProvider';
import { license, useLicense, getInstallId } from '../services/license';
import { subscribeFx, fxSnapshot, setEQ, resetEQ, applyFxPreset, FX_FREQ_LABELS, FX_DEFAULT_PRESETS, applySoundMode, currentSoundMode, SOUND_MODES, setReverb, setReverbGain, setFxPitch, resetFxPitch, setPanner, setViper, FX_REVERB_OPTIONS, AUTOEQ_MODELS, setFxEnabled, saveNewPreset } from '../services/soundfx';
import { BUY_LINKS } from '../services/benefits';
import { dlna, googleCast, airplay } from '../services/audioroute';

type CastKind = 'dlna' | 'cast' | 'airplay';
const CAST_KIND_LABEL: Record<CastKind, string> = { dlna: 'DLNA', cast: 'Chromecast', airplay: 'AirPlay' };
function castApiOf(kind: CastKind) { return kind === 'dlna' ? dlna : kind === 'cast' ? googleCast : airplay; }
import { useNM2Form, useNM2Nav } from './router';
import { Button, Empty, Field, Grid, Page, PageHead, Pills, Press, Section, SettingRow, SongList, Toggle, GREEN, nm, sourceShort, useAsync } from './ui';

// 对齐基线 productAccent：Next 绿 / 晴空蓝 / 暮山紫 / 暖橙 / 蔷薇粉
const ACCENTS: { key: string; label: string; hex: string }[] = [
  { key: 'green', label: 'Next 绿', hex: '#1ED760' },
  { key: 'blue', label: '晴空蓝', hex: '#38BDF8' },
  { key: 'purple', label: '暮山紫', hex: '#A78BFA' },
  { key: 'orange', label: '暖橙', hex: '#FB923C' },
  { key: 'pink', label: '蔷薇粉', hex: '#F472B6' },
];
const accentOf = (hex: string) => ACCENTS.find(a => a.hex.toLowerCase() === (hex || '').toLowerCase())?.key || 'green';


export function SettingsScreen() {
  const nav = useNM2Nav(); const app = useApp(); const s = useSettings(); const form = useNM2Form();
  const [adminBusy, setAdminBusy] = useState(false);
  const openAdmin = async () => {
    if (!app.base) { nav.notify('请先连接一个 NextMusic 服务器'); return; }
    setAdminBusy(true);
    try { const url = await resolveAdminUrl(app.base); nav.go('admin', { url }); }
    catch { nav.notify('后台地址打开失败'); } finally { setAdminBusy(false); }
  };
  // 1203 对齐 Docker Web 设置页:无页内标题、无分组,3 列紧凑卡(377×110),图标块 40
  const items: [string, string, string, string][] = [
    ['server', 'server', '服务器与账号', app.token ? `${app.username || '已登录'} · 已连接` : '账号与同步'],
    ['sources', 'music', '音源管理', '服务器与本地音源'],
    ['library', 'library', '媒体库', '本机、云曲库和第三方'],
    ['appearance', 'sun', '外观', s.light ? '浅色 · Next Green' : s.pureBlack ? '纯黑 · Next Green' : '深色 · Next Green'],
    ['allsettings', 'sliders', '全部设置', '逐项调整偏好与播放行为'],
    ['fx', 'wave', '均衡器与音效', SOUND_MODES.find(m => m.id === currentSoundMode())?.name || '原声'],
    ['downloads', 'download', '下载与缓存', '缓存位置、下载任务、云曲库'],
    ['about', 'info', '关于 NextMusic', '版本、帮助与更新'],
    ['admin', 'shield', '后台管理', '音源、用户、曲库管理面板'],
    ['license', 'heart', '会员中心', '档位、捆绑、权益与套餐对比'],
    // [1204 车机] 车机形态专属：安全区让位与参考线校准（真车顶栏/底 dock 常为悬浮窗，insets 读不到）
    ...(form === 'car' ? [['carsettings', 'devices', '车机安全区', '顶栏与底栏让位、参考线校准'] as [string, string, string, string]] : []),
  ];
  return <Page>
    <View dataSet={nm('settings-grid')}>{items.map(([to, icon, title, sub]) => <Press key={title} name="settings-card" onPress={() => to === 'admin' ? (adminBusy ? undefined : void openAdmin()) : nav.go(to)}>
      <View dataSet={nm('settings-icon')}><Icon name={icon as any} size={20} color="#b3b3b3" /></View>
      <View dataSet={nm('settings-copy')}><Text dataSet={nm('settings-title')} numberOfLines={1}>{title}</Text><Text dataSet={nm('settings-sub')} numberOfLines={1}>{sub}</Text></View>
    </Press>)}</View>
  </Page>;
}

export function AppearanceScreen() {
  const s = useSettings(); const nav = useNM2Nav(); const form = useNM2Form();
  const theme = s.light ? 'light' : s.pureBlack ? 'black' : 'dark';
  const accentKey = accentOf(s.accent);
  return <Page><PageHead title="外观与布局" sub="主题、字体大小、界面缩放与强调色" />
    <Section panel title="主题" note="主题与文字大小立即应用；界面缩放独立调整整个操作界面。"><Grid variant="three">{[
      { key: 'light', name: '浅色', sub: '白瓷卡片，清爽的阅读层次', bg: '#f6f7f9', fg: '#20242a' }, { key: 'dark', name: '深色', sub: '熟悉的黑灰，柔和的封面色', bg: '#121212', fg: '#fff' }, { key: 'black', name: '纯黑', sub: '纯黑画布，突出音乐与操作', bg: '#000', fg: '#fff' },
    ].map(t => <Press key={t.key} name="media-entry" active={theme === t.key} style={theme === t.key ? { borderColor: GREEN, borderWidth: 1 } : undefined} onPress={() => { settings.patch({ light: t.key === 'light', pureBlack: t.key === 'black' }); nav.notify(`已切换为${t.name}主题`); }}>
      <View style={{ height: 95, borderRadius: 12, backgroundColor: t.bg, padding: 15, borderWidth: 1, borderColor: '#ffffff18' }}><View style={{ width: 35, height: 6, borderRadius: 3, backgroundColor: GREEN }} /><View style={{ width: '72%', height: 9, borderRadius: 4, backgroundColor: t.fg, marginTop: 14, opacity: .9 }} /><View style={{ width: '48%', height: 7, borderRadius: 4, backgroundColor: t.fg, marginTop: 8, opacity: .35 }} /></View>
      <View><Text dataSet={nm('media-entry-title')}>{t.name}</Text><Text dataSet={nm('media-entry-sub')}>{t.sub}</Text></View>
    </Press>)}</Grid></Section>
    <Section panel title="字体大小" note="较大模式同时匹配文字行高、按钮与歌曲行。">
      <Pills items={[{ key: 'normal', label: '标准' }, { key: 'large', label: '较大' }]} value={s.textSize} onChange={v => settings.set('textSize', v as 'normal' | 'large')} />
    </Section>
    <Section panel title="强调色" note="用于主要操作、选中项和播放进度。">
      <View dataSet={nm('accents')} style={{ flexDirection: 'row', gap: 14, flexWrap: 'wrap' }}>
        {ACCENTS.map(a => <Press key={a.key} name="accent-choice" active={accentKey === a.key} onPress={() => settings.set('accent', a.hex)} label={a.label}>
          <View style={{ width: 30, height: 30, borderRadius: 50, backgroundColor: a.hex, alignItems: 'center', justifyContent: 'center', borderColor: accentKey === a.key ? GREEN : 'transparent', borderWidth: 2 }}>
            {accentKey === a.key ? <Icon name="check" size={15} color="#fff" /> : null}
          </View>
        </Press>)}
      </View>
    </Section>
    {form === 'car' ? null : <Section panel title="界面缩放" note="即时作用于桌面窗口"><Pills items={['90%', '100%', '110%', '125%', '150%']} value={s.uiScale} onChange={v => settings.set('uiScale', v)} /></Section>}
    {/* [1204 老板令] 形态切换只存在于 HD/车机形态；手机形态不提供此设置 */}
    <Section panel title="界面形态" note="默认按设备自动匹配；也可手动指定。手机竖版在电视与平板上不可用。">
      <Pills items={[{ key: 'auto', label: '自动' }, { key: 'hd', label: 'HD 横屏' }, { key: 'car', label: '车机' }, { key: 'phone', label: '手机竖版' }]} value={s.formForce || 'auto'} onChange={v => { settings.set('formForce', v as AppSettings['formForce']); nav.notify('界面形态已切换'); }} />
    </Section>
    {form === 'car' ? null : <Section panel title="界面选项"><SettingRow label="显示侧栏文字" help="窄屏时可收起文字，仅保留图标" toggle={s.showTabLabels} onToggle={v => settings.set('showTabLabels', v)} /></Section>}
  </Page>;
}

const PLAYBACK_BOOL: [keyof AppSettings, string, string][] = [
  ['restorePlayback', '恢复上次播放', '重新启动后保留队列与播放位置。'],
  ['enableAutoDegradeQuality', '失败后降低音质', '高音质不可用时尝试较低音质。'],
  ['enableAutoSwitchSource', '失败后切换音源', '当前歌曲无法解析时尝试其他可用音源。'],
  ['enableAutoSkipOnError', '失败后跳过歌曲', '当前歌曲仍无法播放时继续下一首。'],
  ['enablePreloader', '预读下一首', '提前准备下一首的播放地址。'],
];
const OPERATION_BOOL: [keyof AppSettings, string, string][] = [
  ['enableKeyboardShortcuts', '键盘快捷键', '空格播放/暂停，方向键调整焦点或当前滑杆。'],
  ['keepScreenAwake', '播放时保持屏幕常亮', '仅作用于当前设备。'],
  ['showLyricTranslation', '显示歌词翻译', '歌曲提供翻译时一同显示。'],
  ['showLyricRoma', '显示罗马音', '歌曲提供罗马音时一同显示。'],
];
const CACHE_BOOL: [keyof AppSettings, string, string][] = [
  ['enableLyricCache', '缓存歌词', '减少重复歌词请求'], ['enableSongUrlCache', '缓存播放地址', '加速再次播放'],
  ['enableServerCache', '缓存音乐到服务器', '登录服务器后生效。'],
];
export function PlaybackScreen() {
  const s = useSettings(); const nav = useNM2Nav(); const player = usePlayer();
  return <Page><PageHead title="播放与队列" sub="播放行为、队列与快捷操作" />
    <Section panel title="播放">
      <SettingRow label="在线播放音质" help="实际可用音质由歌曲与当前音源决定。" value={QUALITY_LABEL[s.playQuality]} />
      <View dataSet={nm('pills')}>{(['128k', '320k', 'flac'] as Quality[]).map(q => <Press key={q} name="pill" active={s.playQuality === q} onPress={() => settings.set('playQuality', q)}><Text dataSet={nm('pill-text')}>{QUALITY_LABEL[q]}</Text></Press>)}</View>
      {PLAYBACK_BOOL.map(([key, label, help]) => <SettingRow key={key} label={label} help={help} toggle={!!s[key]} onToggle={v => settings.set(key, v as never)} />)}
      <SettingRow label="播放设备" help="选择同一网络中的可用设备进行投播。" value={player.cast ? '正在投屏' : '本机播放'} onPress={() => nav.go('cast')} />
    </Section>
    <Section panel title="歌词与操作">{OPERATION_BOOL.map(([key, label, help]) => <SettingRow key={key} label={label} help={help} toggle={!!s[key]} onToggle={v => settings.set(key, v as never)} />)}</Section>
  </Page>;
}
export function AllSettingsScreen() { return <PlaybackScreen />; }

type EmbeddedBridge = {
  status: () => Promise<{ running: boolean; pid?: number | null; url: string; error?: string }>;
  start: () => Promise<{ running: boolean; error?: string }>;
  stop: () => Promise<void>;
  openAdmin: () => Promise<void>;
};

function LocalServerSection() {
  const nav = useNM2Nav(); const s = useSettings();
  const bridge = (globalThis as unknown as { nmDesktop?: { embedded?: EmbeddedBridge } }).nmDesktop?.embedded;
  const IS_DESKTOP = Platform.OS === 'web' && !!bridge;
  const [running, setRunning] = useState(false);
  const [busy, setBusy] = useState(false);

  const refresh = async () => {
    if (!bridge) return;
    try { const st = await bridge.status(); setRunning(!!st.running); } catch { /* 主进程不可用 */ }
  };

  useEffect(() => {
    if (!IS_DESKTOP) return;
    let dead = false;
    (async () => {
      await refresh();
      if (dead) return;
      if (s.enableLocalServer) { // 持久化开启 → 进入页面自动拉起
        setBusy(true);
        try { await bridge!.start(); } catch { /* 忽略,状态行如实反映 */ }
        setBusy(false);
        await refresh();
      }
    })();
    return () => { dead = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!IS_DESKTOP) return null;

  const onToggle = async (v: boolean) => {
    settings.set('enableLocalServer', v);
    if (!bridge) return;
    setBusy(true);
    try {
      if (v) { await bridge.start(); nav.notify('本地后台服务器已启动'); }
      else { await bridge.stop(); nav.notify('本地后台服务器已停止'); }
    } catch (e) { nav.notify((e as Error)?.message || '操作失败'); }
    finally { setBusy(false); await refresh(); }
  };

  return <Section panel title="本地后台服务器" note="桌面端独有：在本机内嵌完整后端，仅监听 127.0.0.1:9527，用户数据保存在本机应用目录。">
    <SettingRow label="启用本地后端" help="开启后在本机运行完整 NextMusic 服务" toggle={s.enableLocalServer} onToggle={onToggle} value={running ? '运行中 · 9527' : '未运行'} />
    <View dataSet={nm('detail-actions')}>
      <Button title="打开后台管理" disabled={!running || busy} onPress={() => nav.go('admin')} />
    </View>
  </Section>;
}

export function ServerScreen() {
  const app = useApp(); const nav = useNM2Nav();
  const [syncBusy, setSyncBusy] = useState(false);
  const [adminBusy, setAdminBusy] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const logoutTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const hostOf = (b: string | null) => (b || '').replace(/^https?:\/\//, '').split('/')[0] || '未连接';

  const refreshSync = async () => {
    setSyncBusy(true);
    try { await refetchAndBump(); nav.notify('歌单与收藏已刷新'); }
    catch (e) { nav.notify((e as Error)?.message || '同步刷新失败'); } finally { setSyncBusy(false); }
  };
  const logout = () => {
    if (!confirmLogout) {
      setConfirmLogout(true);
      nav.notify('退出当前账号？不会删除服务器上的歌单和音乐。');
      if (logoutTimer.current) clearTimeout(logoutTimer.current);
      logoutTimer.current = setTimeout(() => setConfirmLogout(false), 3000);
      return;
    }
    if (logoutTimer.current) clearTimeout(logoutTimer.current);
    setConfirmLogout(false);
    app.setAuth(null, null);
    nav.notify('已退出账号');
  };
  const openAdmin = async () => {
    if (!app.base) { nav.notify('请先连接一个 NextMusic 服务器'); return; }
    setAdminBusy(true);
    try { const url = await resolveAdminUrl(app.base); nav.go('admin', { url }); }
    catch { nav.notify('后台地址打开失败'); } finally { setAdminBusy(false); }
  };

  return <Page><PageHead title="服务器与账号" sub="登录、同步与服务器连接" />
    {app.token ? <>
      <View dataSet={nm('server-hero-card')}>
        <View dataSet={nm('server-hero-icon')}><Icon name="server" size={22} color="#b3b3b3" /></View>
        <View dataSet={nm('server-hero-body')}>
          <Text dataSet={nm('server-hero-name')}>{app.username || '已登录'}</Text>
          <Text dataSet={nm('server-hero-desc')}>已连接 {hostOf(app.base)} · 歌单、我喜欢的与媒体库配置多端实时同步。</Text>
        </View>
      </View>

      <View dataSet={nm('ux-group')}>
        <View dataSet={nm('set')}><Text dataSet={nm('k')}>当前账号</Text><Text dataSet={nm('v')}>{app.username || '已登录'}</Text></View>
        <View dataSet={nm('set')}><Text dataSet={nm('k')}>服务器地址</Text><Text dataSet={nm('v')}>{hostOf(app.base)}</Text></View>
        <View dataSet={nm('set')}><Text dataSet={nm('k')}>同步内容</Text><Text dataSet={nm('v')}>收藏 · 歌单 · 播放设置</Text></View>
        <View dataSet={nm('set')}><Text dataSet={nm('k')}>本机数据</Text><Text dataSet={nm('v')}>收藏 · 播放队列 · 外观设置保存在本机</Text></View>
      </View>

      <View dataSet={nm('settings-actions')}>
        <Button title={syncBusy ? '同步中…' : '刷新同步'} onPress={refreshSync} disabled={syncBusy} />
        <Button primary title="切换账号" onPress={() => app.setAuth(null, null)} />
        <Button danger title={confirmLogout ? '确认退出？' : '退出账号'} onPress={logout} />
        <Button title="打开后台管理" onPress={openAdmin} disabled={adminBusy} />
        <Button title="备份与迁移" onPress={() => nav.go('backup')} />
      </View>

      <LocalServerSection />
      {app.base ? <View dataSet={nm('detail-actions')} style={{ marginTop: 0 }}><Button danger title="移除服务器并清除同步数据" onPress={() => { app.disconnectServer(); nav.notify('已切换为本机模式'); }} /></View> : null}
    </> : (<>
      <View dataSet={nm('server-hero-card')}>
        <View dataSet={nm('server-hero-icon')}><Icon name="server" size={22} color="#b3b3b3" /></View>
        <View dataSet={nm('server-hero-body')}>
          <Text dataSet={nm('server-hero-name')}>未登录</Text>
          <Text dataSet={nm('server-hero-desc')}>登录服务器账号后，歌单、我喜欢的与媒体库配置多端实时同步。</Text>
        </View>
      </View>
      <View dataSet={nm('server-actions')}>
        <Button primary title="登录账号" onPress={() => nav.go('login')} />
        <Button title="注册账号" onPress={() => nav.go('signup')} />
        <Button title="打开后台管理" onPress={openAdmin} disabled={adminBusy} />
      </View>
    </>)}
  </Page>;
}

export function AuthScreen({ signup = false }: { signup?: boolean }) {
  const app = useApp(); const nav = useNM2Nav(); const [name, setName] = useState(''); const [pass, setPass] = useState(''); const [pass2, setPass2] = useState(''); const [auth, setAuth] = useState(''); const [base, setBase] = useState(app.base || ''); const [busy, setBusy] = useState(false);
  const submit = async () => {
    if (!name.trim() || !pass) return nav.notify('请填写账号和密码');
    if (signup && pass !== pass2) return nav.notify('两次输入的密码不一致');
    setBusy(true);
    try { if (base && base !== app.base) await app.connectServer(base); if (signup) await api.createUser(name.trim(), pass, auth); const r = await api.login(name.trim(), pass); app.setAuth(r.token, r.username || name.trim(), r.avatar || null); nav.notify(signup ? '账号创建并登录成功' : '登录成功'); nav.go('server'); }
    catch (e) { nav.notify((e as Error)?.message || (signup ? '创建账号失败' : '登录失败')); } finally { setBusy(false); }
  };
  return <Page><PageHead title={signup ? '创建账号' : '登录账号'} sub="同步收藏、歌单和个人云曲库" />
    <View dataSet={nm('form')}><Field label="服务器地址" value={base} onChangeText={setBase} placeholder="http://op.mubey.top:9527" /><Field label="账号" value={name} onChangeText={setName} placeholder="用户名" /><Field label="密码" value={pass} onChangeText={setPass} placeholder="密码" secure onSubmit={signup ? undefined : submit} />
      {signup
        ? <><Field label="确认密码" value={pass2} onChangeText={setPass2} placeholder="再次输入密码" secure onSubmit={submit} /><Field label="服务器授权码" value={auth} onChangeText={setAuth} placeholder="由服务器管理员提供" secure /></>
        : null}
      <Button primary title={busy ? '请稍候…' : signup ? '创建并登录' : '登录'} onPress={submit} disabled={busy} />
      <Button title={signup ? '已有账号，去登录' : '没有账号，创建账号'} onPress={() => nav.go(signup ? 'login' : 'signup')} />
    </View>
  </Page>;
}

interface ServerSource { id: string; name: string; version: string; enabled: boolean; channels: string[] }

function SourceRow(props: {
  name: string; version?: string; sub?: string; chips: string[];
  state: { label: string; cls: 'ok' | 'testing' | 'fail' };
  enabled: boolean; readOnly?: boolean;
  onToggle?: (v: boolean) => void; onCheck?: () => void; checking?: boolean; onDelete?: () => void; confirming?: boolean;
}) {
  const { name, version, sub, chips, state, enabled, readOnly, onToggle, onCheck, checking, onDelete, confirming } = props;
  return <View dataSet={nm('source-row')}>
    <View dataSet={nm('src-ic')}><Icon name="music" size={18} color="#b3b3b3" /></View>
    <View dataSet={nm('source-info')} style={{ flex: 1, minWidth: 0 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Text dataSet={nm('src-name')} numberOfLines={1}>{name}</Text>
        {version ? <Text dataSet={nm('src-ver')}>v{version.replace(/^v/i, '')}</Text> : null}
      </View>
      {sub ? <Text dataSet={nm('src-sub')} numberOfLines={1}>{sub}</Text> : null}
      {chips.length ? <View style={{ flexDirection: 'row', gap: 6, marginTop: 4, flexWrap: 'wrap' }}>{chips.map(c => <Text key={c} dataSet={nm('src-plat')}>{sourceShort(c) || c}</Text>)}</View> : null}
    </View>
    <View dataSet={nm('src-acts')} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <Text dataSet={{ ...nm('src-state'), ...(state.cls ? { variant: state.cls } : {}) }}>{state.label}</Text>
      {readOnly ? null : <>
        <Button title={checking ? '检测中…' : '检测'} onPress={onCheck} disabled={checking} />
        <Toggle value={enabled} onChange={onToggle || (() => {})} label={name} />
        {onDelete ? confirming ? <Button danger title="确认移除？" onPress={onDelete} /> : <Press name="src-op" onPress={onDelete} label="移除"><Icon name="trash" size={15} color="#ff6b75" /></Press> : null}
      </>}
    </View>
  </View>;
}

export function SourcesScreen() {
  const nav = useNM2Nav(); const app = useApp();
  const [serverList, setServerList] = useState<ServerSource[]>([]);
  const [list, setList] = useState<CustomSource[]>(loadSources());
  const [url, setUrl] = useState(''); const [busy, setBusy] = useState(false);
  const [health, setHealth] = useState<Record<string, { ok: boolean; detail: string }>>({});
  const [checkingId, setCheckingId] = useState<string | null>(null);
  const [confirmDel, setConfirmDel] = useState<string | null>(null);
  const [srcStatus, setSrcStatus] = useState('');
  const fileRef = useRef<HTMLInputElement | null>(null);

  const reloadLocal = () => setList(loadSources());
  const reloadServer = () => {
    if (!app.token) { setServerList([]); return; }
    api.csList().then(l => setServerList(l as ServerSource[]))
      .catch(e => nav.notify((e as Error)?.message || '服务器音源加载失败'));
  };

  useEffect(() => { reloadServer(); }, [app.token]); // eslint-disable-line react-hooks/exhaustive-deps

  const addByUrl = async () => {
    if (!url.trim()) return; setBusy(true); setSrcStatus('正在导入…');
    try { const s = await addSourceByUrl(url.trim()); reloadLocal(); setUrl(''); setSrcStatus(`音源已导入：${s.name}`); }
    catch (e) { setSrcStatus((e as Error)?.message || '音源添加失败'); } finally { setBusy(false); }
  };

  const importScriptText = async (script: string) => {
    setBusy(true); setSrcStatus('正在导入…');
    try { const s = await addSourceFromFile(script); reloadLocal(); setSrcStatus(`音源已导入：${s.name}`); }
    catch (err) { setSrcStatus((err as Error)?.message || '脚本导入失败'); } finally { setBusy(false); }
  };

  const onScriptFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]; e.target.value = '';
    if (!f) return;
    await importScriptText(await f.text());
  };

  // 车机/TV 原生端通过 SAF 选择 .js；访客无需登录即可导入并使用。
  const importNativeFile = async () => {
    if (busy) return;
    try {
      const docs = await SafX.openDocument({ multiple: false });
      if (!docs?.length) return;
      const text = await SafX.readFile(docs[0].uri);
      if (!text.trim()) { setSrcStatus('所选文件为空'); return; }
      await importScriptText(text);
    } catch (e) { setSrcStatus((e as Error)?.message || '文件导入失败'); }
  };

  const checkOne = async (s: CustomSource) => {
    setCheckingId(s.id); setBusy(true);
    setSrcStatus(`正在检测 ${s.name}…`);
    setHealth(prev => ({ ...prev, [s.id]: { ok: false, detail: '检测中…' } }));
    try {
      const r = await sourceHealthCheck(s.id);
      setHealth(prev => ({ ...prev, [s.id]: r }));
      setSrcStatus(r.detail || (r.ok ? '检测成功' : '当前不可用'));
    } catch (e) { setSrcStatus((e as Error)?.message || '检测失败'); } finally { setBusy(false); setCheckingId(null); }
  };

  const toggleLocal = async (s: CustomSource, v: boolean) => { await toggleSource(s.id, v); reloadLocal(); };
  const toggleServer = async (it: ServerSource, v: boolean) => {
    setServerList(prev => prev.map(x => x.id === it.id ? { ...x, enabled: v } : x));
    try { await api.csToggle(it.id, v); nav.notify(v ? `${it.name} 已启用` : `${it.name} 已停用`); }
    catch (e) { nav.notify((e as Error)?.message || '切换失败'); }
    reloadServer();
  };
  const askDel = (s: CustomSource) => {
    if (confirmDel !== s.id) { setConfirmDel(s.id); return; }
    setConfirmDel(null);
    removeSource(s.id).then(() => { reloadLocal(); nav.notify(`已移除 ${s.name}`); }).catch(e => nav.notify((e as Error)?.message || '移除失败'));
  };

  return <Page><PageHead title="音源管理" />
    <View dataSet={nm('source-panel')}>
      <View dataSet={nm('source-panel-head')}><Text dataSet={nm('source-panel-title')}>服务器音源</Text><Text dataSet={nm('source-panel-hint')}>{app.token ? '由后台维护' : '登录后可见'}</Text></View>
      {!app.token
        ? <View dataSet={nm('source-panel-body')}>
          <Text dataSet={nm('source-panel-desc')}>登录服务器账号后，这里会显示后台维护的音源。<Press name="inline-link" onPress={() => nav.go('login')} label="去登录"><Text dataSet={nm('inline-link-text')}> 去登录 ›</Text></Press></Text>
        </View>
        : <View dataSet={nm('source-panel-body')}>
          <Text dataSet={nm('source-panel-desc')}>每个音源可单独启停：关闭后不参与取链，配置保留。</Text>
          {serverList.length ? serverList.map(it => <SourceRow key={it.id}
            name={it.name} version={it.version} chips={it.channels || []}
            state={it.enabled ? { label: '已启用', cls: 'ok' } : { label: '已停用', cls: 'fail' }}
            enabled={it.enabled} onToggle={v => toggleServer(it, v)} />) : <Text dataSet={nm('source-panel-desc')}>暂无服务器音源，由服务器后台维护。</Text>}
        </View>}
    </View>

    <View dataSet={nm('source-panel')}>
      <View dataSet={nm('source-panel-head')}><Text dataSet={nm('source-panel-title')}>自定义音源</Text><Text dataSet={nm('source-panel-hint')}>本机添加 · 可上传与管理</Text></View>
      <View dataSet={nm('source-panel-body')}>
        {Platform.OS === 'web' ? <input ref={fileRef} type="file" accept=".js,text/javascript" style={{ display: 'none' }} onChange={onScriptFile} /> : null}
        {list.length ? list.map(s => {
          const h = health[s.id];
          const st = !h
            ? { label: s.enabled ? '已启用' : '已停用', cls: 'testing' as const }
            : h.ok ? { label: '正常', cls: 'ok' as const } : { label: '失效', cls: 'fail' as const };
          return <SourceRow key={s.id} name={s.name} version={s.version}
            sub={[s.url].filter(Boolean).join(' · ')} chips={Object.keys(s.sources || {})}
            state={st} enabled={s.enabled} checking={checkingId === s.id}
            onToggle={v => toggleLocal(s, v)} onCheck={() => checkOne(s)} confirming={confirmDel === s.id} onDelete={() => askDel(s)} />;
        }) : <Text dataSet={nm('source-panel-desc')}>暂无自定义音源，可从 URL 或 .js 文件导入。</Text>}
        <View dataSet={nm('source-url-row')}>
          <Text dataSet={nm('source-url-label')}>音源脚本 URL</Text>
          <TextInput dataSet={nm('field-input')} value={url} onChangeText={setUrl} placeholder="https://…/source.js"
            placeholderTextColor="#737373" autoCapitalize="none" autoCorrect={false} style={{ flex: 1, minWidth: 0 }} />
        </View>
        <View dataSet={nm('source-tools')}>
          <Button primary title={busy ? '导入中…' : '从 URL 添加'} onPress={addByUrl} disabled={busy} />
          <Button title="导入 .js 文件" onPress={Platform.OS === 'web' ? () => fileRef.current?.click() : importNativeFile} disabled={busy} />
          <Button title="检查状态" onPress={() => { reloadLocal(); reloadServer(); }} disabled={busy} />
        </View>
        {srcStatus ? <Text dataSet={nm('form-status')}>{srcStatus}</Text> : null}
        <Text dataSet={nm('source-foot')}>服务器音源由后台（admin）维护；自定义音源可在此上传、删除与排序。</Text>
        <Text dataSet={nm('source-foot')}>解析优先级：未登录用自定义音源直接解析直链；登录后优先服务器音源，失败自动回退自定义源。</Text>
      </View>
    </View>
  </Page>;

}

export function DownloadsScreen() {
  const nav = useNM2Nav(); const { playSong, current } = usePlayer(); const [tick, setTick] = useState(0); const s = useSettings();
  const { token } = useApp();
  const [tab, setTab] = useState<'done' | 'active' | 'failed'>('done');
  useEffect(() => subscribeDownloads(() => setTick(t => t + 1)), []);
  useEffect(() => { const pending = nav.route.params?.pending as SongItem[] | undefined; if (pending?.length) { const p = isWebServerMode() ? webDownloadToServer(pending) : webDownloadLocal(pending); p.then(r => nav.notify(`下载完成 ${r.ok} 首${r.fail ? `，失败 ${r.fail} 首` : ''}`)).catch(e => nav.notify((e as Error)?.message || '下载失败')); nav.go('downloads'); } }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const recs = downloads.all(); const fails = downloadFails(); const active = activeCount();
  const cache = useAsync(async () => (token ? api.cacheStats().catch(() => ({ totalSize: 0, fileCount: 0 })) : { totalSize: 0, fileCount: 0 }), [token, tick], { totalSize: 0, fileCount: 0 });
  return <Page><PageHead title="下载与缓存" />
    <Section panel title="服务器缓存" note={token ? '播放时自动缓存到服务器，减少重复取链与歌词请求。' : '登录服务器账号后，可设置播放自动缓存、优先命中缓存与歌词缓存。'}>
      {!token
        ? <View dataSet={nm('detail-actions')}><Press name="text-btn" onPress={() => nav.go('login')}><Text dataSet={nm('text-btn-text')}>去登录 ›</Text></Press></View>
        : CACHE_BOOL.map(([key, label, help]) => <SettingRow key={key} label={label} help={help} toggle={!!s[key]} onToggle={v => settings.set(key, v as never)} />)}
    </Section>

    <Section panel title="本机缓存">
      <SettingRow label="自动缓存方式" help={s.cacheMode === 'file' ? '歌曲文件：把完整音频缓存到本机，断网也能播放，占用磁盘空间。' : '歌曲链接：只缓存取链地址，不落音频文件，节省磁盘空间。'} />
      <View dataSet={nm('pills')}>
        <Press name="pill" active={s.cacheMode === 'file'} onPress={() => settings.set('cacheMode', 'file')}><Text dataSet={nm('pill-text')}>歌曲文件</Text></Press>
        <Press name="pill" active={s.cacheMode === 'link'} onPress={() => settings.set('cacheMode', 'link')}><Text dataSet={nm('pill-text')}>歌曲链接</Text></Press>
      </View>
      <SettingRow label="链接缓存" help="播放期间复用取链地址，切歌零等待；与上面的缓存方式相互独立。" toggle={s.enableSongUrlCache !== false} onToggle={v => settings.set('enableSongUrlCache', v)} />
    </Section>

    <Section panel title="云曲库缓存">
      <SettingRow label="已缓存" value={`${cache.data.fileCount} 首`} />
      <SettingRow label="占用空间" value={fmtBytes(cache.data.totalSize)} />
      <SettingRow label="管理" value={token ? '在云曲库中管理' : '登录后可用'} onPress={() => nav.go(token ? 'cloud' : 'login')} />
      <View dataSet={nm('detail-actions')}>
        <Button title="清理云曲库缓存" onPress={async () => { try { await api.cacheClear(); nav.notify('云曲库缓存已清理'); cache.reload?.(); } catch (e) { nav.notify((e as Error)?.message || '清理失败'); } }} />
      </View>
    </Section>

    <Section panel title="下载偏好">
      <SettingRow label="下载音质" help="单曲下载与批量离线使用的音质上限。" />
      <View dataSet={nm('pills')}>{(['128k', '320k', 'flac'] as Quality[]).map(q => <Press key={q} name="pill" active={s.downloadQuality === q} onPress={() => settings.set('downloadQuality', q)}><Text dataSet={nm('pill-text')}>{QUALITY_LABEL[q]}</Text></Press>)}</View>
      <SettingRow label="同时下载数" help="并行下载的任务数量（1–5 项）" />
      <View dataSet={nm('pills')}>{[1, 2, 3, 4, 5].map(n => <Press key={n} name="pill" active={s.maxConcurrent === n} onPress={() => settings.set('maxConcurrent', n)}><Text dataSet={nm('pill-text')}>{`${n} 项`}</Text></Press>)}</View>
      <SettingRow label="本机保存位置" help={s.downloadDir === 'custom' && s.downloadTreeUri ? `当前：${s.downloadTreeUri}` : '默认保存到系统音乐目录 ~/Music/NextMusic。'} value={s.downloadDir === 'custom' ? '自选目录' : '系统音乐目录'} />
      <View dataSet={nm('detail-actions')}>
        <Button title="更改保存位置" onPress={async () => {
          const pick = (globalThis as unknown as { nmDesktop?: { pickDir?: () => Promise<string | null> } }).nmDesktop?.pickDir;
          if (!pick) { nav.notify('当前平台请使用系统下载目录'); return; }
          const p = await pick();
          if (p) { settings.set('downloadTreeUri', p); settings.set('downloadDir', 'custom'); nav.notify('已切换保存位置'); }
        }} />
        {s.downloadDir === 'custom' ? <Button title="恢复默认位置" onPress={() => { settings.set('downloadDir', 'public'); nav.notify('已恢复默认位置'); }} /> : null}
      </View>
    </Section>

    <Section panel title="下载任务" actions={<Pills items={[{ key: 'done', label: '已完成' }, { key: 'active', label: '下载中' }, { key: 'failed', label: '失败记录' }]} value={tab} onChange={v => setTab(v as 'done' | 'active' | 'failed')} />}>
      {tab === 'done'
        ? (recs.length ? <SongList songs={recs.map(r => r.song)} current={current} onPlay={playSong} onMore={nav.songMenu} /> : <Empty title="暂无下载任务" sub="播放器中长按歌曲 → 加入下载" />)
        : tab === 'active'
          ? <Empty title={active ? `${active} 个任务正在下载` : '暂无下载任务'} sub={active ? '下载中的任务会在这里显示进度' : '播放器中长按歌曲 → 加入下载'} />
          : (fails.length
            ? <>{fails.map(f => <SettingRow key={f.key} label={f.name} help={f.err} value={new Date(f.at).toLocaleString()} />)}<View dataSet={nm('detail-actions')}><Button title="重试可恢复任务" onPress={() => { const r = retryFails(); nav.notify(`已重新加入 ${r.retried} 个任务`); }} /><Button danger title="清空失败记录" onPress={() => { clearFails(); setTick(t => t + 1); }} /></View></>
            : <Empty title="没有失败记录" sub="下载失败的任务会在这里列出" />)}
      {recs.length || fails.length ? <View dataSet={nm('detail-actions')}><Button danger title="清空全部下载记录" onPress={() => { downloads.clearAll(); setTick(t => t + 1); nav.notify('下载记录已清空'); }} /></View> : null}
    </Section>
  </Page>;
}

const BASS_MODES: { id: number; label: string }[] = [
  { id: 0, label: '关闭低音增强' }, { id: 1, label: '自然低音' }, { id: 2, label: '纯净低音' }, { id: 3, label: '清澈人声' },
];
const PITCH_STEPS = [0.8, 1.0, 1.2, 1.5];

const FX_BANDS = FX_FREQ_LABELS;

function NumStepper({ display, onMinus, onPlus }: { display: string; onMinus: () => void; onPlus: () => void }) {
  return <View dataSet={nm('num-stepper')}>
    <Press name="num-btn" onPress={onMinus}><Text dataSet={nm('num-btn-text')}>−</Text></Press>
    <Text dataSet={nm('num-value')}>{display}</Text>
    <Press name="num-btn" onPress={onPlus}><Text dataSet={nm('num-btn-text')}>+</Text></Press>
  </View>;
}

function NumRow({ label, help, display, onMinus, onPlus }: { label: string; help?: string; display: string; onMinus: () => void; onPlus: () => void }) {
  return <View dataSet={nm('setting-row')}>
    <View dataSet={nm('setting-copy')}>
      <Text dataSet={nm('setting-label')}>{label}</Text>
      {help ? <Text dataSet={nm('setting-help')}>{help}</Text> : null}
    </View>
    <NumStepper display={display} onMinus={onMinus} onPlus={onPlus} />
  </View>;
}

function FxBand({ index, value, onChange }: { index: number; value: number; onChange: (v: number) => void }) {
  const pct = (value + 12) / 24;
  const apply = (y: number) => { const v = Math.round((12 - (Math.max(0, Math.min(168, y)) / 168) * 24) * 10) / 10; onChange(Math.max(-12, Math.min(12, v))); };
  return <View dataSet={nm('fx-band')}>
    <Text dataSet={nm('fx-band-value')}>{value > 0 ? `+${value}` : value} dB</Text>
    <View dataSet={nm('fx-band-track')}
      onStartShouldSetResponder={() => true}
      onMoveShouldSetResponder={() => true}
      onResponderGrant={(e: any) => apply(e.nativeEvent.locationY)}
      onResponderMove={(e: any) => apply(e.nativeEvent.locationY)}>
      <View dataSet={nm('fx-band-fill')} style={{ height: `${Math.max(0, Math.min(100, pct * 100))}%` }} />
      <View dataSet={nm('fx-band-knob')} style={{ bottom: `${Math.max(0, Math.min(100, pct * 100))}%` }} />
    </View>
    <Text dataSet={nm('fx-band-freq')}>{FX_FREQ_LABELS[index]}</Text>
  </View>;
}

export function FxScreen() {
  const nav = useNM2Nav(); const [tick, setTick] = useState(0);
  const [openAdv, setOpenAdv] = useState(false);
  useEffect(() => subscribeFx(() => setTick(t => t + 1)), []);
  const fx = fxSnapshot();
  const { pitch, panner, reverb, viper } = fx.settings;
  const on = fx.enabled !== false;
  const step = (cur: number, stepAmt: number, min: number, max: number) => Math.max(min, Math.min(max, Math.round((cur + stepAmt) * 100) / 100));

  return <Page><PageHead title="均衡器与音效" sub="听感模式、均衡器与空间音效" />
    <View dataSet={nm('fx-master')}>
      <Text dataSet={nm('fx-master-text')}>音效参数保存在当前设备。</Text>
      <View dataSet={nm('fx-master-right')}>
        <Text dataSet={nm('fx-master-label')}>音效总开关</Text>
        <Toggle value={on} onChange={v => { setFxEnabled(v); nav.notify(v ? '音效已开启' : '音效已关闭'); }} />
      </View>
    </View>

    <Section panel title="听感模式">
      <Pills items={SOUND_MODES.map(m => ({ key: m.id, label: m.name }))} value={currentSoundMode()} onChange={v => applySoundMode(v as any)} />
    </Section>

    <View dataSet={nm('fx-adv')}>
      <Press name="fx-adv-head" onPress={() => setOpenAdv(o => !o)}>
        <View dataSet={nm('fx-adv-copy')}>
          <View dataSet={nm('fx-adv-titlerow')}>
            <Text dataSet={nm('fx-adv-title')}>高级调音</Text>
            <View dataSet={nm('pro-badge')}><Text dataSet={nm('pro-badge-text')}>Pro</Text></View>
          </View>
          <Text dataSet={nm('fx-adv-sub')}>均衡器、混响、环绕、VIPER 与耳机校正</Text>
        </View>
        <View dataSet={nm('fx-adv-chev')} style={{ transform: [{ rotate: openAdv ? '90deg' : '0deg' }] }}><Icon name="chevronright" size={16} color="#989898" /></View>
      </Press>
      {openAdv ? <View dataSet={nm('fx-adv-body')}>
        <View dataSet={nm('fx-sub')}>
          <Text dataSet={nm('fx-sub-title')}>空间与混响</Text>
          <Text dataSet={nm('fx-sub-note')}>选择环境后，再调整原声与混响比例。</Text>
          <Pills scroll items={FX_REVERB_OPTIONS.map(r => ({ key: r.id, label: r.name }))} value={reverb.id} onChange={v => setReverb(v)} />
          <NumRow label="原声增益" help="干声比例" display={`${reverb.mainGain.toFixed(1)}×`}
            onMinus={() => setReverbGain('main', step(reverb.mainGain, -.1, 0, 3))} onPlus={() => setReverbGain('main', step(reverb.mainGain, .1, 0, 3))} />
          <NumRow label="混响增益" help="湿声比例" display={`${reverb.sendGain.toFixed(1)}×`}
            onMinus={() => setReverbGain('send', step(reverb.sendGain, -.1, 0, 3))} onPlus={() => setReverbGain('send', step(reverb.sendGain, .1, 0, 3))} />
        </View>

        <View dataSet={nm('fx-sub')}>
          <Text dataSet={nm('fx-sub-title')}>音调</Text>
          <Text dataSet={nm('fx-sub-note')}>改变音高；1.00× 为原始音调。</Text>
          <Pills items={PITCH_STEPS.map(p => ({ key: String(p), label: `${p.toFixed(2)}×` }))} value={String(pitch)} onChange={v => setFxPitch(Number(v))} />
          <View dataSet={nm('detail-actions')}><Button title="恢复原始音调" onPress={resetFxPitch} /></View>
        </View>

        <View dataSet={nm('fx-sub')}>
          <Text dataSet={nm('fx-sub-title')}>立体环绕</Text>
          <Text dataSet={nm('fx-sub-note')}>耳机收听时更容易分辨左右声像的移动。</Text>
          <SettingRow label="启用环绕" toggle={panner.enable} onToggle={v => setPanner({ enable: v })} />
          <NumRow label="移动速度" help="1–50" display={`${panner.speed}`}
            onMinus={() => setPanner({ speed: step(panner.speed, -1, 1, 50) })} onPlus={() => setPanner({ speed: step(panner.speed, 1, 1, 50) })} />
          <NumRow label="空间距离" help="1–30" display={`${panner.distance}`}
            onMinus={() => setPanner({ distance: step(panner.distance, -1, 1, 30) })} onPlus={() => setPanner({ distance: step(panner.distance, 1, 1, 30) })} />
        </View>

        <View dataSet={nm('fx-sub')}>
          <Text dataSet={nm('fx-sub-title')}>声音增强</Text>
          <Text dataSet={nm('fx-sub-note')}>按需启用，减少多种增强同时叠加。</Text>
          <Pills items={BASS_MODES.map(b => ({ key: String(b.id), label: b.label }))} value={String(viper.bassMode)} onChange={v => setViper({ bassMode: Number(v) as 0 | 1 | 2 | 3 })} />
          <NumRow label="增强强度" help="0–100%" display={`${Math.round(viper.bassLevel * 100)}%`}
            onMinus={() => setViper({ bassLevel: step(viper.bassLevel, -.05, 0, 1) })} onPlus={() => setViper({ bassLevel: step(viper.bassLevel, .05, 0, 1) })} />
          <SettingRow label="动态细节" toggle={viper.dcvEnable} onToggle={v => setViper({ dcvEnable: v })} />
          <SettingRow label="耳机声场矫正" toggle={viper.cureEnable} onToggle={v => setViper({ cureEnable: v })} />
          <SettingRow label="响度补偿" toggle={viper.loudnessEnable} onToggle={v => setViper({ loudnessEnable: v })} />
          <SettingRow label="限幅保护" toggle={viper.limiterEnable} onToggle={v => setViper({ limiterEnable: v })} />
        </View>

        <View dataSet={nm('fx-sub')}>
          <Text dataSet={nm('fx-sub-title')}>耳机校正</Text>
          <Text dataSet={nm('fx-sub-note')}>选择实际佩戴的耳机型号，应用内置测量校正。</Text>
          <Pills scroll items={[{ key: '', label: '关闭' }, ...AUTOEQ_MODELS.map(m => ({ key: m, label: m }))]} value={viper.autoeqName} onChange={v => setViper({ autoeqName: v, autoeqOn: !!v })} />
          <SettingRow label="启用耳机校正" help="需先选择耳机型号" toggle={viper.autoeqOn} onToggle={v => { if (v && !viper.autoeqName) { nav.notify('请先选择耳机型号'); return; } setViper({ autoeqOn: v }); }} />
        </View>
      </View> : null}
    </View>

    <Section panel title="均衡器 · 10 段 / ±12 dB"
      actions={<>
        <Press name="text-btn" onPress={() => { resetEQ(); nav.notify('已归零'); }}><Text dataSet={nm('text-btn-text')}>归零</Text></Press>
        <Button title="+ 存为预设" onPress={() => { const n = saveNewPreset(`自定义 ${fx.customPresets.length + 1}`); nav.notify(n ? `已存为预设：${n}` : '预设保存失败'); }} />
      </>}>
      <View dataSet={nm('pills')}>{FX_DEFAULT_PRESETS.map(p => <Press key={p.name} name="pill" active={fx.activePresetName === p.name} onPress={() => applyFxPreset(p.name)}><Text dataSet={nm('pill-text')}>{p.name}</Text></Press>)}</View>
      <View dataSet={nm('fx-eq')}>{fx.settings.eq.map((v, i) => <FxBand key={i} index={i} value={v} onChange={val => setEQ(i, val)} />)}</View>
    </Section>

  </Page>;
}

export function ImportScreen() {
  const nav = useNM2Nav(); const [input, setInput] = useState(''); const [name, setName] = useState(''); const [source, setSource] = useState('wy'); const [busy, setBusy] = useState(false);
  const run = async () => {
    const raw = input.trim(); if (!raw) return nav.notify('请粘贴歌单链接或 ID'); setBusy(true);
    try { const id = raw.match(/[?&]id=(\d+)/)?.[1] || raw.match(/(\d{4,})/)?.[1] || raw; const detected = /qq\.com|y\.qq/.test(raw) ? 'tx' : /kugou/.test(raw) ? 'kg' : /kuwo/.test(raw) ? 'kw' : /163|netease/.test(raw) ? 'wy' : source; const r = await lxapi.songListDetail(id, 1, detected); const songs = r.list || []; if (!songs.length) throw new Error('没有读取到歌单歌曲'); const title = name.trim() || r.info?.name || `导入歌单 ${id}`; library.create(title, songs, { source: detected, remoteId: id, cover: r.info?.img }); nav.notify(`已导入 ${songs.length} 首`); nav.go('playlist', { title, songs, cover: r.info?.img }); }
    catch (e) { nav.notify((e as Error)?.message || '导入失败'); } finally { setBusy(false); }
  };
  return <Page><PageHead title="导入歌单" sub="粘贴网易、QQ音乐、酷狗或酷我歌单链接" /><View dataSet={nm('form')}>
    <Field label="歌单链接或 ID" value={input} onChangeText={setInput} placeholder="https://music.163.com/#/playlist?id=…" /><Field label="保存为（可选）" value={name} onChangeText={setName} placeholder="自动使用原歌单名称" />
    <Pills items={[{ key: 'wy', label: '网易' }, { key: 'tx', label: 'QQ音乐' }, { key: 'kg', label: '酷狗' }, { key: 'kw', label: '酷我' }]} value={source} onChange={setSource} /><Button primary title={busy ? '正在读取…' : '导入到我的音乐'} onPress={run} disabled={busy} />
  </View></Page>;
}

export function QueueScreen() {
  const nav = useNM2Nav(); const player = usePlayer();
  return <Page><PageHead title="播放队列" sub={`${player.queue.length} 首 · 当前队列`} right={<Button danger title="清空队列" onPress={player.clearQueue} />} />
    {player.queue.length ? <SongList songs={player.queue} current={player.current} onPlay={(s, list) => player.playSong(s, list)} onMore={nav.songMenu} /> : <Empty title="播放队列是空的" sub="从首页或搜索播放一首歌曲" />}</Page>;
}

type CastRow = { key: string; kind: CastKind; dev: any; name: string };

export function CastScreen() {
  const nav = useNM2Nav(); const player = usePlayer();
  const [rows, setRows] = useState<CastRow[]>([]);
  const [scanning, setScanning] = useState(false);
  const bridgeOk = dlna.available || googleCast.available || airplay.available;

  const addRow = (kind: CastKind, dev: any) => {
    const name = dev?.name || dev?.uuid || dev?.host || '未知设备';
    const key = `${kind}:${dev?.uuid || dev?.host || name}`;
    setRows(prev => prev.some(r => r.key === key) ? prev : [...prev, { key, kind, dev, name }]);
  };

  useEffect(() => {
    if (!bridgeOk) return;
    const subs = [
      dlna.onFound(d => addRow('dlna', d)),
      googleCast.onFound(d => addRow('cast', d)),
      airplay.onFound(d => addRow('airplay', d)),
    ];
    const end = () => setScanning(false);
    const endSubs = [dlna.onScanEnd(end), googleCast.onScanEnd(end), airplay.onScanEnd(end)];
    return () => { subs.concat(endSubs).forEach(s => s?.remove()); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bridgeOk]);

  const startScan = () => {
    if (!bridgeOk) return;
    dlna.startScan(); googleCast.startScan(); airplay.startScan(); setScanning(true);
  };
  const stopScan = () => { dlna.stopScan(); googleCast.stopScan(); airplay.stopScan(); setScanning(false); };

  const cur = player.cast;
  const isActive = (r: CastRow) => !!cur && cur.kind === r.kind && (cur.dev as any).uuid === (r.dev as any).uuid;
  const connect = (r: CastRow) => { player.startCast(r.dev, r.kind); nav.notify(`已连接 ${r.name}`); };
  const pauseRow = (r: CastRow) => castApiOf(r.kind).pause(r.dev).catch(() => {});
  const resumeRow = (r: CastRow) => castApiOf(r.kind).play(r.dev).catch(() => {});

  return <Page><PageHead title="播放设备" sub="选择同一网络中的可用设备进行投播。" right={bridgeOk ? <Button title={scanning ? '停止扫描' : '扫描设备'} onPress={scanning ? stopScan : startScan} /> : undefined} />
    {!bridgeOk
      ? <Empty title="当前平台没有可用的投播协议" sub="可继续使用本机播放；支持的设备与协议取决于运行平台。" />
      : <>
        {cur ? <Section title="当前投屏"><SettingRow label={(cur.dev as any)?.name || '已连接设备'} help={CAST_KIND_LABEL[cur.kind]} value="投屏中" /></Section> : null}
        <Section title="可用设备">
          {rows.length ? rows.map(r => <View key={r.key} dataSet={nm('source-row')}>
            <View dataSet={nm('src-ic')}><Icon name="devices" size={18} color="#b3b3b3" /></View>
            <View dataSet={nm('source-info')} style={{ flex: 1, minWidth: 0 }}>
              <Text dataSet={nm('src-name')} numberOfLines={1}>{r.name}</Text>
              <Text dataSet={nm('src-sub')}>{CAST_KIND_LABEL[r.kind]}</Text>
            </View>
            <View dataSet={nm('src-acts')} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              {isActive(r) ? <>
                <Button title="暂停" onPress={() => pauseRow(r)} />
                <Button title="继续" onPress={() => resumeRow(r)} />
                <Button danger title="停止" onPress={() => player.stopCast()} />
              </> : <Button primary title="投播" onPress={() => connect(r)} />}
            </View>
          </View>)
          : <Empty title={scanning ? '正在扫描同网络设备…' : '尚未发现设备'} sub={scanning ? '确认设备与本机处于同一网络' : '点击右上角扫描设备'} />}
        </Section>
      </>}
  </Page>;
}

export function CommentsScreen() {
  const nav = useNM2Nav(); const song = nav.route.params?.song as SongItem | undefined;
  const comments = useAsync(() => song ? lxapi.comment(song, 'hot', 1, 50) : Promise.resolve({ comments: [] }), [song?.songmid], { comments: [] as any[] });
  return <Page><PageHead title="歌曲评论" sub={song ? `${song.name} · ${song.singer}` : ''} />
    {comments.data.comments?.length ? comments.data.comments.map((c, i) => <View key={i} dataSet={nm('setting-row')}><View dataSet={nm('setting-copy')}><Text dataSet={nm('setting-label')}>{c.name || c.user?.nickname || '听众'}</Text><Text dataSet={nm('setting-help')}>{c.content || c.text || c.comment || ''}</Text></View><Text dataSet={nm('setting-value')}>{c.likedCount || c.likeCount || ''} 赞</Text></View>) : <Empty loading={comments.loading} title="还没有热门评论" sub={comments.error} />}
  </Page>;
}

const FREE_BENEFITS = ['本地播放', '本机音源', '基础歌单', '基础音效预设', '基础歌词', '单曲离线'];
const PRO_BENEFITS = ['自定义 EQ + 空间音效', '逐字双语歌词', 'WebDAV 备份', '批量离线 + 预缓存', '播放进度漫游', '主题全套', 'TV 打包', '车机互联', '家庭共享歌单', 'API · Webhook 接入', '商用授权', '优先支持'];
const PLANS: { key: string; name: string; price: string; unit: string; note: string; plats: string[]; link: string; primary?: boolean }[] = [
  { key: 'free', name: '免费版', price: '免费', unit: '', note: '基础听歌永久免费，适合只想本地播放与简单管理的用户。', plats: ['手机', '桌面', 'Web'], link: '' },
  { key: 'pro', name: 'Pro 个人终身版', price: '¥29.9', unit: '买断', note: '解锁全部 Pro 能力，一次买断、终身使用，含后续大版本更新。', plats: ['手机', '桌面', '平板大屏', '电视', '车机', 'Web'], link: BUY_LINKS.pro, primary: true },
  { key: 'family', name: 'Pro 家庭终身版', price: '¥119.0', unit: '买断', note: 'Pro 全能力 + 家庭共享歌单与成员额度，适合一家人共用。', plats: ['手机', '桌面', '平板大屏', '电视', '车机', 'Web'], link: BUY_LINKS.family },
  { key: 'biz', name: 'Pro 商业版', price: '¥299.9', unit: '买断', note: '含商用授权、门店/场地播放许可与优先支持。', plats: ['手机', '桌面', '平板大屏', '电视', '车机', 'Web'], link: BUY_LINKS.pro },
];

export function LicenseScreen() {
  const nav = useNM2Nav(); const app = useApp(); const view = useLicense(); const [code, setCode] = useState('');
  const [tick, setTick] = useState(0);
  const redeem = () => { const r = license.redeemCode(code.trim()); if (r.ok) { nav.notify(`已激活 ${r.tier}`); setCode(''); } else nav.notify(r.reason); setTick(t => t + 1); };
  const buy = (url: string) => { if (!url) return; if (Platform.OS === 'web') window.open(url, '_blank', 'noopener'); };
  const tierName = view.licensed ? `${String(view.tier)} 会员` : (app.token ? `${app.username || '账号'} · 免费版` : '访客 · 免费版');
  return <Page><PageHead title="会员中心" />
    <Text dataSet={nm('member-note')}>会员仅用于解锁 Pro 功能，基础听歌永久免费；下方功能权益与套餐无需登录即可浏览。</Text>

    <Section panel title="我的会员">
      <View dataSet={nm('member-card')}>
        <View dataSet={nm('member-card-copy')}>
          <Text dataSet={nm('member-card-title')}>{tierName}</Text>
          <Text dataSet={nm('member-card-desc')}>{view.licensed ? '已在本机完成离线授权，设备绑定与吊销名单在内嵌服务中比对。' : (app.token ? '当前账号已登录；本机授权采用离线验签，设备绑定名单内嵌后端比对。' : '登录账号后可同步授权状态；激活码可直接在下方输入。')}</Text>
        </View>
        {!app.token ? <Button primary title="登录账号" onPress={() => nav.go('login')} /> : null}
      </View>
      <SettingRow label="授权状态" value={view.licensed ? '已授权' : view.trialExpired ? '试用已到期' : '未激活'} />
      <SettingRow label="本机标识" help="用于离线授权比对，不会周期上传" value={getInstallId()} />
    </Section>

    <Section panel title="功能权益">
      <View dataSet={nm('benefit-grid')} style={{ flexDirection: 'row', gap: 14 }}>
        <View dataSet={nm('benefit-card')} style={{ flexGrow: 1, flexBasis: 360 }}>
          <Text dataSet={nm('benefit-title')}>免费基础</Text>
          <View dataSet={nm('chip-wrap')}>{FREE_BENEFITS.map(b => <View key={b} dataSet={nm('chip')}><Text dataSet={nm('chip-text')}>{b}</Text></View>)}</View>
        </View>
        <View dataSet={nm('benefit-card')} style={{ flexGrow: 1, flexBasis: 360 }}>
          <View dataSet={nm('fx-adv-titlerow')}>
            <Text dataSet={nm('benefit-title')}>Pro 解锁</Text>
            <View dataSet={nm('pro-badge')}><Text dataSet={nm('pro-badge-text')}>PRO</Text></View>
          </View>
          <View dataSet={nm('chip-wrap')}>{PRO_BENEFITS.map(b => <View key={b} dataSet={nm('chip')}><Text dataSet={nm('chip-text')}>{b}</Text></View>)}</View>
        </View>
      </View>
    </Section>

    <Section panel title="套餐对比">
      <View dataSet={nm('plan-grid')} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14 }}>
        {PLANS.map(p => <View key={p.key} dataSet={nm('plan-card')} style={[{ flexGrow: 1, flexBasis: 220, minWidth: 220 }, p.primary ? { borderColor: 'rgba(30,215,96,.45)' } : null]}>
          <Text dataSet={nm('plan-name')}>{p.name}</Text>
          <View dataSet={nm('plan-price-row')}><Text dataSet={nm('plan-price')}>{p.price}</Text>{p.unit ? <Text dataSet={nm('plan-price-unit')}>{p.unit}</Text> : null}</View>
          <View dataSet={nm('plan-plat')}>{p.plats.map(x => <View key={x} dataSet={nm('plan-plat-item')}><Text dataSet={nm('plan-plat-text')}>{x}</Text></View>)}</View>
          <Text dataSet={nm('plan-feat')}>{p.note}</Text>
          {p.link ? <Button primary={p.primary} title="选购" onPress={() => buy(p.link)} /> : <Button title="当前版本" onPress={() => nav.notify('免费版可直接使用')} />}
        </View>)}
      </View>
      <Text dataSet={nm('member-foot')} style={{ marginTop: 14 }}>选购跳转爱发电下单；授权码登录后可在「我的会员」中激活，在线自动发码对接中。</Text>
    </Section>

    <Section panel title="激活码">
      <View dataSet={nm('form')} style={{ margin: 0, width: '100%', maxWidth: 560 }}>
        <Field label="输入激活码" value={code} onChangeText={setCode} placeholder="NEXTMUSIC-…" />
        <Button primary title="激活" onPress={redeem} />
      </View>
    </Section>
  </Page>;
}

export function BackupScreen() {
  const nav = useNM2Nav(); const app = useApp();
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [includeConn, setIncludeConn] = useState(false);
  const [confirmRestore, setConfirmRestore] = useState(false);
  const [preview, setPreview] = useState('');
  const [parsed, setParsed] = useState<any>(null);

  const exportBackup = () => {
    const prefs = settings.get();
    const data: any = {
      app: 'NextMusic', exportedAt: new Date().toISOString(),
      playlists: library.all(),
      loveKeys: readKeys(),
      settings: {
        playQuality: prefs.playQuality, downloadQuality: prefs.downloadQuality,
        restorePlayback: prefs.restorePlayback, uiScale: prefs.uiScale,
        textSize: prefs.textSize, light: prefs.light, pureBlack: prefs.pureBlack, accent: prefs.accent,
      },
    };
    if (includeConn) data.server = { base: app.base };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `NextMusic-backup-${data.exportedAt.slice(0, 10)}.json`;
    a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
    nav.notify('备份文件已生成');
  };

  const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]; e.target.value = ''; if (!f) return;
    try {
      const data = JSON.parse(await f.text());
      const lists = Array.isArray(data.playlists) ? data.playlists : [];
      const loves = Array.isArray(data.loveKeys) ? data.loveKeys : [];
      if (!Array.isArray(lists)) throw new Error('文件不是有效的 NextMusic 备份');
      setConfirmRestore(false);
      setParsed(data);
      setPreview(`${lists.length} 个歌单 · ${loves.length} 首喜欢的音乐 · ${data.settings ? '包含设置' : '不含设置'}`);
    } catch (err) { setParsed(null); setPreview('无法读取备份：' + (err as Error).message); }
  };

  const restore = () => {
    if (!parsed) return;
    if (!confirmRestore) { setConfirmRestore(true); return; }
    setConfirmRestore(false);
    const lists = Array.isArray(parsed.playlists) ? parsed.playlists : [];
    const loves = Array.isArray(parsed.loveKeys) ? parsed.loveKeys : [];
    library.replaceAll(lists);
    writeKeys(loves);
    if (parsed.settings) {
      const known = settings.get() as unknown as Record<string, unknown>; const valid: Partial<AppSettings> = {};
      Object.keys(known).forEach(k => { if (typeof known[k] === typeof parsed.settings[k]) (valid as Record<string, unknown>)[k] = parsed.settings[k]; });
      settings.patch(valid);
    }
    setParsed(null); setPreview('恢复完成。歌单与收藏已重新读取。');
  };

  return <Page><PageHead title="备份与迁移" sub="导出备份与恢复音乐数据" />
    <Section panel title="导出备份" note="保存歌单、收藏和设置。可选择是否包含连接资料。">
      <SettingRow label="包含账号与媒体库连接" help="默认不导出登录令牌、密码与连接资料；勾选后请妥善保存文件。" toggle={includeConn} onToggle={setIncludeConn} />
      <View dataSet={nm('detail-actions')}><Button primary title="导出备份文件" onPress={exportBackup} /></View>
    </Section>
    <Section panel title="从文件恢复" note="先检查备份内容，再确认覆盖歌单、收藏与设置。">
      {Platform.OS === 'web' ? <input ref={fileRef} type="file" accept=".json,application/json" style={{ display: 'none' }} onChange={onFile} /> : null}
      <View dataSet={nm('detail-actions')}><Button title="选择备份文件" onPress={() => fileRef.current?.click()} /></View>
      {preview ? <Text dataSet={nm('setting-help')}>{preview}</Text> : null}
      {parsed ? <View dataSet={nm('detail-actions')}><Button primary={!confirmRestore} danger={confirmRestore} title={confirmRestore ? '确认覆盖当前歌单与收藏？' : '确认恢复'} onPress={restore} /></View> : null}
    </Section>
  </Page>;
}

export function AboutScreen() {
  const app = useApp(); const nav = useNM2Nav();
  const ver = (globalThis as Record<string, unknown>).__APP_VERSION__ || '1.4.5';
  return <Page><PageHead title="关于 NextMusic" sub="多端统一设计 · Docker Web HD 基线" />
    <Section panel title="版本"><SettingRow label="NextMusic HD" value={`Desktop · v${ver} · React Native Web / Electron`} /><SettingRow label="服务器" value={app.base || '访客模式'} /><SettingRow label="界面基线" value="NextMusic-HD-Web / /music/" /></Section>
    <Section panel title="说明"><SettingRow label="真实数据" help="推荐、榜单、搜索、播放、收藏、歌单、下载与媒体库均连接现有服务和状态层。" /><SettingRow label="隐私与授权" help="日常纯离线本地验签，无周期心跳；仅激活和换设备进行写操作联网。" /><SettingRow label="快捷键" help="⌘/Ctrl K 搜索 · 空格播放暂停 · Esc 返回或关闭弹层" /></Section>
    <View dataSet={nm('detail-actions')}><Button title="使用手册" onPress={() => nav.go('manual')} /><Button title="授权与设备" onPress={() => nav.go('license')} /></View>
  </Page>;
}

export function ManualScreen() {
  return <Page><PageHead title="使用手册" sub="桌面 HD 快速上手" />
    <Section panel title="浏览与播放"><SettingRow label="发现音乐" help="首页提供每日精选和推荐；探索按主题、分类和榜单浏览。" /><SettingRow label="搜索" help="顶栏搜索或 ⌘/Ctrl K 直达；支持歌曲、歌手、专辑三种类型。" /><SettingRow label="播放" help="点击歌曲立即播放；底部播放条控制进度、队列、收藏和专注播放。" /></Section>
    <Section panel title="我的音乐"><SettingRow label="收藏" help="无需登录也可本机收藏；登录后自动同步到服务器。" /><SettingRow label="导入歌单" help="我的音乐 → 导入歌单，粘贴支持平台的链接或 ID。" /><SettingRow label="媒体库" help="连接 Navidrome、Emby、Jellyfin、WebDAV 等服务。" /></Section>
  </Page>;
}
