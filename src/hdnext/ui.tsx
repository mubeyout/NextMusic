import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  ActivityIndicator, findNodeHandle, Image, NativeModules, Platform, Pressable, ScrollView, StyleSheet,
  Text, TextInput, View, type ImageSourcePropType, type StyleProp, type ViewStyle,
} from './rn';
import { Icon } from '../theme/Icon';
import type { SongItem, SongListMeta } from '../services/server';
import { useCoverTint } from '../services/coverTint';

export const IS_WEB = Platform.OS === 'web';

// 遥控 OK：RN Pressable 不响应 DPAD_CENTER，聚焦时登记当前动作，由全局 onTVKey 触发。
type PressAction = { fn?: () => void };
let activePress: PressAction | null = null;
export function activateFocusedPress(): boolean {
  if (!activePress?.fn) return false;
  activePress.fn();
  return true;
}
export const GREEN = '#1ED760';
/**
 * [1204 车机] 布局调优上下文：原生端 Grid 的列宽/间距由 JS 量宽计算（不走 CSS 网格），
 * 车机需要按 carmetrics 的 cardMin/gap 取值；car=true 时关闭遥控焦点描边（车机触控优先，与 CAR 原型一致）。
 * 默认值即 HD 现有行为，HD/网页不受影响。
 */
export const GridTuning = createContext({ gap: 14, min: 0, car: false });
export const nm = (name: string, variant?: string) => ({ nm2: name, ...(variant ? { variant } : {}) });

// 无封面兜底：复刻原型 grad()——按 seed 取低饱和深调双色渐变(封面匹配色)，避免灰底单调刺眼
const GRAD_H = [4, 16, 28, 40, 52, 64, 76, 88, 100, 112, 124, 136, 148, 160, 172, 184];
const GRAD_S = [62, 55, 48, 70, 58];
function hashSeed(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}
export function coverGradient(seed?: string | number): string {
  const i = typeof seed === 'number' ? seed : hashSeed(seed || '');
  const h = GRAD_H[i % GRAD_H.length];
  const c1 = `hsl(${h}, ${GRAD_S[i % GRAD_S.length]}%, 42%)`;
  const c2 = `hsl(${(h + 38) % 180}, ${GRAD_S[(i + 1) % GRAD_S.length]}%, 22%)`;
  return `linear-gradient(135deg, ${c1}, ${c2})`;
}

const SOURCE_LABELS: Record<string, string> = {
  wy: '网易云音乐', tx: 'QQ音乐', kg: '酷狗音乐', kw: '酷我音乐', mg: '咪咕音乐',
  tf: '听风音乐', tingfeng: '听风音乐', webdav: 'WebDAV', emby: 'Emby',
  jellyfin: 'Jellyfin', navidrome: 'Navidrome', subsonic: 'Subsonic', plex: 'Plex',
  songloft: 'Songloft', audiobookshelf: 'Audiobookshelf', mstream: 'mStream',
  daoliyu: '刀里鱼', feiniu: '飞牛', audiostation: 'Audio Station', public: '云曲库',
  local: '本地音乐', device: '本地音乐', 'local-file': '本地音乐', custom: '自定义音源', instance: '服务器',
};
export const sourceLabel = (source?: string) => (source && SOURCE_LABELS[source]) || source || '';

const SOURCE_SHORT: Record<string, string> = {
  wy: '网易', tx: 'QQ音乐', kg: '酷狗', kw: '酷我', mg: '咪咕',
  tf: '听风', webdav: 'WebDAV', local: '本地', device: '本地', public: '云曲库', custom: '自定义',
};
export const sourceShort = (source?: string) => (source && SOURCE_SHORT[source]) || sourceLabel(source) || '';

