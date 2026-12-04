// @ts-nocheck
// [KAI 1201] HD 原生对齐 docker web —— hdnext 的 RN 原语垫片。
// 作用:在原生端把 hdnext 组件上的 data-nm2 属性解释成样式;样式源 = hdnext/style.ts 的 NM2_CSS(与桌面/网页同一份)。
// 生效范围:仅 Metro 打原生包时(metro.config.js resolver 只重定向 src/hdnext/ 下对 react-native 的引用);桌面 vite 构建不经过这里。
// 支持:flex/gap/padding/字号/圆角/边框/绝对定位/线性渐变/文字属性继承/主题变量/媒体查询;
//       CSS grid 按模板列折成 flex 行;:hover -> 遥控器焦点态;:before -> 指示条伪元素。
import React, { createContext, useContext } from 'react';
import * as RN from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { NM2_CSS } from '../hdnext/style';
import * as NMC from './nmcss';

// [HIG focus-and-selection 1205] TV/遥控焦点默认态:元素未定义 :focus 样式时给 tvOS 同款 1.045 缩放,
// 3m 观距下焦点一眼可辨;hdnext 源零改动,web/桌面构建不经过此垫片(对齐不破)。
const TV_FOCUS_DEFAULT = { transform: [{ scale: 1.045 }] };

// 显式转发 RN API，避免 `export *` 把真实 View/Text/Pressable 覆盖掉本地垫片实现。
export const Platform = RN.Platform;
export const Dimensions = RN.Dimensions;
export const PixelRatio = RN.PixelRatio;
export const StyleSheet = RN.StyleSheet;
export const NativeModules = RN.NativeModules;
export const findNodeHandle = RN.findNodeHandle;
export const useColorScheme = RN.useColorScheme;
export const useWindowDimensions = RN.useWindowDimensions;
export const Appearance = RN.Appearance;
export const Linking = RN.Linking;
export const BackHandler = RN.BackHandler;
export const Keyboard = RN.Keyboard;
export const Animated = RN.Animated;
export const Easing = RN.Easing;
export const I18nManager = RN.I18nManager;
export const DeviceEventEmitter = RN.DeviceEventEmitter;
export const ScrollView: React.ComponentType<any> = React.forwardRef((p: any, ref: any) => <RN.ScrollView ref={ref} {...p} focusable={false} />);
export const ActivityIndicator = RN.ActivityIndicator;
export const RefreshControl = RN.RefreshControl;
export const FlatList = RN.FlatList;
export const SectionList = RN.SectionList;
export const VirtualizedList = RN.VirtualizedList;
export const TouchableOpacity = RN.TouchableOpacity;
export type { ImageSourcePropType, StyleProp, ViewStyle, TextStyle, ImageStyle, ColorValue, DimensionValue } from 'react-native';

const K = 1 / (RN.PixelRatio.get() || 1);
const W = RN.Dimensions.get('window').width / K;
let E = NMC.build(NM2_CSS);
/**
 * [1204 车机] 追加样式层：车机 CSS 覆写（carcss.ts）。规则自带 [data-nm2="shell"][data-variant="car"] 祖先作用域，
 * HD/网页形态不命中，行为不变。须在首次渲染前调用（CarShell 模块加载时）。
 */
