// HD 探索页 —— 桌面版 DiscoverScreen 结构:五源 pill + 搜索框 + 序号结果行
import React, { useEffect, useRef, useState } from 'react';
import { FocusBridge } from './HDMain';
import { View, Text, StyleSheet, ScrollView, TextInput, Image } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '../theme/Icon';
import { subSearchSeed, takeSearchSeed } from '../state/searchSeed'; // [老板 1110] 播放页点歌手种词直达
import { C, H  } from './hdtokens';
import { HDTouch } from './HDTouch';
import { HDGrid } from './HDGrid';
import { HDSongRow } from './HDSongRow';
import { usePlayer } from '../state/PlayerProvider';
import { useApp } from '../state/AppState';
import { songMenu } from './hdmenubuilders';
import { lxapi } from '../services/lxapi';
import { createMMKV } from 'react-native-mmkv';
import type { SongItem } from '../services/server';
import { api } from '../services/server';
import { hdNav } from './hdnav';
import { T,  FS, FW, SP } from '../theme/tokens';
import { Platform } from 'react-native';
const IS_WEB = Platform.OS === 'web';

const SOURCES: { id: SearchSrc; label: string }[] = [
  { id: 'kw', label: '酷我' },
  { id: 'kg', label: '酷狗' },
  { id: 'wy', label: '网易' },
  { id: 'tx', label: 'QQ音乐' },
  { id: 'mg', label: '咪咕' },
];
type SearchSrc = 'kw' | 'kg' | 'wy' | 'tx' | 'mg';

// 空闲态:热门歌手(头像真照片缓存 MMKV,兜底首字)
const HOT_ARTISTS = [
  { n: '周杰伦', c: '#7C4DFF' }, { n: '林俊杰', c: '#3F8CFF' }, { n: '邓紫棋', c: '#FF5A76' },
  { n: '陈奕迅', c: '#0FA3A3' }, { n: '薛之谦', c: '#FF8A3D' }, { n: 'Taylor Swift', c: '#8E44AD' },
];
const artistImgKv = createMMKV({ id: 'nextmusic-hd-artist-img' });
const searchHistKv = createMMKV({ id: 'nextmusic-hd-search-history' });

const HOT_WORDS = ['晴天', '后来', '海阔天空', '孤勇者', '起风了', '稻香', '红日', '月半小夜曲', '泡沫', '岁月神偷'];
// 排行序号三色循环(对齐 screens.css:93-95 默认紫/偶数粉/三倍数绿)
const TREND_COLORS = ['#ab98df', '#d795b0', '#9fc8b1'];

