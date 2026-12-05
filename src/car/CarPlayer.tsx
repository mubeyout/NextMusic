// CarPlayer.tsx —— 车机专注播放页（1:1 对齐 CAR 原型 #player）
// header(返回 | 歌曲/歌词 | 主题+音质) → grid(方形封面 | eyebrow + 舞台(歌曲信息/歌词两行) + 进度 + 三控 + 工具排)
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Image, Text, View } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { Icon } from '../theme/Icon';
import { usePlayer, usePlayerProgress } from '../state/PlayerProvider';
import { useFav } from '../state/useFav';
import { lxapi } from '../services/lxapi';
import { parseLrc, mergeTranslation, type LyricLine } from '../services/lyric';
import { settings, useSettings, QUALITY_LABEL } from '../services/settings';
import { fixCoverUrl } from '../utils/cover';
import { useNM2Nav } from '../hdnext/router';
import { CarSeek, CarTimes } from './CarSeek';
import { useCarTint } from './tintcard';
import { CarTouch } from './CarTouch';
import { carColors, carDiscSize, carPlayerGap, type CarMetrics } from './carmetrics';

const MODE_LABEL = { list: '顺序', single: '单曲', shuffle: '随机' } as const;
type Mode = keyof typeof MODE_LABEL;
const REPEAT_ORDER = ['off', 'all', 'one'] as const;

