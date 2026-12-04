'use strict';
// [KAI 1201] HD 原生对齐 docker web:把 hdnext 的 NM2_CSS(桌面/网页唯一样式源)在原生端解释成 RN 样式。纯 JS、零依赖。
// 单位:CSS px(1920x1080 CSS 视口 = 电视物理像素) -> dp = css x K,K = 160/densityDpi = 1/PixelRatio -> 物理像素与 web 1:1。
// 用法:const E = build(cssText); E.style(name, {variant, active}, ctx, state?) -> { s: 样式对象, list: [s], ex: 附加信息, tx: 可继承文字属性(css px) }
//       E.textStyle(inherited, res, K) -> { st: 文字样式, m: 合并后的可继承属性 }; E.placement(name, el, ctx) -> 网格定位

function strip(v) { return String(v).replace(/\s*!important\s*$/, '').trim(); }
function cam(p) { return p.replace(/-([a-z])/g, function (_, c) { return c.toUpperCase(); }); }
function px(v) { const m = /^(-?[\d.]+)px$/.exec(v); return m ? parseFloat(m[1]) : (v === '0' ? 0 : null); }
function len(v, K) {
  if (v === 'auto') return 'auto';
  const n = px(v);
  if (n != null) return Math.round(n * K * 100) / 100;
  if (/^-?[\d.]+$/.test(v)) return Math.round(parseFloat(v) * K * 100) / 100;
  if (/%$/.test(v)) return v;
  return null;
}
function col(v) {
  v = String(v).trim();
  if (v === 'white') return '#ffffff';
  if (v === 'black') return '#000000';
  if (v === 'transparent') return 'transparent';
  if (v === 'currentColor' || v === 'inherit') return null;
  if (/^#[0-9a-f]+$/i.test(v)) {
    if (v.length === 4) return '#' + v[1] + v[1] + v[2] + v[2] + v[3] + v[3];
    if (v.length === 5) return '#' + v[1] + v[1] + v[2] + v[2] + v[3] + v[3] + v[4] + v[4];
    return v;
  }
  if (/^rgba?\(/.test(v)) return v.replace(/\s+/g, '');
  return null;
}
function fw(v) {
  const m = /^(\d{3})$/.exec(v);
  if (m) return String(Math.min(900, Math.max(100, Math.round(parseInt(m[1], 10) / 100) * 100)));
  return ({ normal: '400', bold: '700', lighter: '300', bolder: '700' })[v] || null;
}
function sides(v, K) {
  const p = v.split(/\s+/).map(function (x) { return len(x, K); });
  return { Top: p[0], Right: p[1] != null ? p[1] : p[0], Bottom: p[2] != null ? p[2] : p[0], Left: p[3] != null ? p[3] : (p[1] != null ? p[1] : p[0]) };
}
function flex(v, K, s) {
  const t = v.split(/\s+/);
  if (t[0] === 'none' || t[0] === 'initial') { s.flexGrow = 0; s.flexShrink = t[0] === 'none' ? 0 : 1; s.flexBasis = 'auto'; return; }
  if (t[0] === 'auto') { s.flexGrow = 1; s.flexShrink = 1; s.flexBasis = 'auto'; return; }
  const g = parseFloat(t[0]); if (isNaN(g)) return;
  s.flexGrow = g; s.flexShrink = t[1] != null ? parseFloat(t[1]) : 1; s.flexBasis = 0;
  if (t[2] != null) { const b = len(t[2], K); s.flexBasis = b != null ? b : 'auto'; }
}
function tf(v, K, s) {
  const out = []; let bad = false; let m;
  const re = /(scaleX|scaleY|scale|rotateX|rotateY|rotate|translate3d|translateX|translateY|translate|skewX|skewY)\(([^)]*)\)/g;
  const n = function (x) { const p = px(x); return p != null ? Math.round(p * K * 100) / 100 : null; };
  while ((m = re.exec(v))) {
    const f = m[1]; const a = m[2].split(/\s*,\s*/);
    if (f === 'scale') out.push({ scale: parseFloat(a[0]) });
    else if (f === 'scaleX') out.push({ scaleX: parseFloat(a[0]) });
    else if (f === 'scaleY') out.push({ scaleY: parseFloat(a[0]) });
    else if (f === 'rotate') out.push({ rotate: a[0] });
    else if (f === 'translate' || f === 'translate3d') { const x = n(a[0]), y = n(a[1]); if (x == null || y == null) bad = true; else out.push({ translateX: x }, { translateY: y }); }
    else if (f === 'translateX') { const x = n(a[0]); if (x == null) bad = true; else out.push({ translateX: x }); }
    else if (f === 'translateY') { const y = n(a[0]); if (y == null) bad = true; else out.push({ translateY: y }); }
  }
  if (out.length && !bad) s.transform = out;
}
function shadow(v, K, s) {
  const m = /^(-?[\d.]+)px (-?[\d.]+)px ([\d.]+)px(?: (-?[\d.]+)px)? (.+)$/.exec(v); if (!m) return;
  const c = col(m[5]); if (!c) return;
  let op = 1; const am = /rgba\(([^)]*)\)/.exec(m[5]); if (am) op = parseFloat(am[1].split(',')[3]);
  s.shadowColor = c; if (op < 1) s.shadowOpacity = op;
  s.shadowOffset = { width: parseFloat(m[1]) * K, height: parseFloat(m[2]) * K };
  s.shadowRadius = (parseFloat(m[3]) * K) / 2;
  if (op > 0) s.elevation = Math.max(1, Math.round((parseFloat(m[3]) * K) / 6));
}
function grad(v) {
  const body = v.slice('linear-gradient('.length, v.length - 1);
  const parts = []; let cur = ''; let d = 0;
  for (let i = 0; i < body.length; i++) { const ch = body[i]; if (ch === '(') d++; else if (ch === ')') d--; if (ch === ',' && d === 0) { parts.push(cur.trim()); cur = ''; } else cur += ch; }
  if (cur.trim()) parts.push(cur.trim());
  let ang = 180; const stops = [];
  parts.forEach(function (p, i) {
    if (i === 0 && /deg$/.test(p)) { ang = parseFloat(p) % 360; return; }
    const m = /^(.+?)\s+([\d.]+)%$/.exec(p) || /^(.+?)\s+([\d.]+)px$/.exec(p);
    if (m) stops.push({ c: col(m[1]), at: parseFloat(m[2]) / 100 }); else stops.push({ c: col(p), at: null });
  });
  const colors = stops.map(function (x) { return x.c; }).filter(Boolean); if (colors.length < 2) return null;
  const loc = stops.every(function (x) { return x.at != null; }) ? stops.map(function (x) { return x.at; }) : undefined;
  const r = Math.PI * ang / 180; const dx = Math.sin(r), dy = -Math.cos(r); const h = (Math.abs(dx) + Math.abs(dy)) / 2;
  return { colors: colors, loc: loc, start: { x: 0.5 - dx * h, y: 0.5 - dy * h }, end: { x: 0.5 + dx * h, y: 0.5 + dy * h } };
}
function track(t, K) {
  let m;
  if ((m = /^minmax\(([\d.]+)(?:px)?,\s*([\d.]+)fr\)$/.exec(t))) return { f: parseFloat(m[2]), min: parseFloat(m[1]) * K };
  if ((m = /^minmax\(([\d.]+)px,\s*([\d.]+)px\)$/.exec(t))) return { w: parseFloat(m[2]) * K };
  if ((m = /^([\d.]+)fr$/.exec(t))) return { f: parseFloat(m[1]) };
  const w = px(t); if (w != null) return { w: w * K };
  return { auto: true };
}
function tracks(v, K) {
  const list = []; let auto = false; let m;
  v.split(/\s+(?![^(]*\))/).forEach(function (t) {
    if ((m = /^repeat\((auto-fill|auto-fit),(.+)\)$/.exec(t))) { auto = true; const mm = /^minmax\(([\d.]+)px,.+\)$/.exec(m[2]); list.push({ auto: true, min: mm ? parseFloat(mm[1]) * K : 0 }); return; }
    if ((m = /^repeat\((\d+),(.+)\)$/.exec(t))) { for (let i = 0; i < parseInt(m[1], 10); i++) list.push(track(m[2], K)); return; }
    list.push(track(t, K));
  });
  return { list: list, auto: auto };
}