export function HDSearch() {
  // lx139:热门歌手真照片头像——搜每位歌手取首曲封面缓存 MMKV
  const [artistImgs, setArtistImgs] = useState<Record<string, string>>(() => {
    try { return JSON.parse(artistImgKv.getString('m') || '{}'); } catch { return {}; }
  });
  useEffect(() => {
    let dead = false;
    (async () => {
      const m = { ...artistImgs };
      for (const a of HOT_ARTISTS) {
        if (m[a.n]) continue;
        try {
          const r = await lxapi.search(a.n, 'kw', 1, 1);
          if (r[0]?.img) m[a.n] = r[0].img;
        } catch { /* 单个失败跳过 */ }
      }
      if (dead) return;
      setArtistImgs(m);
      try { artistImgKv.set('m', JSON.stringify(m)); } catch { /* ignore */ }
    })();
    return () => { dead = true; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const insets = useSafeAreaInsets();
  const { playSong, current, appendQueue, playNextUp } = usePlayer();
  const { connected, token } = useApp(); // #018:歌曲行统一菜单 deps
  const [kw, setKw] = useState('');
  const seqRef = useRef(0); // lxfix 0922:搜索代次守卫
  const [sfocus, setSfocus] = useState(false); // #035b:搜索框整框 focus 激活态
  const [mode, setMode] = useState<'song' | 'singer' | 'album'>('song'); // lx163:搜索类型
  const [singers, setSingers] = useState<{ id: string; name: string; img?: string; source?: string }[] | null>(null);
  const [albums, setAlbums] = useState<{ id: string; name: string; singer?: string; img?: string; source?: string }[] | null>(null);
  const [results, setResults] = useState<SongItem[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  // [产品包HD 批3] 最近搜索历史(设计: 空闲态首区,MMKV 持久前 6)
  const [history, setHistory] = useState<string[]>(() => {
    try { return JSON.parse(searchHistKv.getString('search.history') || '[]'); } catch { return []; }
  });
  const addHistory = (w: string) => {
    const t = w.trim(); if (!t) return;
    setHistory(prev => { const next = [t, ...prev.filter(x => x !== t)].slice(0, 6); searchHistKv.set('search.history', JSON.stringify(next)); return next; });
  };
  const clearHistory = () => { setHistory([]); searchHistKv.remove('search.history'); };
  // 点热门歌手:切歌手类型并直达搜索
  const searchArtist = (name: string) => { setKw(name); addHistory(name); setMode('singer'); setSingers(null); search(name, 'singer'); };

  const search = async (q: string, m = mode) => {
    const query = q.trim();
    if (!query) return;
    const my = ++seqRef.current; // lxfix 0922 老板「搜索结果与输入无关」:代次守卫,旧慢响应回来即丢弃
    setBusy(true); setErr(null);
    try {
      if (m === 'singer') { const ar = await api.searchSingers(query, 'kw'); if (my === seqRef.current) setSingers(ar); return; } // lx163:服务器 extendSearch
      if (m === 'album') { const al = await api.searchAlbums(query, 'kw'); if (my === seqRef.current) setAlbums(al); return; }
      // lx163e:五源并行聚合,交错去重(与手机端同策略)
      const lists = await Promise.all(SOURCES.map(s => lxapi.search(query, s.id).catch(() => [] as SongItem[])));
      if (my !== seqRef.current) return; // 过期响应丢弃
      const seen = new Set<string>(); const merged: SongItem[] = [];
      for (let i = 0; i < 4; i++) for (const list of lists) {
        const s = list[i]; if (!s) continue;
        const k = `${s.name}|${s.singer}`;
        if (seen.has(k)) continue; seen.add(k); merged.push(s);
      }
      setResults(merged);
    } catch {
      if (my !== seqRef.current) return;
      setErr('搜索失败:无法连接音源');
      setResults([]);
    } finally { if (my === seqRef.current) setBusy(false); }
  };

  // debounce 自动搜索
  useEffect(() => {
    const t = setTimeout(() => { if (kw.trim().length >= 2) search(kw); }, 600);
    return () => clearTimeout(t);
  }, [kw]); // eslint-disable-line react-hooks/exhaustive-deps

  // [老板 1110] 外部种词(播放页点歌手):已挂载实时搜;懒挂载(首次切进搜索 tab)时 takeSeed 补搜
  useEffect(() => subSearchSeed(q => { setKw(q); search(q); }), []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const q = takeSearchSeed(); if (q) { setKw(q); search(q); } }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <View style={st.screen}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingTop: Math.max(Math.min(insets.top, 16), 14), paddingHorizontal: IS_WEB ? 42 : 31.5, paddingBottom: 26, gap: SP.xl }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* lx163:类型 pill 歌曲/歌手/专辑 */}
        <View style={{ flexDirection: 'row', gap: SP.md }}>
          {([['song', '歌曲'], ['singer', '歌手'], ['album', '专辑']] as const).map(([m, label]) => (
            <HDTouch
              key={m}
              style={[st.pill, mode === m && st.pillOn]}
              focusStyle={mode === m ? { borderWidth: 2, borderColor: C.brandSoft } : st.pillFocus}
              onPress={() => { setMode(m); setSingers(null); setAlbums(null); if (kw.trim().length >= 2) search(kw, m); }}
            >
              <Text style={[st.pillLabel, mode === m && st.pillLabelOn]}>{label}</Text>
            </HDTouch>
          ))}
        </View>
        {/* 搜索框 */}
        <View style={[st.searchRow, sfocus && st.searchRowOn]}>
          <Icon name="search" size={15} color={C.text3} />
          <TextInput
            style={st.input}
            placeholder="搜索歌曲 / 歌手 / 专辑 / 歌单 / 播客…"
            placeholderTextColor={C.text3}
            value={kw}
            onChangeText={setKw}
            returnKeyType="search"
            onSubmitEditing={() => { addHistory(kw); search(kw); }}
            onFocus={() => setSfocus(true)}
            onBlur={() => setSfocus(false)}
          />
          {kw ? (
            <HDTouch style={st.clearBtn} focusStyle={false} onPress={() => { setKw(''); setResults(null); setSingers(null); setAlbums(null); }}>
              <Icon name="close" size={13} color={C.text2} />
            </HDTouch>
          ) : null}
        </View>

        {/* 空闲态:最近搜索 + 热门搜索排行卡 + 从歌手开始(对齐 screens.js productSearchResults 空态) */}
        {results == null && !kw.trim() ? (
          <View style={{ gap: SP.section, marginTop: 6 }}>
            {history.length ? (
              <View style={{ gap: SP.lg }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: SP.md }}>
                  <Text style={st.secTitle}>最近搜索</Text>
                  <View style={{ flex: 1 }} />
                  <HDTouch focusStyle={{ borderWidth: 1.5, borderColor: C.brand, borderRadius: 6 }} onPress={clearHistory}>
                    <Text style={st.clearHist}>清空记录</Text>
                  </HDTouch>
                </View>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
                  {history.map(w => (
                    <HDTouch key={w} style={st.histChip} focusStyle={{ borderWidth: 2, borderColor: C.brand, borderRadius: 22 }} onPress={() => { setKw(w); search(w); }}>
                      <Text style={st.histText}>{w}</Text>
                    </HDTouch>
                  ))}
                </View>
              </View>
            ) : null}

            <View style={{ gap: SP.lg }}>
              <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: SP.sm }}>
                <Text style={st.secTitle}>热门搜索</Text>
                <Text style={st.secHint}>从这些名字开始</Text>
              </View>
              <HDGrid min={200} gap={10} maxCols={3}>
                {HOT_WORDS.map((w, i) => (
                  <HDTouch key={w} style={st.trendCard} focusStyle={{ borderWidth: 2, borderColor: C.brand, borderRadius: 10 }}
                    onPress={() => { addHistory(w); setKw(w); search(w); }}>
                    <Text style={[st.trendIdx, { color: TREND_COLORS[i % 3] }]}>{String(i + 1).padStart(2, '0')}</Text>
                    <Text style={st.trendText} numberOfLines={1}>{w}</Text>
                    <Icon name="chevronright" size={15} color={C.text3} />
                  </HDTouch>
                ))}
              </HDGrid>
            </View>

            <View style={{ gap: SP.lg }}>
              <Text style={st.secTitle}>从歌手开始</Text>
              <HDGrid min={130} gap={12} maxCols={6}>
                {HOT_ARTISTS.map(a => {
                  const img = artistImgs[a.n];
                  return (
                    <HDTouch key={a.n} style={st.artistTile} focusStyle={{ borderWidth: 2, borderColor: C.brand, borderRadius: 12 }}
                      onPress={() => searchArtist(a.n)}>
                      {img
                        ? <Image source={{ uri: img }} style={st.artistAvatar} />
                        : <View style={[st.artistAvatar, { backgroundColor: a.c, alignItems: 'center', justifyContent: 'center' }]}>
                            <Text style={st.artistGlyph}>{a.n[0]}</Text>
                          </View>}
                      <Text style={st.artistName} numberOfLines={1}>{a.n}</Text>
                    </HDTouch>
                  );
                })}
              </HDGrid>
            </View>
          </View>
        ) : null}


        {/* lx163:歌手结果 */}
        {mode === 'singer' && singers != null ? (
          <View style={{ gap: SP.xs }}>
            <Text style={st.secTitle}>{`「${kw}」的歌手`}</Text>
            {(singers || []).map(a => (
              <HDTouch key={a.id} style={st.resRow} focusStyle={{ borderWidth: 2, borderColor: C.brand, borderRadius: 10 }}
                onPress={() => hdNav()?.navigate('ArtistDetail', { artist: { id: a.id, name: a.name, img: a.img, source: a.source || 'wy' } })}>
                {a.img ? <Image source={{ uri: a.img }} style={st.resRound} /> : <View style={[st.resRound, { backgroundColor: C.surface2, alignItems: 'center', justifyContent: 'center' }]}><Text style={{ color: C.text2, fontSize: FS.lg, fontWeight: FW.bold }}>{a.name[0]}</Text></View>}
                <Text style={st.resName} numberOfLines={1}>{a.name}</Text>
                <Text style={st.srcTag}>{(a.source || 'wy').toUpperCase()}</Text>
              </HDTouch>
            ))}
            {!singers.length && !busy ? <Text style={st.empty}>没有找到相关歌手</Text> : null}
          </View>
        ) : null}
        {/* lx163:专辑结果 */}
        {mode === 'album' && albums != null ? (
          <View style={{ gap: SP.xs }}>
            <Text style={st.secTitle}>{`「${kw}」的专辑`}</Text>
            {(albums || []).map(al => (
              <HDTouch key={al.id} style={st.resRow} focusStyle={{ borderWidth: 2, borderColor: C.brand, borderRadius: 10 }}
                onPress={() => hdNav()?.navigate('AlbumDetail', { album: { id: al.id, name: al.name, singer: al.singer, img: al.img, source: al.source || 'wy' } })}>
                {al.img ? <Image source={{ uri: al.img }} style={st.resSquare} /> : <View style={[st.resSquare, { backgroundColor: C.surface2, alignItems: 'center', justifyContent: 'center' }]}><Icon name="music" size={18} color={C.text3} /></View>}
                <View style={{ flex: 1 }}>
                  <Text style={st.resName} numberOfLines={1}>{al.name}</Text>
                  {al.singer ? <Text style={st.sub} numberOfLines={1}>{al.singer}</Text> : null}
                </View>
              </HDTouch>
            ))}
            {!albums.length && !busy ? <Text style={st.empty}>没有找到相关专辑</Text> : null}
          </View>
        ) : null}
        {/* 结果 */}
        {mode === 'song' && results != null ? (
          <View style={{ gap: SP.xs }}>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: SP.sm, marginBottom: 6 }}>
              <Text style={st.secTitle}>{err ? '搜索失败' : `「${kw}」的结果`}</Text>
              <Text style={st.secHint}>{err ? '' : `${results.length} 条 · 五源聚合`}</Text>
            </View>
            {err ? <Text style={st.empty}>{err}</Text> : null}
            {(results || []).map((s, i) => (
              <HDSongRow key={`${s.source}_${s.songmid}_${i}`} song={s} index={i + 1}
                playing={current?.songmid === s.songmid && current?.source === s.source}
                onPress={() => playSong(s, results || [s])}
                buildMenu={sg => songMenu(sg, results || [s], { playSong, appendQueue, playNextUp, connected, token })} />
            ))}
            {!busy && !results.length && !err ? <Text style={st.empty}>{`没有找到「${kw}」相关内容`}</Text> : null}
          </View>
        ) : (
          <View style={st.tip}>
            <Icon name="search" size={28} color={C.text3} />
            <Text style={st.tipText}>输入关键词开始搜索(五源免登录直连)</Text>
          </View>
        )}
                         <FocusBridge active />
      </ScrollView>
    </View>
  );
}