export function setNm2ExtraCss(css) { E = NMC.build(NM2_CSS + (css ? '\n' + css : '')); }
const ABS = { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 };
// K/w 可被 Nm2Viewport 覆写：车机画布是固定 720 高的逻辑画布（整体 transform 缩放），CSS px 直接等于画布 px，
// 媒体查询按内容容器宽计算，而不是按物理窗口宽（否则真车 density≠160 时字号与断点全错）。
const Ctx = createContext({ theme: 'dark', layout: null, anc: [], inh: { fontSize: 16, fontWeight: '400', color: '#ffffff' }, K: null, w: null });
const base = c => ({ theme: c.theme, layout: c.layout, anc: c.anc, K: c.K == null ? K : c.K, w: c.w == null ? W : c.w });
const kid = (c, name, ds, res) => ({ theme: c.theme, layout: c.layout, anc: [{ n: name, v: ds.variant, a: ds.active }].concat(c.anc).slice(0, 8), inh: Object.assign({}, c.inh, res.tx), K: c.K, w: c.w });
const without = (props, keys) => { const o = Object.assign({}, props); keys.forEach(k => { delete o[k]; }); return o; };
// 原生净化 1:图片 source —— 字符串 URL -> {uri};数字 uri -> 本地资源号;空 -> 不渲染(hdnext 按 web 习惯写,桌面不崩原生崩)
function cleanSource(src) {
  const one = s => {
    if (s == null || typeof s === 'number') return s;
    if (typeof s === 'string') return { uri: s };
    if (typeof s === 'object' && !Array.isArray(s)) {
      const u = s.uri;
      if (typeof u === 'number') return u;
      if (u == null || u === '') return undefined;
      return s;
    }
    return undefined;
  };
  return Array.isArray(src) ? src.map(one) : one(src);
}
// 原生净化 2:内联 style —— '12px' 字符串 -> 数值(×K);web 专属值/属性转成原生合法值
const RNW_ONLY = { cursor: 1, transition: 1, userSelect: 1, outline: 1, boxSizing: 1, WebkitLineClamp: 1, WebkitBoxOrient: 1, scrollbarWidth: 1, animation: 1, willChange: 1 };
const PXR = /^(-?[\d.]+)px$/;
function fixStyle(st, kk) {
  const scale = kk == null ? K : kk;
  if (st == null || typeof st !== 'object') return st;
  if (Array.isArray(st)) return st.map(x => fixStyle(x, scale));
  let o = null;
  const get = () => o || (o = Object.assign({}, st));
  Object.keys(st).forEach(k => {
    const v = st[k];
    if (typeof v === 'string') {
      const m = PXR.exec(v);
      if (m) get()[k] = Math.round(parseFloat(m[1]) * scale * 100) / 100;
      else if (k === 'position' && (v === 'fixed' || v === 'sticky')) get()[k] = 'absolute';
      else if ((k === 'alignItems' || k === 'alignSelf' || k === 'justifyContent') && v === 'start') get()[k] = 'flex-start';
      else if ((k === 'alignItems' || k === 'alignSelf' || k === 'justifyContent') && v === 'end') get()[k] = 'flex-end';
      else if (k === 'overflow' && v === 'auto') get()[k] = 'scroll';
    }
    if (RNW_ONLY[k]) delete get()[k];
  });
  return o || st;
}