function parseCss(text) {
  const rules = []; const n = text.length;
  function blockEnd(j) { let d = 1, k = j + 1; while (k < n && d > 0) { const c = text[k]; if (c === '{') d++; else if (c === '}') d--; k++; } return k; }
  function decls(body) {
    const out = []; let cur = ''; let d = 0;
    for (let i = 0; i < body.length; i++) { const ch = body[i]; if (ch === '(') d++; else if (ch === ')') d--; if (ch === ';' && d === 0) { if (cur.trim()) out.push(cur.trim()); cur = ''; } else cur += ch; }
    if (cur.trim()) out.push(cur.trim());
    return out.map(function (x) { const c = x.indexOf(':'); return c > 0 ? [x.slice(0, c).trim(), x.slice(c + 1).trim()] : null; }).filter(Boolean);
  }
  function walk(a, b, media) {
    let i = a;
    while (i < b) {
      const c = text[i];
      if (c === ' ' || c === '\n' || c === '\t' || c === '\r') { i++; continue; }
      const j = text.indexOf('{', i); const k = blockEnd(j);
      if (c === '@') { if (text.substr(i, 6) === '@media') walk(j + 1, k - 1, text.slice(i + 6, j).trim()); i = k; continue; }
      rules.push({ media: media, sel: text.slice(i, j).trim(), decls: decls(text.slice(j + 1, k - 1)) }); i = k;
    }
  }
  walk(0, n, null);
  return rules;
}
function compound(p) {
  const o = { name: null, variant: null, active: null, theme: null, layout: null, pseudo: null, el: null, bad: false };
  (p.match(/\[[^\]]*\]/g) || []).forEach(function (a) {
    const m = /^\[([a-z0-9-]+)="([^"]*)"\]$/.exec(a); if (!m) { o.bad = true; return; }
    const k = m[1], v = m[2];
    if (k === 'data-nm2') o.name = v; else if (k === 'data-variant') o.variant = v; else if (k === 'data-active') o.active = v; else if (k === 'data-theme') o.theme = v; else if (k === 'data-layout') o.layout = v; else o.bad = true;
  });
  const pm = /:([a-z-]+)(\([^)]*\))?/.exec(p);
  if (pm) { o.pseudo = pm[1]; if (pm[2] || ['hover', 'before', 'after', 'focus', 'focus-visible', 'active'].indexOf(pm[1]) < 0) o.bad = true; }
  const rest = p.replace(/\[[^\]]*\]/g, '').replace(/:[a-z-]+(\([^)]*\))?/g, '').trim();
  if (rest && !/^[a-z]+$/.test(rest)) o.bad = true;
  o.el = rest && rest !== '*' ? rest : null;
  return o;
}
function parseMedia(m) {
  if (!m) return null;
  const min = /min-width:\s*(\d+)px/.exec(m); const max = /max-width:\s*(\d+)px/.exec(m);
  return { min: min ? parseInt(min[1], 10) : 0, max: max ? parseInt(max[1], 10) : 1e9 };
}