export function CarPlayer({ M, canvasW, onClose }: { M: CarMetrics; canvasW: number; onClose: () => void }) {
  const nav = useNM2Nav();
  const p = usePlayer();
  const { position } = usePlayerProgress();
  const fav = useFav(p.current);
  const appearance = useSettings();
  const c = carColors();
  const song = p.current;
  const [view, setView] = useState<'歌曲' | '歌词'>('歌曲');
  const [raw, setRaw] = useState<{ lyric?: string; lrc?: string; tlyric?: string; rlyric?: string }>({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!song) { setRaw({}); return; }
    let dead = false; setLoading(true);
    lxapi.lyric(song).then(d => { if (!dead) setRaw(d || {}); }).catch(() => { if (!dead) setRaw({}); }).finally(() => { if (!dead) setLoading(false); });
    return () => { dead = true; };
  }, [song?.source, song?.songmid]);

  const lines: LyricLine[] = useMemo(() => {
    const text = raw.lyric || raw.lrc || '';
    if (!text) return [];
    const st = settings.get();
    let out = parseLrc(text);
    if (raw.tlyric && st.showLyricTranslation !== false) out = mergeTranslation(out, raw.tlyric);
    if (raw.rlyric && st.showLyricRoma) out = mergeTranslation(out, raw.rlyric);
    return out;
  }, [raw]);

  const mode: Mode = p.shuffle ? 'shuffle' : p.repeat === 'one' ? 'single' : 'list';
  const setMode = (next: Mode) => {
    if (next === 'shuffle') { p.setShuffle(true); return; }
    p.setShuffle(false);
    const want = next === 'single' ? 'one' : 'off';
    const steps = (REPEAT_ORDER.indexOf(want) - REPEAT_ORDER.indexOf(p.repeat) + 3) % 3;
    for (let i = 0; i < steps; i++) p.cycleRepeat();
  };
  const cycleMode = () => setMode(mode === 'list' ? 'single' : mode === 'single' ? 'shuffle' : 'list');

  const gap = carPlayerGap(canvasW);
  const avail = Math.min(canvasW - M.pGridPadX * 2, M.pGridMaxW);
  const colA = Math.max(240, Math.min(M.pGridColA, Math.floor((avail - gap) * 0.44)));
  const colB = Math.max(0, Math.min(M.pGridColB, avail - gap - colA));
  const disc = carDiscSize(colA, M);
  const img = song ? fixCoverUrl(song.img) : undefined;
  const tint = useCarTint(img); // [1204b] 播放页氛围底：与卡片同源取色

  const toolBtn = {
    minHeight: M.pToolBtnMinH, paddingHorizontal: M.pToolBtnPadX, borderRadius: M.pToolBtnRadius,
    backgroundColor: c.surface, borderWidth: 1, borderColor: c.border,
    flexDirection: 'row' as const, alignItems: 'center' as const, justifyContent: 'center' as const, gap: 9,
  };
  const headBtn = {
    minWidth: M.pToolMinW, height: M.pToolH, paddingHorizontal: 18, borderRadius: M.pToolRadius,
    backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, alignItems: 'center' as const, justifyContent: 'center' as const,
  };
  const ctrl = { width: M.pCtrl, height: M.pCtrl, borderRadius: M.pCtrl / 2, alignItems: 'center' as const, justifyContent: 'center' as const };

  return (
    <View style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, backgroundColor: c.bg }}>
      {/* 氛围底：顶部封面色光晕渐隐到页面底色（不做整图模糊——白/黑封面会把整屏染灰） */}
      <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }}>
        {appearance.light ? (
          <LinearGradient colors={[`rgba(${tint || '210,214,220'},0.34)`, 'rgba(255,255,255,0.72)', 'rgba(255,255,255,1)']} locations={[0, 0.5, 1]}
            style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} />
        ) : (
          <LinearGradient colors={[`rgba(${tint || '22,22,24'},0.34)`, `rgba(${tint || '22,22,24'},0.10)`, 'rgba(9,9,10,1)']} locations={[0, 0.45, 1]}
            style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} />
        )}
      </View>
      {/* header：左返回 / 中视图页签 / 右主题+音质 */}
      <View style={{ height: M.pHeadH, paddingVertical: M.pHeadPadV, paddingHorizontal: M.pHeadPadX, flexDirection: 'row', alignItems: 'center' }}>
        <View style={{ flex: 1, alignItems: 'flex-start' }}>
          <CarTouch onPress={onClose} tvFirst accessibilityLabel="返回"
            style={{ minHeight: M.pBackH, paddingHorizontal: M.pBackPadX, borderRadius: M.pBackRadius, backgroundColor: '#ffffff09', flexDirection: 'row', alignItems: 'center', gap: M.pBackGap }}>
            <Icon name="back" size={24} color={c.text} />
            <Text style={{ color: c.text, fontSize: M.pBackFs }}>返回</Text>
          </CarTouch>
        </View>
        <View style={{ flexDirection: 'row', gap: M.pTabGap }}>
          {(['歌曲', '歌词'] as const).map(v => {
            const on = view === v;
            return (
              <CarTouch key={v} onPress={() => setView(v)} accessibilityLabel={v}
                style={{ height: M.pTabH, paddingHorizontal: M.pTabPadX, borderRadius: M.pTabRadius, backgroundColor: on ? c.brand : c.surface2, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ color: on ? c.on : c.text2, fontSize: M.pTabFs, fontWeight: on ? '700' : '500' }}>{v}</Text>
              </CarTouch>
            );
          })}
        </View>
        <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: M.pToolGap }}>
          <CarTouch onPress={() => nav.openModal({ type: 'quality' })} accessibilityLabel="播放音质" style={headBtn}>
            <Text style={{ color: c.text2, fontSize: M.pToolFs }} numberOfLines={1}>{QUALITY_LABEL[settings.get().playQuality]}</Text>
          </CarTouch>
        </View>
      </View>

      {/* grid：信息与控制（左，驾驶员侧）| 黑胶封面（右） */}
      <View style={{ flex: 1, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap, paddingTop: M.pGridPadT, paddingBottom: M.pGridPadB, paddingHorizontal: M.pGridPadX }}>
        <View style={{ width: colB }}>
          <Text style={{ color: c.text3, fontSize: M.pEyebrowFs, letterSpacing: 1.4 }}>
            {view === '歌词' ? 'NEXTMUSIC / 歌词' : 'NEXTMUSIC / 正在播放'}
          </Text>

          {/* 舞台：歌曲信息 / 歌词两行（固定高度，切换不位移） */}
          {view === '歌曲' ? (
            <View style={{ height: M.pStageH, justifyContent: 'center' }}>
              <Text style={{ color: c.text, fontSize: M.pTitleFs, lineHeight: Math.round(M.pTitleFs * M.pTitleLh), fontWeight: '700', letterSpacing: -1.5, marginTop: M.pTitleMt, marginBottom: M.pTitleMb }} numberOfLines={1}>
                {song?.name ?? '未在播放'}
              </Text>
              <CarTouch onPress={() => { if (song?.singer) { onClose(); nav.go('search', { q: song.singer }); } }} style={{ minHeight: M.pArtistMinH, justifyContent: 'center' }}>
                <Text style={{ color: c.text2, fontSize: M.pArtistFs }} numberOfLines={1}>
                  {song ? `${song.singer}${song.albumName ? ` · ${song.albumName}` : ''}` : '从「为我推荐」选一首开始'}
                </Text>
              </CarTouch>
            </View>
          ) : (
            <LyricsStage M={M} lines={lines} position={position} loading={loading} onSeek={t => p.seekTo(t)} />
          )}

          {/* 进度 */}
          <View style={{ marginTop: M.pTimelineMt }}>
            <CarSeek M={M} />
            <CarTimes M={M} />
          </View>

          {/* 三控 */}
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: M.pTransportGap, paddingVertical: M.pTransportPadV }}>
            <CarTouch onPress={p.skipPrev} accessibilityLabel="上一首" style={ctrl}><Icon name="previous" size={M.pCtrlIcon} color={c.text} /></CarTouch>
            <CarTouch onPress={p.toggle} accessibilityLabel={p.playing ? '暂停' : '播放'}
              style={{ width: M.pPlay, height: M.pPlay, borderRadius: M.pPlay / 2, backgroundColor: c.brand, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name={p.playing ? 'pause' : 'play'} size={M.pCtrlIcon} active color={c.on} />
            </CarTouch>
            <CarTouch onPress={p.skipNext} accessibilityLabel="下一首" style={ctrl}><Icon name="next" size={M.pCtrlIcon} color={c.text} /></CarTouch>
          </View>

          {/* 工具排：播放模式 / 收藏 / 队列 / 更多 */}
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: M.pToolsGap }}>
            <CarTouch onPress={cycleMode} accessibilityLabel={`播放模式 ${MODE_LABEL[mode]}`} style={toolBtn}>
              <Icon name={mode === 'shuffle' ? 'shuffle' : 'repeat'} size={M.pToolIcon} color={mode === 'list' ? c.text2 : c.brand} />
              <Text style={{ color: c.text2, fontSize: M.pToolBtnFs }}>{MODE_LABEL[mode]}</Text>
            </CarTouch>
            <CarTouch onPress={() => { if (!song) return; if (fav.faved) { void fav.toggle(); nav.notify('已取消收藏'); } else nav.openModal({ type: 'playlists', song, title: '收藏到歌单' }); }}
              accessibilityLabel={fav.faved ? '取消收藏' : '收藏'} style={toolBtn}>
              <Icon name="heart" size={M.pToolIcon} color={fav.faved ? c.heart : c.text2} />
              <Text style={{ color: fav.faved ? c.heart : c.text2, fontSize: M.pToolBtnFs }}>收藏</Text>
            </CarTouch>
            <CarTouch onPress={() => { onClose(); nav.go('queue'); }} accessibilityLabel="播放队列" style={toolBtn}>
              <Icon name="queue" size={M.pToolIcon} color={c.text2} />
              <Text style={{ color: c.text2, fontSize: M.pToolBtnFs }}>队列</Text>
            </CarTouch>
            <CarTouch onPress={() => nav.openModal({ type: 'options' })} accessibilityLabel="更多播放设置" style={[toolBtn, { paddingHorizontal: 18 }]}>
              <Icon name="more" size={M.pToolIcon} color={c.text2} />
            </CarTouch>
          </View>
        </View>

        <View style={{ width: colA, alignItems: 'center' }}>
          <CarVinyl size={disc} img={img} spinning={p.playing} c={c} />
        </View>
      </View>
    </View>
  );
}

