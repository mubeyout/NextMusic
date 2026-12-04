import React, { useEffect, useState } from 'react';
import { Image, Pressable, Text, View } from './rn';
import { Icon } from '../theme/Icon';
import { usePlayer, usePlayerProgress } from '../state/PlayerProvider';
import { useFav } from '../state/useFav';
import { lxapi } from '../services/lxapi';
import { parseLrc, mergeTranslation, type LyricLine } from '../services/lyric';
import { settings, useSettings, QUALITY_LABEL, type Quality } from '../services/settings';
import { isWebServerMode, webDownloadLocal, webDownloadToServer } from '../services/downloads';
import type { SongItem } from '../services/server';
import discFace from '../assets/disc/clover.png';
import { NM2NavContext, useNM2Nav, type NM2Nav } from './router';
import { Art, Button, Empty, formatTime, IconButton, Page, Pills, Press, SongList, GREEN, nm, sourceLabel, useAsync } from './ui';
import { mountNM2Styles } from './style';

export function SeekBar({ large = false }: { large?: boolean }) {
  const { position, duration } = usePlayerProgress(); const { seekTo } = usePlayer(); const [width, setWidth] = useState(1);
  const ratio = duration > 0 ? Math.max(0, Math.min(1, position / duration)) : 0;
  return <View dataSet={nm('seek-line')}>
    <Text dataSet={nm('time')}>{formatTime(position)}</Text>
    <Pressable dataSet={nm('seek')} onLayout={(e: any) => setWidth(e.nativeEvent.layout.width || 1)} onPress={(e: any) => { const x = e.nativeEvent.locationX || 0; if (duration) seekTo((x / width) * duration); }}>
      <View dataSet={nm('seek-track')}><View dataSet={nm('seek-fill')} style={{ width: `${ratio * 100}%`, height: large ? 5 : 3 }} /></View>
    </Pressable>
    <Text dataSet={nm('time')}>{formatTime(duration)}</Text>
  </View>;
}

export function Playbar() {
  const nav = useNM2Nav(); const p = usePlayer(); const fav = useFav(p.current);
  const song = p.current;
  const download = async () => {
    if (!song) return;
    try { const r = await (isWebServerMode() ? webDownloadToServer([song]) : webDownloadLocal([song])); nav.notify(r.ok ? '已加入下载' : '下载失败'); } catch (e) { nav.notify((e as Error)?.message || '下载失败'); }
  };
  return <View dataSet={nm('playbar')}>
    <View dataSet={nm('now')}>
      <Press name="now-cover" onPress={nav.openPlayer} label="打开专注播放"><Art uri={song?.img} /></Press>
      <View dataSet={nm('now-copy')}><Text dataSet={nm('now-state')}>{song ? (p.playing ? '正在播放' : '已暂停') : '等待播放'}</Text><Press onPress={nav.openPlayer}><Text dataSet={nm('now-title')} numberOfLines={1}>{song?.name || '未在播放'}</Text></Press><Text dataSet={nm('now-artist')} numberOfLines={1}>{song ? `${song.singer}${song.albumName ? ` · ${song.albumName}` : ''}` : 'NextMusic · 好音乐一直在'}</Text></View>
      {song ? <IconButton icon="heart" label={fav.faved ? '取消收藏' : '收藏到歌单'} active={fav.faved} onPress={() => { if (fav.faved) { void fav.toggle(); nav.notify('已取消收藏'); } else nav.openModal({ type: 'playlists', song, title: '收藏到歌单' }); }} /> : null}
    </View>
    <View dataSet={nm('playback')}>
      <View dataSet={nm('transport')}>
        <IconButton icon={p.repeat === 'one' ? 'repeatone' : 'repeat'} label="播放模式" active={p.repeat !== 'off'} onPress={p.cycleRepeat} size={16} />
        <IconButton icon="previous" label="上一首" onPress={p.skipPrev} size={19} />
        <Press name="play-primary" onPress={p.toggle} label={p.playing ? '暂停' : '播放'}><Icon name={p.playing ? 'pause' : 'play'} size={18} color="#111" /></Press>
        <IconButton icon="next" label="下一首" onPress={p.skipNext} size={19} />
      </View>
      <SeekBar />
    </View>
    <View dataSet={nm('bar-tools')}>
      <Press name="quality" onPress={() => nav.openModal({ type: 'quality' })} label="音质"><Text dataSet={nm('quality-text')} numberOfLines={1}>{QUALITY_LABEL[settings.get().playQuality]}</Text></Press>
      <IconButton icon="queue" label="播放队列" onPress={() => nav.go('queue')} />
      <IconButton icon="download" label="下载当前歌曲" onPress={download} />
      <IconButton icon="comments" label="歌曲评论" onPress={() => song && nav.go('comments', { song })} />
      <IconButton icon="fullscreen" label="专注播放" onPress={nav.openPlayer} />
    </View>
  </View>;
}