const DROP = {
  cursor: 1, transition: 1, animation: 1, 'user-select': 1, 'scroll-behavior': 1, 'box-sizing': 1, outline: 1, 'outline-offset': 1,
  isolation: 1, content: 1, 'backdrop-filter': 1, filter: 1, 'mask-image': 1, '-webkit-mask-image': 1, 'font-variant-numeric': 1,
  'font-family': 1, 'text-overflow': 1, 'justify-self': 1, willChange: 1, 'transform-origin': 1, 'border-style': 1, 'list-style': 1, 'grid-column': 1, 'grid-row': 1,
};

function build(cssText) {
  const rules = parseCss(cssText);
  const IDX = {}; const VARS = { dark: {}, light: {}, black: {} }; const unknown = {};
  rules.forEach(function (r) {
    const cs = compound(r.sel);
    if (cs.name === 'shell' && !cs.pseudo && !cs.el && !cs.bad) {
      const th = cs.theme && VARS[cs.theme] ? cs.theme : 'dark';
      r.decls.forEach(function (d) { if (d[0].charAt(0) === '-') VARS[th][d[0]] = strip(d[1]); });
    }
  });
  function rv(v, th, d) {
    d = d || 0;
    return String(v).replace(/var\((--[a-z0-9-]+)\)/g, function (m, n) {
      const x = (VARS[th] && VARS[th][n]) || VARS.dark[n] || '';
      return x && d < 5 ? rv(x, th, d + 1) : x;
    });
  }
  rules.forEach(function (r, order) {
    const media = parseMedia(r.media);
    r.sel.split(',').forEach(function (one) {
      const parts = one.trim().split(/\s+(?![^(]*\))/);
      const comps = parts.map(compound);
      const t = comps[comps.length - 1]; const a = comps.length > 1 ? comps[comps.length - 2] : null;
      let th = null, ly = null;
      comps.forEach(function (x) { if (x.theme) th = x.theme; if (x.layout) ly = x.layout; });
      if (t.bad || comps.some(function (x) { return x.bad; }) || (a && (!a.name || a.pseudo))) return;
      // 祖先链：紧邻祖先必须带 data-nm2（保持既有约束），更外层的命名祖先一并参与匹配（车机 CSS 需要 shell[car] > modal > row）
      const ancList = comps.slice(0, -1).filter(function (x) { return x.name && !x.pseudo; })
        .map(function (x) { return { n: x.name, v: x.variant, a: x.active, t: x.theme, l: x.layout }; });
      const target = t.name || (t.el === 'img' ? '@img' : t.el === 'input' ? '@input' : null);
      if (!target) return;
      (IDX[target] = IDX[target] || []).push({
        o: order, pseudo: t.pseudo, f: { v: t.variant, a: t.active, t: th || t.theme, l: ly || t.layout },
        ancs: ancList.length ? ancList : null, decls: r.decls, media: media,
      });
    });
  });

  function decl(p, v, K, s, ex, tx) {
    let m; let n;
    if (p.charAt(0) === '-') return;
    switch (p) {
      case 'color': { const c = col(v); if (c) { s.color = c; tx.color = c; } break; }
      case 'background': case 'background-color':
        if (/gradient\(/.test(v)) {
          if (v.indexOf('linear-gradient') === 0) { const g = grad(v); if (g) ex.grad = g; }
          else { const c0 = col((/(#[0-9a-f]{3,8}|rgba?\([^)]*\))/i.exec(v) || [])[1] || ''); if (c0) s.backgroundColor = c0; }
        } else { const c = col(v); if (c) s.backgroundColor = c; }
        break;
      case 'font-size': n = px(v); if (n != null) { tx.fontSize = n; s.fontSize = n * K; } break;
      case 'font-weight': { const w = fw(v); if (w) { tx.fontWeight = w; s.fontWeight = w; } break; }
      case 'line-height': if (/^-?[\d.]+$/.test(v)) tx.lh = parseFloat(v); else { n = px(v); if (n != null) { tx.lineHeight = n; s.lineHeight = n * K; } } break;
      case 'letter-spacing': if (/em$/.test(v)) tx.lsr = parseFloat(v); else { n = px(v); if (n != null) { tx.ls = n; s.letterSpacing = n * K; } } break;
      case 'text-align': s.textAlign = tx.textAlign = (v === 'start' ? 'left' : v === 'end' ? 'right' : v); break;
      case 'text-transform': s.textTransform = tx.textTransform = v; break;
      case 'white-space': if (/nowrap/.test(v)) ex.nowrap = true; break;
      case 'text-shadow': { const t = /^(-?[\d.]+)px (-?[\d.]+)px ([\d.]+)px (.+)$/.exec(v); if (t) { const c = col(t[4]); if (c) { tx.tsc = c; tx.tso = [parseFloat(t[1]), parseFloat(t[2])]; tx.tsr = parseFloat(t[3]); } } break; }
      case 'display': if (v === 'none') s.display = 'none'; else if (v === 'grid') ex.grid = true; else if (v === 'flex') ex.grid = false; break;
      case 'flex-direction': case 'flex-wrap': case 'align-items': case 'align-self': case 'justify-content': if (v !== 'normal') s[cam(p)] = v; break;
      case 'gap': case 'row-gap': case 'column-gap': n = len(v, K); if (n != null) s[cam(p)] = n; break;
      case 'flex': flex(v, K, s); break;
      case 'width': case 'height': case 'min-width': case 'min-height': case 'max-width': case 'max-height':
        if (p === 'height' && (m = /^calc\(100% - ([\d.]+)px\)$/.exec(v))) { s.height = '100%'; ex.calcB = parseFloat(m[1]); break; }
        n = len(v, K); if (n != null) s[cam(p)] = n; break;
      case 'padding': case 'margin': { const o = sides(v, K); const pre = p === 'padding' ? 'padding' : 'margin'; for (const k in o) if (o[k] != null) s[pre + k] = o[k]; break; }
      case 'transform': if (/translateX\(-50%\)|translate\(-50%,/.test(v)) ex.txPct = -0.5; tf(v, K, s); break;
      case 'box-shadow': shadow(v, K, s); break;
      case 'aspect-ratio': { const t = /^([\d.]+)(?:\s*\/\s*([\d.]+))?$/.exec(v); if (t) s.aspectRatio = parseFloat(t[1]) / (t[2] ? parseFloat(t[2]) : 1); break; }
      case 'position': s.position = (v === 'static') ? 'relative' : v; if (v === 'fixed') ex.fixed = true; break;
      case 'top': case 'left': case 'right': case 'bottom': n = len(v, K); if (n != null) s[p] = n; if (p === 'left' && n === '50%') ex.left50 = true; break;
      case 'inset': { const o = sides(v, K); for (const k in o) if (o[k] != null) s[k.toLowerCase()] = o[k]; break; }
      case 'overflow': case 'overflow-x': case 'overflow-y': if (p === 'overflow') s.overflow = (v === 'auto' || v === 'scroll') ? 'scroll' : v; break;
      case 'z-index': n = parseInt(v, 10); if (!isNaN(n)) s.zIndex = n; break;
      case 'opacity': s.opacity = parseFloat(v); break;
      case 'object-fit': ex.fit = (v === 'contain' || v === 'fill') ? v : 'cover'; break;
      case 'pointer-events': s.pointerEvents = v; break;
      case 'grid-template-columns': ex.cols = tracks(v, K); break;
      case 'grid-template-rows': ex.rows = tracks(v, K); break;
      default:
        if (DROP[p]) break;
        if (/^(padding|margin)-(top|right|bottom|left)$/.test(p)) { n = len(v, K); if (n != null) s[cam(p)] = n; break; }
        if (p === 'border' || /^border-(top|right|bottom|left)$/.test(p)) {
          const side = p === 'border' ? '' : '-' + p.split('-')[1];
          if (v === '0' || v === 'none') { s[cam('border' + side + '-width')] = 0; break; }
          const t = /^([\d.]+)px\s+(?:[a-z]+\s+)?(.+)$/.exec(v); if (!t) break;
          const c = col(t[2]) || '#000';
          if (!side) { s.borderWidth = parseFloat(t[1]) * K; s.borderColor = c; s.borderStyle = 'solid'; }
          else { s[cam('border' + side + '-width')] = parseFloat(t[1]) * K; s[cam('border' + side + '-color')] = c; s[cam('border' + side + '-style')] = 'solid'; }
          break;
        }
        if (/^border(-(top|right|bottom|left))?-color$/.test(p)) { const c = col(v); if (c) s[cam(p)] = c; break; }
        if (p === 'border-radius') {
          const t = v.split(/\s*\/\s*/)[0].split(/\s+/).map(function (x) { return len(x, K); });
          if (t.length === 1 && t[0] != null) { s.borderRadius = /%$/.test(String(t[0])) ? 999 : t[0]; break; }
          if (t.length >= 2 && t.every(function (x) { return x != null && !/%$/.test(String(x)); })) {
            s.borderTopLeftRadius = t[0]; s.borderTopRightRadius = t[1] != null ? t[1] : t[0]; s.borderBottomRightRadius = t[2] != null ? t[2] : t[0]; s.borderBottomLeftRadius = t[3] != null ? t[3] : (t[1] != null ? t[1] : t[0]);
          }
          break;
        }
        if (p === 'border-top' || p === 'border-bottom') break;
        unknown[p] = (unknown[p] || 0) + 1;
    }
    if (ex.left50 && ex.txPct === -0.5) ex.ctr = true;
  }

  const PS = { hover: 1, focus: 1, 'focus-visible': 1, active: 1, before: 1, after: 1 };
  function fOk(f, e, c) {
    return (!f.v || f.v === e.variant) && (f.a == null || f.a === e.active) && (!f.t || f.t === c.theme) && (!f.l || f.l === c.layout);
  }
  function ancOk(anc, c) {
    const an = c.anc || [];
    for (let j = 0; j < an.length; j++) {
      const x = an[j];
      if (x.n === anc.n && (!anc.v || anc.v === x.v) && (anc.a == null || anc.a === x.a) && (!anc.t || anc.t === c.theme) && (!anc.l || anc.l === c.layout)) return true;
    }
    return false;
  }
  const cache = new Map();
  function style(target, el, c, state) {
    el = el || {}; c = c || {};
    const ancKey = (c.anc || []).slice(0, 5).map(function (a) { return a.n + '.' + (a.v || '') + '.' + (a.a == null ? '' : a.a); }).join('>');
    const key = [target, el.variant || '', el.active == null ? '' : el.active, c.theme, c.layout || '', state || '', c.w, c.K, ancKey].join('|');
    const hit = cache.get(key); if (hit) return hit;
    const res = { s: {}, ex: {}, tx: {}, list: [] }; const arr = IDX[target] || [];
    for (let i = 0; i < arr.length; i++) {
      const r = arr[i];
      if (r.media && !(c.w >= r.media.min && c.w <= r.media.max)) continue;
      if (state ? r.pseudo !== state : (r.pseudo && PS[r.pseudo])) continue;
      if (!fOk(r.f, el, c)) continue;
      if (r.ancs && !r.ancs.every(function (x) { return ancOk(x, c); })) continue;
      for (let j = 0; j < r.decls.length; j++) { const v = strip(rv(r.decls[j][1], c.theme)); if (v) decl(r.decls[j][0], v, c.K, res.s, res.ex, res.tx); }
    }
    const tk = ['color', 'fontSize', 'fontWeight', 'lineHeight', 'letterSpacing', 'textAlign', 'textTransform'];
    res.v = res.s;
    if (tk.some(function (k) { return k in res.s; })) { res.v = {}; Object.keys(res.s).forEach(function (k) { if (tk.indexOf(k) < 0) res.v[k] = res.s[k]; }); }
    if (res.ex.ctr) { res.s2 = Object.assign({}, res.v); delete res.s2.left; delete res.s2.right; delete res.s2.transform; }
    if (Object.keys(res.s).length) res.list = [res.s];
    if (cache.size > 4000) cache.clear();
    cache.set(key, res);
    return res;
  }
  function textStyle(inh, own, K) {
    const m = Object.assign({}, inh, own ? own.tx : null); const st = {};
    if (m.color) st.color = m.color;
    if (m.fontSize != null) st.fontSize = m.fontSize * K;
    if (m.fontWeight) st.fontWeight = m.fontWeight;
    if (m.lh != null && m.fontSize != null) st.lineHeight = Math.round(m.lh * m.fontSize * K * 100) / 100;
    else if (m.lineHeight != null) st.lineHeight = m.lineHeight * K;
    if (m.ls != null) st.letterSpacing = m.ls * K; else if (m.lsr != null && m.fontSize != null) st.letterSpacing = m.lsr * m.fontSize * K;
    if (m.textAlign) st.textAlign = m.textAlign;
    if (m.textTransform) st.textTransform = m.textTransform;
    if (m.tsc) { st.textShadowColor = m.tsc; st.textShadowOffset = { width: m.tso[0] * K, height: m.tso[1] * K }; st.textShadowRadius = m.tsr * K; }
    return { st: st, m: m };
  }
  function placement(name, el, c) {
    const arr = IDX[name] || []; let col = 0, cs = 1, row = 0, rs = 1;
    for (let i = 0; i < arr.length; i++) {
      const r = arr[i];
      if (r.pseudo || r.ancs || (r.media && !(c.w >= r.media.min && c.w <= r.media.max)) || !fOk(r.f, el || {}, c)) continue;
      for (let j = 0; j < r.decls.length; j++) {
        const d = r.decls[j]; const t = d[1].replace(/\s+/g, '');
        let m;
        if (d[0] === 'grid-column' && (m = /^(\d+)(?:\/(\d+))?$/.exec(t))) { col = parseInt(m[1], 10); cs = m[2] ? parseInt(m[2], 10) - col : 1; }
        if (d[0] === 'grid-row' && (m = /^(\d+)(?:\/(\d+))?$/.exec(t))) { row = parseInt(m[1], 10); rs = m[2] ? parseInt(m[2], 10) - row : 1; }
      }
    }
    return col || row ? { col: col, cs: cs, row: row, rs: rs } : null;
  }
  return { style: style, textStyle: textStyle, placement: placement, unknown: unknown, vars: VARS, rules: rules.length, targets: Object.keys(IDX).length };
}

exports.build = build;
exports.parseCss = parseCss;