export function Press({ children, onPress, onLongPress, name, variant, active, disabled, style, label, tvFirst, noFocus, leftAnchor, rightAnchor }: {
  children?: React.ReactNode; onPress?: () => void; onLongPress?: () => void;
  name?: string; variant?: string; active?: boolean; disabled?: boolean;
  style?: StyleProp<ViewStyle>; label?: string;
  /** TV/车机首焦:元素挂载时请求焦点(仅原生生效) */
  tvFirst?: boolean;
  /** TV/车机:仅触控可达,不进入方向键焦点链(用于卡片内重复热区) */
  noFocus?: boolean;
  /** TV:注册为内容区“左键边界锚点”(侧栏首项) */
  leftAnchor?: boolean;
  /** TV:注册为内容区右键入口锚点 */
  rightAnchor?: boolean;
}) {
  // TV 焦点环铁律:透明描边常驻占位,聚焦只换色——零布局位移、内容不跳。
  const flat = (!IS_WEB ? StyleSheet.flatten(style as ViewStyle | ViewStyle[]) : null) as ViewStyle | null;
  const tune = useContext(GridTuning);
  const ringW = tune.car ? 0 : Math.max(typeof flat?.borderWidth === 'number' ? flat.borderWidth : 0, 2);
  const ringC = typeof flat?.borderColor === 'string' ? flat.borderColor : 'transparent';
  const hostRef = React.useRef<any>(null);
  const actionRef = React.useRef<PressAction>({ fn: onPress });
  actionRef.current.fn = onPress;
  const [focused, setFocused] = React.useState(false);
  React.useEffect(() => {
    if ((!leftAnchor && !rightAnchor) || IS_WEB) return;
    const t = setTimeout(() => {
      const tag = findNodeHandle(hostRef.current);
      if (tag) {
        const mod = (NativeModules as any).TVFocus;
        if (leftAnchor) mod?.setLeftAnchor?.(tag);
        if (rightAnchor) mod?.setRightAnchor?.(tag);
      }
    }, 500);
    return () => clearTimeout(t);
  }, [leftAnchor, rightAnchor]);
  React.useEffect(() => {
    if (!tvFirst || IS_WEB) return;
    // 等原生 view 挂载/布局完成再抢焦；标准 RN 不认 hasTVPreferredFocus，走 TVFocus 原生桥。
    const t = setTimeout(() => {
      const tag = findNodeHandle(hostRef.current);
      const mod = (NativeModules as any).TVFocus;
      if (tag && mod?.requestFocus) mod.requestFocus(tag);
    }, 80);
    return () => clearTimeout(t);
  }, [tvFirst]);
  return (
    <Pressable
      ref={hostRef}
      accessibilityRole="button" accessibilityLabel={label} disabled={disabled}
      onPress={onPress} onLongPress={onLongPress} focusable={!disabled && !noFocus} onFocus={() => { setFocused(true); activePress = actionRef.current; }} onBlur={() => setFocused(false)}
      onLayout={() => {
        if ((!leftAnchor && !rightAnchor) || IS_WEB) return;
        const tag = findNodeHandle(hostRef.current);
        if (tag) {
          const mod = (NativeModules as any).TVFocus;
          if (leftAnchor) mod?.setLeftAnchor?.(tag);
          if (rightAnchor) mod?.setRightAnchor?.(tag);
        }
      }}
      dataSet={{ ...(name ? nm(name, variant) : {}), ...(active != null ? { active: active ? '1' : '0' } : {}) }}
      style={(state: { hovered?: boolean; pressed?: boolean; focused?: boolean }) => [
        styles.press, style,
        !IS_WEB && !tune.car && { borderWidth: ringW, borderColor: ringC, borderRadius: flat?.borderRadius },
        state.pressed && { opacity: tune.car ? 0.86 : 0.76 },
        !IS_WEB && focused && !tune.car && { borderColor: variant === 'primary' ? '#ffffff' : GREEN, elevation: 8 },
      ]}
    >{children}</Pressable>
  );
}

export function Page({ children, scroll = true }: { children: React.ReactNode; scroll?: boolean }) {
  const body = <View dataSet={nm('page')} style={styles.page}>{children}</View>;
  const ref = React.useRef<any>(null);
  useEffect(() => { const t = setTimeout(() => ref.current?.scrollTo({ y: 0, animated: false }), 0); return () => clearTimeout(t); }, []);
  if (!scroll) return <View style={styles.fill}>{body}</View>;
  return <ScrollView ref={ref} style={styles.fill} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">{body}</ScrollView>;
}

export function PageHead({ title, sub, right }: { title: string; sub?: string; right?: React.ReactNode }) {
  return <View dataSet={nm('page-head')}>
    <View style={{ minWidth: 0, flex: 1 }}>
      <Text dataSet={nm('page-title')} numberOfLines={1}>{title}</Text>
      {sub ? <Text dataSet={nm('page-sub')} numberOfLines={2}>{sub}</Text> : null}
    </View>
    {right}
  </View>;
}