/** 黑胶唱片封面：转动（播放中）+ 停止（暂停），曲目封面作唱片中央标签 */
function CarVinyl({ size, img, spinning, c }: { size: number; img?: string; spinning: boolean; c: ReturnType<typeof carColors> }) {
  const spin = useRef(new Animated.Value(0)).current;
  const loopRef = useRef<Animated.CompositeAnimation | null>(null);
  const [imgFailed, setImgFailed] = useState(false);
  useEffect(() => { setImgFailed(false); }, [img]);
  useEffect(() => {
    if (spinning) {
      spin.setValue(0);
      const loop = Animated.loop(Animated.timing(spin, { toValue: 1, duration: 9000, easing: Easing.linear, useNativeDriver: true }));
      loopRef.current = loop;
      loop.start();
    } else if (loopRef.current) {
      loopRef.current.stop(); // 暂停：停在当前角度
      loopRef.current = null;
    }
    return () => { if (loopRef.current) { loopRef.current.stop(); loopRef.current = null; } };
  }, [spinning, spin]);
  const deg = spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  const label = Math.round(size * 0.4);
  const hole = Math.max(9, Math.round(size * 0.026));
  const grooves = [0.955, 0.9, 0.845, 0.79, 0.735, 0.68, 0.625, 0.57].map(k => Math.round(size * k / 2) * 2);
  return (
    <Animated.View style={{
      width: size, height: size, borderRadius: size / 2, overflow: 'hidden',
      backgroundColor: '#101113', alignItems: 'center', justifyContent: 'center',
      borderWidth: 1, borderColor: 'rgba(255,255,255,0.07)',
      transform: [{ rotate: deg }],
    }}>
      {grooves.map((d, i) => (
        <View key={i} style={{ position: 'absolute', width: d, height: d, borderRadius: d / 2, borderWidth: 1, borderColor: 'rgba(255,255,255,0.085)' }} />
      ))}
      <LinearGradient
        colors={['rgba(255,255,255,0.16)', 'rgba(255,255,255,0.02)', 'rgba(0,0,0,0.22)']}
        start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
        style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }}
      />
      <View style={{ width: label, height: label, borderRadius: label / 2, overflow: 'hidden', backgroundColor: '#1c2822', borderWidth: 2, borderColor: 'rgba(255,255,255,0.16)' }}>
        {img && !imgFailed ? <Image source={{ uri: img }} style={{ width: '100%', height: '100%' }} resizeMode="cover" onError={() => setImgFailed(true)} />
          : <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><Icon name="music" size={Math.round(label * 0.42)} color={c.text3} /></View>}
      </View>
      <View style={{ position: 'absolute', width: hole, height: hole, borderRadius: hole / 2, backgroundColor: '#0a0b0c', borderWidth: 1, borderColor: 'rgba(255,255,255,0.22)' }} />
    </Animated.View>
  );
}