const st = StyleSheet.create({
  histChip: { paddingHorizontal: 10, height: IS_WEB ? 44 : 22, borderRadius: 8, backgroundColor: '#232323', alignItems: 'center', justifyContent: 'center' }, // [1129] web search-history: radius8 css/2
  histText: { color: '#B3B3B3', fontSize: IS_WEB ? 15 : H.font.md },
  screen: { flex: 1, backgroundColor: C.bg },
  pill: { borderRadius: H.radius.pill, paddingHorizontal: 9, height: IS_WEB ? 36 : 18, backgroundColor: C.elev, borderWidth: StyleSheet.hairlineWidth, borderColor: C.border, alignItems: 'center', justifyContent: 'center' }, // [1129] web tabs 36px 胶囊 css/2
  pillOn: { backgroundColor: C.brand, borderColor: C.brand },
  pillFocus: { borderWidth: 2, borderColor: C.brand, borderRadius: H.radius.pill },
  pillLabel: { color: C.text2, fontSize: H.font.sm },
  pillLabelOn: { color: C.onBrand, fontWeight: FW.semibold },
  searchRow: {
    height: 40, borderRadius: 10, backgroundColor: C.surface, borderWidth: StyleSheet.hairlineWidth, borderColor: C.border,
    flexDirection: 'row', alignItems: 'center', paddingHorizontal: 13, gap: SP.lg,
  },
  searchRowOn: { borderColor: C.brand, backgroundColor: C.surface2, borderWidth: 1 }, // #035b:focus 整框品牌描边(替代行级诡异选中态)
  input: { flex: 1, color: C.text, fontSize: H.font.md, padding: 0 },
  clearBtn: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  secTitle: { color: C.text, fontSize: H.font.xl, fontWeight: FW.bold },
  secHint: { color: C.text3, fontSize: H.font.xs },
  idx: { width: 18, textAlign: 'right', color: C.text3, fontSize: H.font.sm, fontVariant: ['tabular-nums'] },
  art: { width: 34, height: 34, borderRadius: 5 },
  title: { color: C.text, fontSize: H.font.md, fontWeight: FW.medium },
  hiRes: { color: C.brand, fontSize: FS.xs, borderWidth: 1, borderColor: 'rgba(30,215,96,.4)', borderRadius: 3, paddingHorizontal: 3 },
  sub: { color: C.text2, fontSize: H.font.sm },
  srcTag: { color: T.light ? C.text3 : '#ffffffb3', fontSize: FS.xs, borderWidth: StyleSheet.hairlineWidth, borderColor: C.border, borderRadius: 3, paddingHorizontal: 4 }, // [1013 老板令] 深色白字
  dur: { color: C.text3, fontSize: H.font.sm, width: 36, textAlign: 'right', fontVariant: ['tabular-nums'] },
  empty: { color: C.text3, fontSize: H.font.md, paddingVertical: 24, textAlign: 'center' },
  tip: { alignItems: 'center', gap: SP.lg, paddingVertical: 60 },
  tipText: { color: C.text3, fontSize: H.font.md },
  themeCard: { width: 168, height: 96, borderRadius: 14, overflow: 'hidden' }, // lx164:热门主题渐变大卡
  themeGrad: { flex: 1, padding: 14, justifyContent: 'flex-end', gap: SP.xs },
  themeZh: { color: C.white, fontSize: FS.h1, fontWeight: FW.heavy },
  themeEn: { color: '#FFFFFF99', fontSize: FS.xs, letterSpacing: 2, fontWeight: FW.bold },
  artistCard: { width: 90, height: 114, borderRadius: 14, backgroundColor: C.surface, alignItems: 'center', justifyContent: 'center', gap: SP.md }, // lx143:恢复圆角底卡——无背景时 elevation 轮廓异常+投影乱
  artistAvatar: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' }, // lx139:真照片(Image 圆形)
  artistGlyph: { color: C.white, fontSize: FS.display, fontWeight: FW.heavy }, // [LEO 1011] 22 档外→display(24)头像兜底
  artistName: { color: C.text, fontSize: FS.sm, fontWeight: FW.semibold },
  genrePill: { paddingHorizontal: 16, height: 32, borderRadius: 16, backgroundColor: C.surface, borderWidth: 1, borderColor: C.border, alignItems: 'center', justifyContent: 'center' },
  genreText: { color: C.text2, fontSize: FS.body, fontWeight: FW.semibold },
  hotPill: { flexDirection: 'row', alignItems: 'center', gap: SP.sm, paddingHorizontal: 13, height: 34, borderRadius: 12, backgroundColor: C.surface },
  hotIdx: { color: C.text3, fontSize: FS.sm, fontWeight: FW.heavy, fontVariant: ['tabular-nums'] },
  hotText: { color: C.text, fontSize: FS.body, fontWeight: FW.medium },
  resRow: { flexDirection: 'row', alignItems: 'center', gap: SP.xl, minHeight: 54, paddingHorizontal: 8, borderRadius: 10 },
  resRound: { width: 42, height: 42, borderRadius: 21 },
  resSquare: { width: 42, height: 42, borderRadius: 7 },
  resName: { flex: 1, color: C.text, fontSize: H.font.md, fontWeight: FW.semibold },
  clearHist: { color: C.text3, fontSize: H.font.sm, paddingVertical: 4, paddingHorizontal: 6 },
  trendCard: { flexDirection: 'row', alignItems: 'center', gap: SP.md, minHeight: 57, paddingHorizontal: 15, backgroundColor: C.surface, borderWidth: StyleSheet.hairlineWidth, borderColor: C.border, borderRadius: 10 },
  trendIdx: { fontSize: FS.lg, fontWeight: FW.heavy, fontVariant: ['tabular-nums'] },
  trendText: { flex: 1, color: C.text, fontSize: H.font.md, fontWeight: FW.semibold },
  artistTile: { paddingVertical: 14, paddingHorizontal: 10, borderRadius: 12, backgroundColor: C.surface, borderWidth: StyleSheet.hairlineWidth, borderColor: C.border, alignItems: 'center', gap: SP.md },
});