export function Section({ title, note, more, onMore, panel, actions, children }: {
  title: string; note?: string; more?: string; onMore?: () => void; panel?: boolean; actions?: React.ReactNode; children: React.ReactNode;
}) {
  // panel:设置类页面把分组做成卡片,标题在卡内,避免整页无边界的长列表
  return <View dataSet={panel ? nm('section', 'panel') : nm('section')}>
    <View dataSet={nm('section-head')}>
      <Text dataSet={nm('section-title')}>{title}</Text>
      {note ? <Text dataSet={nm('section-note')}>{note}</Text> : null}
      {more ? <Press onPress={onMore}><Text dataSet={nm('section-more')}>{more}</Text></Press> : null}
      {actions ? <View dataSet={nm('section-actions')}>{actions}</View> : null}
    </View>
    {children}
  </View>;
}

export function Pills({ items, value, onChange, scroll }: { items: readonly (string | { key: string; label: string })[]; value: string; onChange: (key: string) => void; scroll?: boolean }) {
  return <View dataSet={nm('pills')} style={scroll ? { flexWrap: 'nowrap', overflowX: 'auto', paddingBottom: 4 } : undefined}>{items.map(item => {
    const key = typeof item === 'string' ? item : item.key;
    const label = typeof item === 'string' ? item : item.label;
    return <Press key={key} name="pill" active={value === key} onPress={() => onChange(key)} label={label} style={scroll ? { flexShrink: 0 } : undefined}>
      <Text dataSet={nm('pill-text')}>{label}</Text>
    </Press>;
  })}</View>;
}

export function Grid({ children, variant, min = 158, maxCols = 6 }: {
  children: React.ReactNode; variant?: string; min?: number; maxCols?: number;
}) {
  const [width, setWidth] = useState(0);
  const tune = useContext(GridTuning);
  if (IS_WEB) return <View dataSet={nm('grid', variant)}>{children}</View>;
  const gap = tune.gap; const minW = Math.max(min, tune.min);
  const cols = Math.max(1, Math.min(maxCols, width ? Math.floor((width + gap) / (minW + gap)) : 2));
  const itemWidth = width ? (width - (cols - 1) * gap) / cols : undefined;
  return <View onLayout={(e: any) => setWidth(e.nativeEvent.layout.width)} style={{ flexDirection: 'row', flexWrap: 'wrap', gap }}>
    {React.Children.map(children, (child, i) => <View key={(child as React.ReactElement)?.key || i} style={{ width: itemWidth, minWidth: 0 }}>{child}</View>)}
  </View>;
}

export function Art({ uri, fallback, style, icon = 'music', round = false, seed }: {
  uri?: string | null; fallback?: ImageSourcePropType; style?: StyleProp<ViewStyle>; icon?: string; round?: boolean; seed?: string;
}) {
  const [failed, setFailed] = useState(false);
  const source = uri && !failed ? { uri } : fallback;
  const grad = coverGradient(seed || uri || icon);
  return <View style={[{ width: '100%', height: '100%', overflow: 'hidden', backgroundColor: '#232323' }, round && { borderRadius: 999 }, style]}>
    {source ? <Image source={source} onError={() => setFailed(true)} resizeMode="cover" style={{ width: '100%', height: '100%' }} />
      : <View dataSet={nm('cover-fallback')} style={{ background: grad }}><Icon name={icon as any} size={30} color="#ffffff80" /></View>}
  </View>;
}

export function CoverCard({ item, onOpen, onPlay, sub }: {
  item: Partial<SongListMeta> & { id?: string; name: string; img?: string; author?: string; total?: number | string; source?: string };
  onOpen: () => void; onPlay?: () => void; sub?: string;
}) {
  const meta = sub ?? (item.total ? `${item.total} 首${item.source ? ` · ${sourceShort(item.source)}` : ''}` : (item.author || ''));
  const { tintStyle } = useCoverTint(item.img);
  const tune = useContext(GridTuning);
  return <View dataSet={nm('cover-card')} style={tintStyle}>
    <View dataSet={nm('cover-wrap')}>
      <Press onPress={onOpen} label={item.name} style={{ width: '100%', height: '100%' }}><View dataSet={nm('cover')}><Art uri={item.img} seed={item.id || item.name} /></View></Press>
      <Press name="cover-play" noFocus onPress={onPlay || onOpen} label={`播放 ${item.name}`}><Icon name="play" size={tune.car ? 24 : 17} color={tune.car ? '#ffffff' : '#06130b'} /></Press>
    </View>
    <Press onPress={onOpen} label={item.name} noFocus>
      <Text dataSet={nm('card-title')} numberOfLines={1}>{item.name}</Text>
      {meta ? <Text dataSet={nm('card-sub')} numberOfLines={1}>{meta}</Text> : null}
    </Press>
  </View>;
}