function LyricsPanel({ lines, position, onSeek }: { lines: LyricLine[]; position: number; onSeek: (t: number) => void }) {
  let active = -1;
  for (let i = 0; i < lines.length; i++) if (lines[i].t <= position + 0.15) active = i;
  if (!lines.length) return <View dataSet={nm('lyrics-two', 'empty')}>
    <Text dataSet={nm('lyric-now')}>这首歌曲暂时没有歌词</Text>
    <Text dataSet={nm('lyric-next')}>歌词入库后会自动显示在这里</Text>
  </View>;
  const cur = lines[Math.max(0, active)];
  const next = lines[active + 1];
  return <View dataSet={nm('lyrics-two')}>
    <Press onPress={() => onSeek(cur.t)} label={cur.text}><Text dataSet={nm('lyric-now')}>{cur.text}</Text></Press>
    {next ? <Press onPress={() => onSeek(next.t)} label={next.text}><Text dataSet={nm('lyric-next')}>{next.text}</Text></Press> : <Text dataSet={nm('lyric-next')}> </Text>}
  </View>;
}

export function PlayerView({ onClose }: { onClose?: () => void }) {
  const nav = useNM2Nav(); const p = usePlayer(); const { position } = usePlayerProgress(); const fav = useFav(p.current); const song = p.current;
  const appearance = useSettings();
  const [view, setView] = useState('歌曲');
  const lyric = useAsync(() => song ? lxapi.lyric(song).catch(() => ({})) : Promise.resolve({}), [song?.source, song?.songmid], {} as any);
  const close = onClose || nav.closePlayer;
  if (!song) return <View dataSet={nm('player-overlay')}><View dataSet={nm('focus-header')}><Button icon="back" title="返回" onPress={close} tvFirst /><View style={{ flex: 1 }} /><View style={{ width: 70 }} /></View><Empty title="还没有正在播放的歌曲" sub="从首页、探索或搜索选择一首音乐" /></View>;
  const lyricRaw = lyric.data.lyric || lyric.data.lrc || '';
  const lyricLines: LyricLine[] = (() => {
    if (!lyricRaw) return [];
    const st = settings.get();
    let lines = parseLrc(lyricRaw);
    if (lyric.data.tlyric && st.showLyricTranslation !== false) lines = mergeTranslation(lines, lyric.data.tlyric);
    if (lyric.data.rlyric && st.showLyricRoma) lines = mergeTranslation(lines, lyric.data.rlyric);
    return lines;
  })();
  return <View dataSet={nm('player-overlay')}>
    <View dataSet={nm('player-ambient')} style={song.img ? { backgroundImage: `url("${song.img}")` } : undefined} />
    <View dataSet={nm('focus-header')}>
      <Button icon="back" title="返回" onPress={close} tvFirst />
      <View dataSet={nm('player-view-tabs')}>{['歌曲', '歌词'].map(v =>
        <Press key={v} name="view-tab" active={view === v} onPress={() => setView(v)} label={v}><Text dataSet={nm('view-tab-text')}>{v}</Text></Press>)}</View>
      <View dataSet={nm('focus-header-tools')}>
        <IconButton icon={appearance.light ? 'moon' : 'sun'} label="切换主题" onPress={() => settings.patch({ light: !appearance.light, pureBlack: false })} />
        <Press name="quality" onPress={() => nav.openModal({ type: 'quality' })}><Text>{QUALITY_LABEL[settings.get().playQuality]}</Text></Press>
      </View>
    </View>
    <View dataSet={nm('focus-grid')}>
      <View dataSet={nm('product-disc', p.playing ? 'playing' : 'paused')}>
        <Image dataSet={nm('disc-face')} source={discFace} resizeMode="cover" />
        <View dataSet={nm('disc-cover')}><Art uri={song.img} round /></View>
      </View>
      <View dataSet={nm('focus-info', view === '歌词' ? 'lyrics' : 'song')}>
        <Text dataSet={nm('eyebrow')}>{view === '歌词' ? 'NEXTMUSIC / 歌词' : 'NEXTMUSIC / 正在播放'}</Text>
        {view === '歌曲'
          ? <View dataSet={nm('normal-player-info')}>
            <Text dataSet={nm('focus-title')} numberOfLines={2}>{song.name}</Text>
            <Press onPress={() => { close(); nav.go('search', { q: song.singer }); }}><Text dataSet={nm('focus-artist')}>{song.singer}{song.albumName ? ` · ${song.albumName}` : ''}</Text></Press>
          </View>
          : lyric.loading
            ? <View dataSet={nm('lyrics-two', 'empty')}><Text dataSet={nm('lyric-now')}>歌词加载中…</Text></View>
            : <LyricsPanel lines={lyricLines} position={position} onSeek={t => p.seekTo(t)} />}
        <Text dataSet={nm('player-source')}>来源 · {sourceLabel(song.source)}</Text>
        <View dataSet={nm('timeline')}><SeekBar large /></View>
        <View dataSet={nm('transport')}>
          <IconButton icon="previous" label="上一首" onPress={p.skipPrev} size={25} />
          <Press name="play-primary" onPress={p.toggle}><Icon name={p.playing ? 'pause' : 'play'} size={25} color="#111" /></Press>
          <IconButton icon="next" label="下一首" onPress={p.skipNext} size={25} />
        </View>
        <View dataSet={nm('focus-tools')}>
          <Button icon="heart" title={fav.faved ? '取消收藏' : '收藏'} onPress={() => { if (fav.faved) { void fav.toggle(); nav.notify('已取消收藏'); } else nav.openModal({ type: 'playlists', song, title: '收藏到歌单' }); }} />
          <Button icon="queue" title="队列" onPress={() => { close(); nav.go('queue'); }} />
          <Button icon="more" title="更多" onPress={() => nav.openModal({ type: 'options' })} />
        </View>
      </View>
    </View>
    <Text dataSet={nm('focus-foot')}>只管向前，好音乐会一直在</Text>
  </View>;
}

export function HDPlayerSafe({ navigation }: any) {
  useEffect(() => { mountNM2Styles(); }, []);
  const stub: NM2Nav = {
    route: { name: 'player' }, canBack: true, go: (name, params) => { navigation.goBack(); setTimeout(() => (globalThis as any).__nmNavInner?.navigate(name, params), 50); }, back: () => navigation.goBack(), reset: () => navigation.goBack(),
    openPlayer: () => {}, closePlayer: () => navigation.goBack(), modal: null, openModal: () => {}, closeModal: () => {}, songMenu: () => {}, notify: () => {},
  };
  return <NM2NavContext.Provider value={stub}><View dataSet={{ ...nm('shell'), layout: 'plain' }}><PlayerView onClose={() => navigation.goBack()} /></View></NM2NavContext.Provider>;
}