function gcol(c) {
  if (typeof c !== 'string') return null;
  if (/^#[0-9a-f]{6}$/i.test(c)) return c;
  if (/^#[0-9a-f]{8}$/i.test(c)) return c.slice(0, 7);
  const m = /^rgba?\(([^)]+)\)$/.exec(c);
  if (m) {
    const p = m[1].split(',').map(function (x) { return parseFloat(x); });
    if (p.length >= 3 && p.slice(0, 3).every(function (n) { return !isNaN(n); })) {
      return '#' + p.slice(0, 3).map(function (n) { return ('0' + Math.max(0, Math.min(255, Math.round(n))).toString(16)).slice(-2); }).join('');
    }
  }
  return null;
}

function deco(res, pre) {
  const out = [];
  if (pre && Object.keys(pre.s).length) out.push(<RN.View key="pre" pointerEvents="none" style={[{ position: 'absolute' }, pre.s]} />);
  if (res.ex.grad) {
    const cs = (res.ex.grad.colors || []).map(gcol).filter(Boolean);
    if (cs.length >= 2) out.push(
      <RN.View key="grad" pointerEvents="none" style={ABS}>
        <LinearGradient colors={cs} start={res.ex.grad.start} end={res.ex.grad.end} style={ABS} />
      </RN.View>
    );
  }
  return out;
}
function cell(t, row) {
  if (!t) return null;
  if (t.w != null) return row ? { height: t.w, flexShrink: 0 } : { width: t.w, flexShrink: 0 };
  if (t.f != null) return row ? { flex: t.f, minHeight: t.min || 0 } : { flex: t.f, minWidth: t.min || 0 };
  return null;
}
// 单层网格:按模板列把子元素包进 flex 行;子元素多于列数则自动折行
function gridCells(res, children) {
  const list = res.ex.cols.list; const n = list.length; const kids = React.Children.toArray(children);
  const gap = res.s.gap != null ? res.s.gap : (res.s.columnGap != null ? res.s.columnGap : 0);
  const rowGap = res.s.rowGap != null ? res.s.rowGap : gap;
  const one = (k, i, key) => <RN.View key={key} style={cell(list[i]) || { flex: 1 }}>{k}</RN.View>;
  if (!n || list[0].auto) {
    return { multi: false, node: kids.map((k, i) => <RN.View key={i} style={{ flexGrow: 1, flexBasis: list[0] ? list[0].min : undefined, minWidth: list[0] ? list[0].min : undefined }}>{k}</RN.View>) };
  }
  if (kids.length > n) {
    const rowsOut = [];
    for (let i = 0, r = 0; i < kids.length; i += n, r++) {
      rowsOut.push(
        <RN.View key={'g' + r} style={{ flexDirection: 'row', gap, marginTop: r ? rowGap : 0, alignItems: res.s.alignItems }}>
          {kids.slice(i, i + n).map((k, ci) => one(k, ci, ci))}
        </RN.View>
      );
    }
    return { multi: true, node: rowsOut };
  }
  return { multi: false, node: kids.map((k, i) => one(k, Math.min(i, n - 1), i)) };
}
// 外壳网格(侧栏 | 顶栏/内容 + 跨全宽栏带如播放条 + 覆盖层)
function shellGrid(res, children, c) {
  const cols = res.ex.cols.list; const rows = (res.ex.rows && res.ex.rows.list) || [{ f: 1 }];
  const C = cols.length; const R = rows.length;
  const left = []; const flow = []; const top = []; const bottom = []; const over = [];
  let sawUnnamed = false;
  React.Children.toArray(children).forEach(k => {
    const kd = k && k.props && k.props.dataSet; const kn = kd && kd.nm2;
    const pl = kn ? E.placement(kn, { variant: kd.variant, active: kd.active }, base(c)) : null;
    const it = { k, pl, row: pl && pl.row ? pl.row : flow.length + 1 };
    if (!kn) {
      // 组件型子元素(如 <Playbar/>)没有 dataSet,查不到自身 grid 放置:
      // 首个无名子元素按底部栏带(外壳 JSX 恒为 sidebar/topbar/content/Playbar 次序),其余(PlayerView/ModalHost)按覆盖层
      if (!sawUnnamed) { sawUnnamed = true; it.pl = { col: 1, cs: C, row: R, rs: 1 }; it.row = R; bottom.push(it); }
      else over.push(it);
      return;
    }
    if (!pl) { over.push(it); return; }
    if (pl.cs >= C) { if (pl.rs < R) (pl.row <= 1 ? top : bottom).push(it); else over.push(it); return; }
    if (pl.col + pl.cs - 1 < C) left.push(it); else flow.push(it);
  });
  flow.sort((a, b) => a.row - b.row);
  // 格内子元素克隆加 flex:1 —— 让侧栏/顶栏/内容/播放条撑满各自格子(与 web 的 grid 轨道拉伸一致)
  const fill = k => React.cloneElement(k, { style: [{ flex: 1, minHeight: 0 }, (k && k.props && k.props.style) || null] });
  const band = (it, i) => <RN.View key={'b' + i} style={cell(rows[(it.pl.row || R) - 1], true) || { flexShrink: 0 }}>{fill(it.k)}</RN.View>;
  const mid = (
    <RN.View key="mid" style={{ flexDirection: 'row', flex: 1, minHeight: 0, minWidth: 0 }}>
      {left.map((it, i) => <RN.View key={'l' + i} style={cell(cols[it.pl.col - 1]) || { flexShrink: 0 }}>{fill(it.k)}</RN.View>)}
      <RN.View style={{ flex: 1, minWidth: 0, minHeight: 0 }}>
        {flow.map((it, i) => <RN.View key={'r' + i} style={cell(rows[(it.pl.row || i + 1) - 1], true) || { flex: 1 }}>{fill(it.k)}</RN.View>)}
      </RN.View>
    </RN.View>
  );
  return [
    <RN.View key="col" style={{ flex: 1, flexDirection: 'column', minWidth: 0, minHeight: 0 }}>{top.map(band)}{mid}{bottom.map(band)}</RN.View>,
    over.map((it, i) => (
      <RN.View key={'o' + i} style={Object.assign({}, ABS, { zIndex: 60 })}>
        {React.cloneElement(it.k, { style: [{ flex: 1 }, it.k.props && it.k.props.style] })}
      </RN.View>
    )),
  ];
}
function body(name, ds, me, ctx, res, children) {
  const s = res.v; const isGrid = !!res.ex.grid && !!res.ex.cols;
  let st = s; let inner = children; let calc = null;
  if (name === 'shell' && me.layout !== 'plain' && isGrid && !res.ex.cols.auto) {
    st = Object.assign({}, s, { flexDirection: 'row' }); inner = shellGrid(res, children, me);
  } else if (isGrid && !res.ex.cols.auto) {
    const g = gridCells(res, children); st = Object.assign({}, s, { flexDirection: 'row' }); if (g.multi) delete st.gap; inner = g.node;
  } else if (isGrid) {
    st = Object.assign({}, s, { flexDirection: 'row', flexWrap: 'wrap' }); inner = gridCells(res, children).node;
  }
  if (res.ex.calcB) { calc = Object.assign({}, st); delete calc.height; calc.flex = 1; st = Object.assign({}, st, { height: '100%', overflow: 'hidden', paddingBottom: res.ex.calcB * K }); }
  return { st, inner, calc, next: kid(me, name, ds, res) };
}

export const View: React.ComponentType<any> = React.forwardRef(function NmView(props, ref) {
  const ctx = useContext(Ctx);
  const ds = props.dataSet; const name = ds && ds.nm2;
  const rest = without(props, ['dataSet', 'style', 'children']);
  if (!name) return <RN.View ref={ref} {...rest} style={fixStyle(props.style, ctx.K)}>{props.children}</RN.View>;
  const me = name === 'shell' ? Object.assign({}, ctx, { theme: ds.theme || 'dark', layout: ds.layout || null }) : ctx;
  const el = { variant: ds.variant, active: ds.active };
  const res = E.style(name, el, base(me)); const pre = E.style(name, el, base(me), 'before');
  const b = body(name, ds, me, ctx, res, props.children);
  const s = res.ex.ctr ? res.s2 : res.v;
  let node = (
    <RN.View ref={ref} {...rest} style={[b.st, fixStyle(props.style, ctx.K)]}>
      {deco(res, pre)}
      <Ctx.Provider value={b.next}>{b.inner}</Ctx.Provider>
    </RN.View>
  );
  if (b.calc) {
    node = (
      <RN.View ref={ref} {...rest} style={[b.st, fixStyle(props.style, ctx.K)]}>
        {deco(res, pre)}
        <Ctx.Provider value={b.next}><RN.View style={b.calc}>{b.inner}</RN.View></Ctx.Provider>
      </RN.View>
    );
  }
  if (res.ex.ctr) {
    const o = { position: 'absolute', left: 0, right: 0, flexDirection: 'column', alignItems: 'center' };
    if (s.top != null) o.top = s.top; if (s.bottom != null) o.bottom = s.bottom;
    node = <RN.View pointerEvents="box-none" style={o}>{node}</RN.View>;
  }
  return node;
});

export const Text: React.ComponentType<any> = React.forwardRef(function NmText(props, ref) {
  const ctx = useContext(Ctx);
  const ds = props.dataSet; const name = ds && ds.nm2;
  const rest = without(props, ['dataSet', 'style', 'numberOfLines', 'children']);
  const res = name ? E.style(name, { variant: ds.variant, active: ds.active }, base(ctx)) : null;
  const t = E.textStyle(ctx.inh, res, ctx.K == null ? K : ctx.K);
  const nol = props.numberOfLines != null ? props.numberOfLines : (res && res.ex.nowrap ? 1 : undefined);
  return (
    <RN.Text ref={ref} {...rest} numberOfLines={nol} style={[res ? res.s : null, t.st, fixStyle(props.style, ctx.K)]}>
      <Ctx.Provider value={{ theme: ctx.theme, layout: ctx.layout, anc: ctx.anc, inh: t.m }}>{props.children}</Ctx.Provider>
    </RN.Text>
  );
});

export const Pressable: React.ComponentType<any> = React.forwardRef(function NmPress(props, ref) {
  const ctx = useContext(Ctx);
  const ds = props.dataSet; const name = ds && ds.nm2;
  const rest = without(props, ['dataSet', 'style', 'children']);
  if (!name || typeof props.children === 'function') {
    return <RN.Pressable ref={ref} {...rest} style={fixStyle(props.style, ctx.K)}>{props.children}</RN.Pressable>;
  }
  const el = { variant: ds.variant, active: ds.active };
  const res = E.style(name, el, base(ctx)); const pre = E.style(name, el, base(ctx), 'before');
  const hov = E.style(name, el, base(ctx), 'hover'); const act = E.style(name, el, base(ctx), 'active');
  const foc = E.style(name, el, base(ctx), 'focus'); const fvis = E.style(name, el, base(ctx), 'focus-visible');
  const b = body(name, ds, ctx, ctx, res, props.children);
  const st = res.ex.ctr ? Object.assign({}, res.s2, { flexDirection: 'row' }) : b.st;
  const inner = res.ex.ctr ? props.children : b.inner;
  return (
    <RN.Pressable ref={ref} {...rest}
      style={state => [st, (state.hovered || state.focused) && hov.v, state.pressed && act.v, state.focused && foc.v, state.focused && fvis.v, state.focused && !foc.v && !fvis.v && TV_FOCUS_DEFAULT, typeof props.style === 'function' ? props.style(state) : fixStyle(props.style, ctx.K)]}>
      {deco(res, pre)}
      <Ctx.Provider value={b.next}>{inner}</Ctx.Provider>
    </RN.Pressable>
  );
});

export const Image: React.ComponentType<any> = React.forwardRef(function NmImage(props, ref) {
  const ctx = useContext(Ctx);
  const ds = props.dataSet; const name = ds && ds.nm2;
  const rest = without(props, ['dataSet', 'style', 'resizeMode', 'source']);
  const own = name ? E.style(name, { variant: ds.variant, active: ds.active }, base(ctx)) : null;
  const anc = E.style('@img', {}, base(ctx));
  const fit = (own && own.ex.fit) || (anc && anc.ex.fit) || props.resizeMode || 'cover';
  return <RN.Image ref={ref} {...rest} source={cleanSource(props.source)} resizeMode={fit} style={[anc.s, own ? own.v : null, fixStyle(props.style, ctx.K)]} />;
});

export const TextInput: React.ComponentType<any> = React.forwardRef(function NmInput(props, ref) {
  const ctx = useContext(Ctx);
  const ds = props.dataSet; const name = ds && ds.nm2;
  const rest = without(props, ['dataSet', 'style']);
  const own = name ? E.style(name, { variant: ds.variant, active: ds.active }, base(ctx)) : null;
  const anc = E.style('@input', {}, base(ctx));
  const t = E.textStyle(ctx.inh, own || anc, ctx.K == null ? K : ctx.K);
  return <RN.TextInput ref={ref} {...rest} style={[anc.s, own ? own.s : null, t.st, fixStyle(props.style, ctx.K)]} />;
});

/**
 * [1204 车机] 视口/缩放上下文：w = 媒体查询用的 CSS 视口宽（车机传内容容器宽），k = CSS px -> 画布 px（车机恒 1）。
 * 不传时沿用模块默认（物理窗口宽 / 1/PixelRatio），HD 行为完全不变。
 */
export function Nm2Viewport({ w, k = 1, theme = 'dark', children }) {
  const v = React.useMemo(() => ({ theme, layout: null, anc: [], inh: { fontSize: 16, fontWeight: '400', color: '#ffffff' }, K: k, w }), [w, k, theme]);
  return <Ctx.Provider value={v}>{children}</Ctx.Provider>;
}