export function SongCard({ song, songs, onPlay }: { song: SongItem; songs?: SongItem[]; onPlay: (s: SongItem, list?: SongItem[]) => void }) {
  const { tintStyle } = useCoverTint(song.img);
  const tune = useContext(GridTuning);
  return <Press name="song-card" onPress={() => onPlay(song, songs)} label={song.name} style={tintStyle}>
    <View dataSet={nm('song-art')}>
      <Art uri={song.img} seed={song.songmid || `${song.name}${song.singer}`} />
      {song.interval ? <Text dataSet={nm('song-duration')}>{song.interval}</Text> : null}
      <View dataSet={nm('cover-play')}><Icon name="play" size={tune.car ? 24 : 16} color={tune.car ? '#ffffff' : '#06130b'} /></View>
    </View>
    <Text dataSet={nm('card-title')} numberOfLines={1}>{song.name}</Text>
    <Text dataSet={nm('card-sub')} numberOfLines={1}>{song.singer}</Text>
  </Press>;
}

export function PodcastCard({ song, songs, onPlay }: { song: SongItem; songs?: SongItem[]; onPlay: (s: SongItem, list?: SongItem[]) => void }) {
  const { tintStyle } = useCoverTint(song.img);
  return <Press name="podcast-card" onPress={() => onPlay(song, songs)} label={song.name} style={tintStyle}>
    <View dataSet={nm('podcast-cover')}>
      <Art uri={song.img} seed={song.songmid || `${song.name}${song.singer}`} icon="podcast" />
      <View dataSet={nm('podcast-art')}><Icon name="podcast" size={42} color="#ffffff3a" /></View>
    </View>
    <Text dataSet={nm('podcast-nm')} numberOfLines={1}>{song.name}</Text>
    <Text dataSet={nm('podcast-ar')} numberOfLines={1}>{song.singer}</Text>
  </Press>;
}

export function SongRow({ song, index, songs, active, onPlay, onMore, showAlbum = true }: {
  song: SongItem; index?: number; songs?: SongItem[]; active?: boolean;
  onPlay: (s: SongItem, list?: SongItem[]) => void; onMore?: (s: SongItem) => void; showAlbum?: boolean;
}) {
  return <View dataSet={{ ...nm('song-row'), ...(active != null ? { active: active ? '1' : '0' } : {}) }}>
    <Press onPress={() => onPlay(song, songs)} onLongPress={onMore ? () => onMore(song) : undefined} label={`${song.name} ${song.singer}`} style={{ flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 11 }}>
      {index != null ? <Text dataSet={nm('row-index')}>{String(index + 1).padStart(2, '0')}</Text> : null}
      <View dataSet={nm('row-cover')}><Art uri={song.img} seed={song.songmid || `${song.name}${song.singer}`} /></View>
      <View dataSet={nm('row-main')}>
        <Text dataSet={nm('row-title')} numberOfLines={1} style={active ? { color: GREEN } : undefined}>{song.name}</Text>
        <Text dataSet={nm('row-sub')} numberOfLines={1}>{song.singer}</Text>
      </View>
      {showAlbum ? <Text dataSet={nm('row-album')} numberOfLines={1}>{song.albumName || ''}</Text> : null}
      <Text dataSet={nm('row-time')}>{song.interval || ''}</Text>
    </Press>
    {onMore ? <Press name="row-action" onPress={() => onMore(song)} label="更多"><Icon name="more" size={16} color="#b3b3b3" /></Press> : null}
  </View>;
}

export function SongList({ songs, onPlay, onMore, current, limit }: {
  songs: SongItem[]; onPlay: (s: SongItem, list?: SongItem[]) => void; onMore?: (s: SongItem) => void;
  current?: SongItem | null; limit?: number;
}) {
  const list = limit ? songs.slice(0, limit) : songs;
  return <View dataSet={nm('song-list')}>{list.map((s, i) => <SongRow key={`${s.source}:${s.songmid}:${i}`} song={s} index={i} songs={songs} onPlay={onPlay} onMore={onMore}
    active={!!current && current.source === s.source && String(current.songmid) === String(s.songmid)} />)}</View>;
}