/** 歌词舞台：标题行 + 当前行 + 下一行（原型 .lyrics-caption + .lyrics-scroll 两行 50px） */
function LyricsStage({ M, lines, position, loading, onSeek }: { M: CarMetrics; lines: LyricLine[]; position: number; loading: boolean; onSeek: (t: number) => void }) {
  const c = carColors();
  const row = { height: M.pLyricRow, justifyContent: 'center' as const };
  if (loading) return <View style={{ height: M.pStageH, justifyContent: 'center' }}><Text style={{ color: c.text2, fontSize: M.pLyricFs }}>歌词加载中…</Text></View>;
  if (!lines.length) {
    return (
      <View style={{ height: M.pStageH, justifyContent: 'center', gap: 10 }}>
        <Text style={{ color: c.text2, fontSize: M.pLyricFs }}>这首歌曲暂时没有歌词</Text>
        <Text style={{ color: c.text3, fontSize: M.pCaptionFs }}>歌词入库后会自动显示在这里</Text>
      </View>
    );
  }
  let active = -1;
  for (let i = 0; i < lines.length; i++) if (lines[i].t <= position + 0.15) active = i;
  const cur = lines[Math.max(0, active)];
  const next = lines[active + 1];
  return (
    <View style={{ height: M.pStageH, justifyContent: 'center' }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 6, marginBottom: 10 }}>
        <Text style={{ color: c.text, fontSize: M.pCaptionFs, fontWeight: '600' }}>歌词</Text>
        <Text style={{ color: c.text3, fontSize: M.pCaptionSmallFs }}>点按歌词可跳转播放</Text>
      </View>
      <CarTouch onPress={() => onSeek(cur.t)} style={row}>
        <Text style={{ color: c.brand, fontSize: M.pLyricFs, fontWeight: '700' }} numberOfLines={1}>{cur.text}</Text>
      </CarTouch>
      <CarTouch onPress={() => next && onSeek(next.t)} disabled={!next} style={row}>
        <Text style={{ color: c.text3, fontSize: M.pLyricFs }} numberOfLines={1}>{next?.text || ' '}</Text>
      </CarTouch>
    </View>
  );
}