export function Empty({ title, sub, loading, action }: { title: string; sub?: string; loading?: boolean; action?: React.ReactNode }) {
  return <View dataSet={nm('empty')}>
    {loading ? <ActivityIndicator color={GREEN} /> : <Icon name="music" size={25} color="#737373" />}
    <Text dataSet={nm('empty-title')}>{title}</Text>
    {sub ? <Text dataSet={nm('empty-sub')}>{sub}</Text> : null}
    {action}
  </View>;
}

export function Button({ title, icon, onPress, primary, danger, disabled, tvFirst }: {
  title: string; icon?: string; onPress?: () => void; primary?: boolean; danger?: boolean; disabled?: boolean; tvFirst?: boolean;
}) {
  return <Press name="btn" variant={primary ? 'primary' : danger ? 'danger' : undefined} onPress={onPress} disabled={disabled} label={title} tvFirst={tvFirst}>
    {icon ? <Icon name={icon as any} size={15} color={primary ? '#06130b' : danger ? '#ff6b75' : '#b3b3b3'} /> : null}
    <Text dataSet={nm('btn-text')}>{title}</Text>
  </Press>;
}

export function IconButton({ icon, onPress, label, active, size = 18, tvFirst }: { icon: string; onPress?: () => void; label: string; active?: boolean; size?: number; tvFirst?: boolean }) {
  return <Press name="icon-btn" onPress={onPress} label={label} active={active} tvFirst={tvFirst}><Icon name={icon as any} size={size} color={active ? GREEN : '#b3b3b3'} /></Press>;
}

export function Field({ label, value, onChangeText, placeholder, secure, onSubmit }: {
  label: string; value: string; onChangeText: (v: string) => void; placeholder?: string; secure?: boolean; onSubmit?: () => void;
}) {
  return <View dataSet={nm('field')}>
    <Text dataSet={nm('field-label')}>{label}</Text>
    <TextInput dataSet={nm('field-input')} value={value} onChangeText={onChangeText} placeholder={placeholder}
      placeholderTextColor="#737373" secureTextEntry={secure} onSubmitEditing={onSubmit} autoCapitalize="none" />
  </View>;
}

export function Toggle({ value, onChange, label }: { value: boolean; onChange: (v: boolean) => void; label?: string }) {
  return <Press name="switch" active={value} onPress={() => onChange(!value)} label={label || '开关'}><View dataSet={nm('switch-dot')} /></Press>;
}

export function SettingRow({ label, help, value, onPress, toggle, onToggle }: {
  label: string; help?: string; value?: string; onPress?: () => void; toggle?: boolean; onToggle?: (v: boolean) => void;
}) {
  const copy = <View dataSet={nm('setting-copy')}><Text dataSet={nm('setting-label')}>{label}</Text>{help ? <Text dataSet={nm('setting-help')}>{help}</Text> : null}</View>;
  if (toggle != null) return <View dataSet={nm('setting-row')}>{copy}{value ? <Text dataSet={nm('setting-value')} numberOfLines={2}>{value}</Text> : null}<Toggle value={toggle} onChange={onToggle || (() => {})} label={label} /></View>;
  return <Press name="setting-row" onPress={onPress} disabled={!onPress} label={label}>
    {copy}
    {value ? <Text dataSet={nm('setting-value')} numberOfLines={2}>{value}</Text> : null}
    {onPress ? <Icon name="chevronright" size={15} color="#737373" /> : null}
  </Press>;
}

export function formatTime(sec?: number) {
  const n = Math.max(0, Math.floor(Number(sec) || 0));
  return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`;
}

export function useAsync<T>(loader: () => Promise<T>, deps: React.DependencyList, initial: T) {
  const [data, setData] = useState<T>(initial);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let dead = false;
    setLoading(true); setError('');
    loader().then(v => { if (!dead) setData(v); }).catch(e => { if (!dead) setError((e as Error)?.message || '加载失败'); })
      .finally(() => { if (!dead) setLoading(false); });
    return () => { dead = true; };
  }, [...deps, tick]); // eslint-disable-line react-hooks/exhaustive-deps
  return { data, setData, loading, error, reload: () => setTick(t => t + 1) };
}

const styles = StyleSheet.create({
  fill: { flex: 1, minHeight: 0 },
  page: { gap: 22 },
  press: { position: 'relative' },
});
