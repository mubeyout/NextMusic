import React, { useEffect, useMemo, useState } from 'react';
import { Image, Text, TextInput, View } from 'react-native';
import { Icon } from '../theme/Icon';
import { usePlayer } from '../state/PlayerProvider';
import { useApp } from '../state/AppState';
import { library } from '../state/library';
import { getRecents } from '../state/recent';
import { sync, lxToApp } from '../services/sync';
import { lxapi } from '../services/lxapi';
import { api, type SongItem, type SongListMeta } from '../services/server';
import { downloads, subscribeDownloads } from '../services/downloads';
import { toSongItem, coverUrl } from '../services/myLibrary';
import { cloudLib, type CloudHome } from '../services/cloudLibrary';
import { pubLib } from '../services/publicLibrary';
import { pubLib } from '../services/publicLibrary';
import { providers, providerApi, PROVIDER_META, type ProviderAcct } from '../services/providers';
import { deviceSongsDetailed } from '../services/devicelibrary';
import { cacheStale, cacheSet } from '../shared/hdcache';
import { useCoverTint } from '../services/coverTint';
import { useNM2Nav } from './router';
import { BrandIcon } from '../theme/Icon';
import {
  Art, Button, CoverCard, Empty, Field, Grid, IconButton, Page, PageHead, Pills,
  Press, PodcastCard, Section, SongCard, SongList, GREEN, nm, sourceShort, useAsync,
} from './ui';
import artWarm from '../assets/art/warm.jpg';
import artVinyl from '../assets/art/vinyl.jpg';
import artPortrait from '../assets/art/portrait.jpg';
import artNight from '../assets/art/night.jpg';
import artSky from '../assets/art/sky.jpg';
import artCity from '../assets/art/city.jpg';

const SOURCES = [
  { key: 'kg', label: '酷狗' }, { key: 'kw', label: '酷我' }, { key: 'wy', label: '网易' },
  { key: 'tx', label: 'QQ音乐' }, { key: 'mg', label: '咪咕' },
];
const GENRES = [
  { cn: '流行', en: 'POP', kw: '流行 热门', art: artWarm }, { cn: '摇滚', en: 'ROCK', kw: '摇滚', art: artPortrait },
  { cn: '电子', en: 'ELECTRONIC', kw: '电子 舞曲', art: artCity }, { cn: '嘻哈', en: 'HIP-HOP', kw: '嘻哈 说唱', art: artVinyl },
  { cn: '爵士', en: 'JAZZ', kw: '爵士', art: artSky }, { cn: '古典', en: 'CLASSICAL', kw: '古典 纯音乐', art: artNight },
];
// 榜单卡低饱和深调双色渐变(对齐原型 board-card-art tone0-5)，避免高饱和纯色刺眼
const BOARD_TONES = [
  ['#1F5E3A', '#0F2E1F'], ['#1F87D6', '#1F3A6E'], ['#B01F87', '#5E1F4E'],
  ['#D67A1F', '#6E3A1F'], ['#871FD6', '#3A1F5E'], ['#1FD6C0', '#1F5E5A'],
];

function openList(pl: SongListMeta, go: (name: string, params?: Record<string, any>) => void) {
  go('playlist', { title: pl.name, remoteId: pl.id, source: pl.source || 'wy', cover: pl.img, meta: `${pl.total || ''} 首 · ${sourceShort(pl.source)}` });
}

function RecentCard({ uri, onPress, label, children }: { uri?: string | null; onPress: () => void; label: string; children: React.ReactNode }) {
  const { tintStyle } = useCoverTint(uri);
  return <Press name="recent-card" onPress={onPress} label={label} style={tintStyle}>{children}</Press>;
}

function useUserMusic() {
  const { connected, token } = useApp();
  const [tick, setTick] = useState(0);
  const [remote, setRemote] = useState<Awaited<ReturnType<typeof sync.fetchLists>>>(null);
  useEffect(() => library.subscribe(() => setTick(t => t + 1)), []);
  useEffect(() => { if (token) sync.fetchLists().then(setRemote).catch(() => {}); else setRemote(null); }, [connected, token, tick]);
  const local = library.all();
  const love = local.find(p => p.name === '我喜欢的');
  const remoteLove = (remote?.loveList || []).map(lxToApp);
  const favorites = remoteLove.length ? remoteLove : (love?.songs || []);
  const playlists = [
    ...local.filter(p => p.name !== '我喜欢的').map(p => ({ key: p.id, id: p.id, localId: p.id, name: p.name, img: p.cover || p.songs[0]?.img, total: p.songs.length, songs: p.songs })),
    ...(remote?.userList || []).filter(u => !local.some(p => p.name === u.name)).map(u => {
      const songs = (u.list || []).map(lxToApp);
      return { key: u.id, id: u.id, name: u.name, img: songs[0]?.img, total: songs.length, songs };
    }),
  ];
  return { favorites, playlists, recents: getRecents(), local, remote, tick };
}

export function HomeScreen() {
  const nav = useNM2Nav(); const { playSong } = usePlayer();
  const user = useUserMusic();
  const hour = new Date().getHours(); const greet = hour < 6 ? '夜深了' : hour < 12 ? '早上好' : hour < 18 ? '下午好' : '晚上好';
  const [busy, setBusy] = useState(false);
  const rec = useAsync(async () => {
    const [pls, boards] = await Promise.all([
      lxapi.songListAuto('', '5', 1, 18), lxapi.leaderboardBoards('kg').catch(() => []),
    ]);
    const top = boards.find(b => /500/i.test(b.name)) || boards[0];
    const songs = top ? await lxapi.leaderboardList(top.bangid, 'kg').catch(() => []) : [];
    const value = { pls: pls.list || [], songs: songs.slice(0, 12) };
    cacheSet('nm2.home', value); return value;
  }, [], cacheStale<{ pls: SongListMeta[]; songs: SongItem[] }>('nm2.home') || { pls: [], songs: [] });
  const playKeyword = async (kw: string, label: string) => {
    if (busy) return; setBusy(true);
    try { const list = await lxapi.search(kw, 'kw', 1, 30); if (list.length) { playSong(list[0], list); nav.notify(`${label} · ${list.length} 首`); } else nav.notify('暂时没有拿到内容，请稍后重试'); }
    catch { nav.notify('音源暂时不可用'); } finally { setBusy(false); }
  };
  const playDaily = async () => {
    if (rec.data.songs.length) { playSong(rec.data.songs[0], rec.data.songs); return; }
    await playKeyword('每日推荐 热门歌曲', '每日精选');
  };
  const radar = async () => { if (user.recents.length) playSong(user.recents[0], [...user.recents].sort(() => Math.random() - .5)); else await playKeyword('私人雷达 推荐', '私人雷达'); };
  const classic = () => playKeyword('华语经典 金曲', '华语经典');
  const quick = [
    { title: '私人雷达', sub: '发现新的喜欢', art: rec.data.pls[0]?.img || artWarm, tone: 'radar', fn: radar },
    { title: '我的收藏', sub: `${user.favorites.length} 首心动`, art: user.favorites[0]?.img || artVinyl, tone: 'love', fn: () => nav.go('favorites') },
    { title: '华语经典', sub: '熟悉的好声音', art: rec.data.pls[2]?.img || artPortrait, tone: 'classic', fn: classic },
    { title: '最近播放', sub: `${user.recents.length} 首收听记录`, art: user.recents[0]?.img || artNight, tone: 'recent', fn: () => nav.go('recent') },
  ];
  return <Page>
    <View dataSet={nm('home-intro')}>
      <Text dataSet={nm('greeting')}>{greet}</Text>
      <Pills items={['全部', '音乐', '播客']} value="全部" onChange={k => k === '播客' ? nav.go('podcast') : k === '音乐' ? nav.go('explore') : undefined} />
    </View>
    <View dataSet={nm('home-highlights')}>
      <Press name="daily-feature" onPress={playDaily} label="播放每日精选">
        <Image dataSet={nm('daily-art')} source={rec.data.pls[1]?.img ? { uri: rec.data.pls[1].img } : artSky} resizeMode="cover" />
        <View dataSet={nm('daily-shade')} />
        <View dataSet={nm('daily-open')}>
          <Text dataSet={nm('daily-kicker')}>每天更新 · 好音乐精选</Text>
          <Text dataSet={nm('daily-title')}>每日精选</Text>
          <Text dataSet={nm('daily-desc')}>让好音乐，成为今天的好心情。</Text>
        </View>
        <View dataSet={nm('daily-play')}><Icon name="play" size={13} color="#172b20" /><Text dataSet={nm('daily-play-text')}>{busy ? '正在准备…' : '播放精选'}</Text></View>
      </Press>
      <View dataSet={nm('listening-picks')}>{quick.map(q => <Press key={q.title} name="listening-pick" variant={q.tone} onPress={q.fn}>
        <View dataSet={nm('pick-copy')}><Text dataSet={nm('quick-title')}>{q.title}</Text><Text dataSet={nm('quick-sub')}>{q.sub}</Text></View>
        <Image dataSet={nm('quick-img')} source={q.art ? { uri: q.art } : artSky} resizeMode="cover" />
        <Icon name="chevronright" size={15} color="#ffffff80" />
      </Press>)}</View>
    </View>
    <Section title="为你推荐" more="更多 ›" onMore={() => nav.go('explore')}>
      {rec.data.pls.length ? <Grid>{rec.data.pls.slice(0, 8).map(pl => <CoverCard key={`${pl.source}:${pl.id}`} item={pl} onOpen={() => openList(pl, nav.go)} />)}</Grid>
        : <Empty loading={rec.loading} title={rec.error ? '推荐加载失败' : '正在为你挑选音乐'} sub={rec.error || '五源推荐歌单即将到达'} action={rec.error ? <Button title="重试" onPress={rec.reload} /> : undefined} />}
    </Section>
    {rec.data.songs.length ? <Section title="推荐歌曲" more="更多 ›" onMore={() => nav.go('boards')}>
      <View dataSet={nm('rail-x')}>{rec.data.songs.slice(0, 12).map((s, i) => <View key={`${s.source}:${s.songmid}:${i}`} dataSet={nm('rail-item')}><SongCard song={s} songs={rec.data.songs} onPlay={playSong} /></View>)}</View>
    </Section> : null}
    <Section title="我的歌单" more="查看全部 ›" onMore={() => nav.go('mymusic')}>
      {user.playlists.length ? <Grid variant="six">{user.playlists.slice(0, 5).map(pl => <CoverCard key={pl.key} item={pl} sub={`${pl.total} 首歌曲`} onOpen={() => nav.go('playlist', { title: pl.name, songs: pl.songs, localId: pl.localId, cover: pl.img })} />)}</Grid>
        : <Empty title="创建你的第一张歌单" sub="收藏和导入的音乐会出现在这里" action={<Button title="导入歌单" onPress={() => nav.go('import')} />} />}
    </Section>
    <Section title="最近播放" more="全部记录 ›" onMore={() => nav.go('recent')}>
      {user.recents.length ? <View dataSet={nm('rail-x')}>{user.recents.slice(0, 12).map((s, i) => <View key={`${s.source}:${s.songmid}:${i}`} dataSet={nm('rail-item')}><SongCard song={s} songs={user.recents} onPlay={playSong} /></View>)}</View>
        : <View dataSet={nm('panel-empty')}><Icon name="music" size={30} color="#5a5a5a" /><Text dataSet={nm('panel-empty-text')}>还没有播放记录 —— 去首页或搜索听几首</Text></View>}
    </Section>
  </Page>;
}

// 1203 对齐 web .screen-genre 的 6 组色相(实测 tone-0..5)
const GENRE_TONES = ['133,80,55', '68,64,69', '58,71,58', '138,93,54', '95,81,66', '141,106,85'];

export function ExploreScreen() {
  const nav = useNM2Nav(); const { playSong } = usePlayer();
  const [tab, setTab] = useState('推荐');
  const [src, setSrc] = useState('wy'); const [tag, setTag] = useState('');
  const data = useAsync(async () => {
    const [weeklyBoards, rail] = await Promise.all([lxapi.leaderboardBoards('kg'), lxapi.songListAuto('', '5', 1, 12)]);
    const top = weeklyBoards.find(b => /500/i.test(b.name)) || weeklyBoards[0];
    const weekly = top ? await lxapi.leaderboardList(top.bangid, 'kg') : [];
    return { weekly: weekly.slice(0, 12), rail: rail.list || [] };
  }, [], { weekly: [] as SongItem[], rail: [] as SongListMeta[] });
  const square = useAsync(async () => {
    if (tab !== '分类') return { tags: [] as { id: string; name: string }[], list: [] as SongListMeta[] };
    const tags = await lxapi.songListTags(src).catch(() => ({ hotTag: [] as { id: string; name: string }[] }));
    const hot = tags.hotTag || [];
    const chosen = tag || hot[0]?.id || '';
    if (chosen && chosen !== tag) setTimeout(() => setTag(chosen), 0);
    const r = await lxapi.songListList(chosen, '5', 1, 30, src);
    return { tags: hot, list: r.list || [] };
  }, [tab, src, tag], { tags: [], list: [] } as { tags: { id: string; name: string }[]; list: SongListMeta[] });
  const playGenre = async (kw: string) => { const list = await lxapi.search(kw, 'kw', 1, 30).catch(() => []); if (list.length) playSong(list[0], list); else nav.notify('内容获取失败'); };
  return <Page>
    <Pills items={['推荐', '分类', '榜单']} value={tab} onChange={k => k === '榜单' ? nav.go('boards') : setTab(k)} />
    {tab === '分类' ? <>
      <Pills items={SOURCES} value={src} onChange={k => { setSrc(k); setTag(''); }} />
      {square.data.tags.length ? <Pills items={square.data.tags.slice(0, 12).map(t => ({ key: t.id, label: t.name }))} value={tag} onChange={setTag} /> : null}
      {square.data.list.length ? <Grid>{square.data.list.map(pl => <CoverCard key={`${pl.source}:${pl.id}`} item={pl} onOpen={() => openList(pl, nav.go)} />)}</Grid>
        : <Empty loading={square.loading} title="歌单广场加载中" sub={square.error} />}
    </> : <>
      <Section title="热门主题"><Grid variant="six">{GENRES.map((g, i) => <Press key={g.cn} name="genre-card" onPress={() => playGenre(g.kw)} style={{ '--tone': GENRE_TONES[i % GENRE_TONES.length] } as any}>
        <Image source={g.art} dataSet={nm('genre-art')} resizeMode="cover" /><View dataSet={nm('genre-shade')}><Text dataSet={nm('genre-en')}>{g.en}</Text><Text dataSet={nm('genre-cn')}>{g.cn}</Text></View>
      </Press>)}</Grid></Section>
      <Section title="本周精选" more="更多 ›" onMore={() => nav.go('boards')}>
        {data.data.weekly.length ? <Grid variant="songs">{data.data.weekly.slice(0, 6).map((s, i) => <SongCard key={`${s.source}:${s.songmid}:${i}`} song={s} songs={data.data.weekly} onPlay={playSong} />)}</Grid> : <Empty loading={data.loading} title="精选加载中" />}
      </Section>
      <Section title="推荐歌单">{data.data.rail.length ? <Grid>{data.data.rail.map(pl => <CoverCard key={`${pl.source}:${pl.id}`} item={pl} onOpen={() => openList(pl, nav.go)} />)}</Grid> : <Empty loading={data.loading} title="推荐歌单加载中" />}</Section>
    </>}
  </Page>;
}

export function BoardsScreen() {
  const nav = useNM2Nav(); const [src, setSrc] = useState('kg');
  const boards = useAsync(() => lxapi.leaderboardBoards(src), [src], cacheStale<any[]>(`nm2.boards.${src}`) || []);
  useEffect(() => { if (boards.data.length) cacheSet(`nm2.boards.${src}`, boards.data); }, [boards.data, src]);
  return <Page>
    <PageHead title="排行榜" right={<Text dataSet={nm('section-note')}>{boards.data.length ? `${boards.data.length} 个榜单` : ''}</Text>} />
    <Pills items={SOURCES} value={src} onChange={setSrc} />
    {boards.data.length ? <Grid variant="four">{boards.data.map((b, i) => {
      const [ta, tb] = BOARD_TONES[i % BOARD_TONES.length];
      return <Press key={b.id || b.bangid} name="board-card" onPress={() => nav.go('playlist', { title: b.name, boardId: b.bangid, source: src, meta: '实时榜单' })}>
        <View dataSet={nm('board-card-art')} style={{ background: `linear-gradient(125deg, ${ta}, ${tb})` }}>
          <Text dataSet={nm('board-source')}>{SOURCES.find(s => s.key === src)?.label}</Text>
          <Text dataSet={nm('board-name')} numberOfLines={2}>{b.name}</Text>
          <View dataSet={nm('board-art-icon')}><Icon name="ranking" size={110} color="#ffffff" /></View>
        </View>
        <View dataSet={nm('board-foot')}><Text>查看榜单</Text><Icon name="chevronright" size={14} color="var(--nm2-text2)" /></View>
      </Press>;
    })}</Grid> : <Empty loading={boards.loading} title="榜单加载中" sub={boards.error} action={boards.error ? <Button title="重试" onPress={boards.reload} /> : undefined} />}
  </Page>;
}

const PODCASTS = ['晚安电台', '脱口秀', '相声评书', '评书连播', '有声书', '白噪音', '情感夜话', '儿童故事'];
const PODCAST_QUERIES: Record<string, string[]> = {
  晚安电台: ['晚安电台 助眠'], 脱口秀: ['脱口秀 精选'], 相声评书: ['郭德纲 相声'],
  评书连播: ['单田芳 评书'], 有声书: ['有声小说 精选'], 白噪音: ['白噪音 自然音'],
  情感夜话: ['情感电台 夜话'], 儿童故事: ['儿童故事 睡前'],
};
export function PodcastScreen() {
  const nav = useNM2Nav(); const { playSong } = usePlayer(); const [cat, setCat] = useState(PODCASTS[0]);
  const shows = useAsync(async () => {
    const words = PODCAST_QUERIES[cat] || [cat, `${cat} 精选`];
    const lists = await Promise.all(words.map(w => lxapi.search(w, 'kw', 1, 8).catch(() => [] as SongItem[])));
    const seen = new Set<string>(); return lists.flat().filter(s => { const k = `${s.name}:${s.singer}`; if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, 12);
  }, [cat], [] as SongItem[]);
  return <Page>
    <PageHead title="播客" sub="故事、见闻和音乐，找到愿意停留的声音" />
    <Pills items={PODCASTS} value={cat} onChange={setCat} />
    {shows.data.length ? <Grid variant="podcast">{shows.data.map((s, i) => <PodcastCard key={`${s.source}:${s.songmid}:${i}`} song={s} songs={shows.data} onPlay={playSong} />)}</Grid> : <Empty loading={shows.loading} title="电台内容加载中" sub={shows.error || '正在寻找本期节目'} />}
  </Page>;
}

export function PlaylistScreen() {
  const nav = useNM2Nav(); const { playSong, current } = usePlayer(); const p = nav.route.params || {};
  const initial = (p.songs || []) as SongItem[];
  const detail = useAsync(async () => {
    if (initial.length) return initial;
    if (p.localId) return library.get(p.localId)?.songs || [];
    if (p.libraryAlbum) {
      if (p.lib === 'public') {
        const r = await pubLib.album(p.libraryAlbum);
        return (r.songs || []).map(x => toSongItem(x, 'public'));
      }
      const ch = await cloudLib.home();
      const al = ch.albums.find(x => x.id === p.libraryAlbum);
      return ch.recent.filter(x => al ? (x.album === al.name && x.singer === al.artist) : x.album === p.title).map(x => {
        const song = toSongItem(x);
        if (!song.img && x.hasCover) song.img = coverUrl(x.filename);
        return song;
      });
    }
    if (p.remoteId) return (await lxapi.songListDetail(p.remoteId, 1, p.source || 'wy')).list || [];
    if (p.boardId) return lxapi.leaderboardList(p.boardId, p.source || 'kg');
    return [] as SongItem[];
  }, [nav.route.name, p.remoteId, p.boardId, p.localId, p.libraryAlbum], initial);
  const title = p.title || '歌单';
  const playAll = () => detail.data.length ? playSong(detail.data[0], detail.data) : nav.notify('歌单里还没有歌曲');
  return <Page>
    <View dataSet={nm('detail-hero')}>
      <View dataSet={nm('detail-cover')}><Art uri={p.cover || detail.data[0]?.img} /></View>
      <View dataSet={nm('detail-copy')}><Text dataSet={nm('eyebrow')}>PLAYLIST / NEXTMUSIC</Text><Text dataSet={nm('detail-title')} numberOfLines={2}>{title}</Text>
        <Text dataSet={nm('detail-meta')}>{p.meta || `${detail.data.length} 首歌曲`}</Text>
        <View dataSet={nm('detail-actions')}><Button primary icon="play" title="播放全部" onPress={playAll} /><Button icon="shuffle" title="随机播放" onPress={() => { const list = [...detail.data].sort(() => Math.random() - .5); if (list.length) playSong(list[0], list); }} />
          <Button icon="download" title="下载" onPress={() => { downloads; nav.go('downloads', { pending: detail.data }); }} /><Button icon="more" title="更多" onPress={() => nav.openModal({ type: 'playlists', title })} /></View>
      </View>
    </View>
    {detail.data.length ? <SongList songs={detail.data} current={current} onPlay={playSong} onMore={nav.songMenu} />
      : <Empty loading={detail.loading} title="歌单还是空的" sub={detail.error || '去探索页找几首喜欢的音乐'} action={<Button title="去探索" onPress={() => nav.go('explore')} />} />}
  </Page>;
}

export function FavoritesScreen() {
  const nav = useNM2Nav(); const u = useUserMusic(); const { playSong, current } = usePlayer();
  const songs = u.favorites;
  const cover = songs[0]?.img;
  return <Page>
    <Text dataSet={nm('songpage-count')}>{songs.length} 首</Text>
    <View dataSet={nm('playlist-hero')}>
      <View dataSet={nm('pl-hero-cover')}>{cover ? <Art uri={cover} seed="favorites" /> : null}<View dataSet={nm('pl-hero-heart')}><Icon name="heart" size={22} color="rgba(255,255,255,.65)" /></View></View>
      <View dataSet={nm('pl-hero-copy')}>
        <Text dataSet={nm('pl-hero-kicker')}>歌单 · 本机收藏</Text>
        <Text dataSet={nm('pl-hero-title')}>我喜欢的</Text>
        <Text dataSet={nm('pl-hero-sub')}>{songs.length} 首 · 保存在本机浏览器</Text>
        <View dataSet={nm('pl-hero-actions')}>
          <Button primary icon="play" title="播放全部" disabled={!songs.length} onPress={() => songs.length && playSong(songs[0], songs)} />
          <Button icon="shuffle" title="随机播放" disabled={!songs.length} onPress={() => songs.length && playSong([...songs].sort(() => Math.random() - .5)[0], songs)} />
          <Press name="icon-btn" onPress={() => nav.go('explore')} label="更多"><Icon name="more" size={18} color="var(--nm2-text2)" /></Press>
        </View>
      </View>
    </View>
    {songs.length
      ? <SongList songs={songs} current={current} onPlay={playSong} onMore={nav.songMenu} />
      : <View dataSet={nm('panel-empty')}><Icon name="music" size={34} color="#5a5a5a" /><Text dataSet={nm('panel-empty-text')}>还没有收藏歌曲，播放页点心收藏</Text></View>}
  </Page>;
}

export function RecentScreen() {
  const nav = useNM2Nav(); const { playSong, current } = usePlayer();
  const songs = getRecents();
  const rec = useAsync(async () => {
    const boards = await lxapi.leaderboardBoards('kg').catch(() => []);
    const top = boards.find((b: any) => /500/i.test(b.name)) || boards[0];
    return top ? (await lxapi.leaderboardList(top.bangid, 'kg').catch(() => [])).slice(0, 12) : [];
  }, [], [] as SongItem[]);
  return <Page>
    {songs.length
      ? <SongList songs={songs} current={current} onPlay={playSong} onMore={nav.songMenu} />
      : <View dataSet={nm('panel-empty')}><Icon name="music" size={34} color="#5a5a5a" /><Text dataSet={nm('panel-empty-text')}>还没有播放记录 —— 去首页或搜索听几首</Text></View>}
    {rec.data.length ? <Section title="推荐歌曲" more="更多 ›" onMore={() => nav.go('boards')}>
      <View dataSet={nm('rail-x')}>{rec.data.slice(0, 12).map((sg, i) => <View key={`${sg.source}:${sg.songmid}:${i}`} dataSet={nm('rail-item')}><SongCard song={sg} songs={rec.data} onPlay={playSong} /></View>)}</View>
    </Section> : null}
  </Page>;
}

export function ArtistScreen() {
  const nav = useNM2Nav(); const { playSong, current } = usePlayer(); const p = nav.route.params || {};
  const songs = useAsync(() => api.artistSongs(String(p.id || p.name), p.source || 'wy'), [p.id, p.name], [] as SongItem[]);
  const albums = useAsync(() => api.artistAlbums(String(p.id || p.name), p.source || 'wy'), [p.id, p.name], [] as any[]);
  return <Page><View dataSet={nm('detail-hero')}><View dataSet={nm('detail-cover')} style={{ borderRadius: 999 }}><Art uri={p.img || songs.data[0]?.img} round icon="artist" /></View>
    <View dataSet={nm('detail-copy')}><Text dataSet={nm('eyebrow')}>ARTIST</Text><Text dataSet={nm('detail-title')}>{p.name || '歌手'}</Text><Text dataSet={nm('detail-meta')}>{songs.data.length} 首热门歌曲 · {albums.data.length} 张专辑</Text>
      <View dataSet={nm('detail-actions')}><Button primary icon="play" title="播放热门歌曲" onPress={() => songs.data.length && playSong(songs.data[0], songs.data)} /></View></View></View>
    <Section title="热门歌曲">{songs.data.length ? <SongList songs={songs.data.slice(0, 20)} current={current} onPlay={playSong} onMore={nav.songMenu} /> : <Empty loading={songs.loading} title="歌曲加载中" />}</Section>
    {albums.data.length ? <Section title="专辑"><Grid>{albums.data.map(a => <CoverCard key={a.id} item={{ ...a, total: '', author: '专辑' }} onOpen={() => nav.go('album', { ...a, source: p.source || 'wy', singer: p.name })} />)}</Grid></Section> : null}
  </Page>;
}

export function AlbumScreen() {
  const nav = useNM2Nav(); const { playSong, current } = usePlayer(); const p = nav.route.params || {};
  const songs = useAsync(() => api.albumSongs(String(p.id), p.source || 'wy'), [p.id], [] as SongItem[]);
  return <Page><View dataSet={nm('detail-hero')}><View dataSet={nm('detail-cover')}><Art uri={p.img || songs.data[0]?.img} /></View>
    <View dataSet={nm('detail-copy')}><Text dataSet={nm('eyebrow')}>ALBUM</Text><Text dataSet={nm('detail-title')}>{p.name || '专辑'}</Text><Text dataSet={nm('detail-meta')}>{p.singer || songs.data[0]?.singer || ''} · {songs.data.length} 首</Text>
      <View dataSet={nm('detail-actions')}><Button primary icon="play" title="播放专辑" onPress={() => songs.data.length && playSong(songs.data[0], songs.data)} /></View></View></View>
    {songs.data.length ? <SongList songs={songs.data} current={current} onPlay={playSong} onMore={nav.songMenu} /> : <Empty loading={songs.loading} title="专辑曲目加载中" sub={songs.error} />}</Page>;
}

const HOT_WORDS = ['晴天', '后来', '海阔天空', '孤勇者', '起风了', '稻香', '红日', '月半小夜曲', '泡沫', '岁月神偷'];
const HOT_ARTISTS = ['周杰伦', '林俊杰', '邓紫棋', '陈奕迅', '薛之谦', 'Taylor Swift'];
export function SearchScreen() {
  const nav = useNM2Nav(); const { playSong, current } = usePlayer();
  const [kw, setKw] = useState(nav.route.params?.q || ''); const [mode, setMode] = useState(nav.route.params?.mode || 'song');
  const [activeQuery, setActiveQuery] = useState(nav.route.params?.q || '');
  const result = useAsync(async () => {
    if (!activeQuery.trim()) return { songs: [] as SongItem[], artists: [] as any[], albums: [] as any[] };
    if (mode === 'singer') return { songs: [], artists: await api.searchSingers(activeQuery), albums: [] };
    if (mode === 'album') return { songs: [], artists: [], albums: await api.searchAlbums(activeQuery) };
    const lists = await Promise.all(SOURCES.map(s => lxapi.search(activeQuery, s.key).catch(() => [] as SongItem[])));
    const seen = new Set<string>(); const songs: SongItem[] = [];
    for (let i = 0; i < 8; i++) for (const list of lists) { const s = list[i]; if (!s) continue; const k = `${s.name}|${s.singer}`; if (!seen.has(k)) { seen.add(k); songs.push(s); } }
    return { songs, artists: [], albums: [] };
  }, [activeQuery, mode], { songs: [] as SongItem[], artists: [] as any[], albums: [] as any[] });
  const search = (q = kw) => { const v = q.trim(); if (!v) return; setKw(v); setActiveQuery(v); };
  const artistArts = useAsync(async () => {
    const out: Record<string, string> = {};
    await Promise.all(HOT_ARTISTS.map(async n => { const r = await lxapi.search(n, 'kw', 1, 1).catch(() => []); if (r[0]?.img) out[n] = r[0].img; })); return out;
  }, [], {} as Record<string, string>);
  const hasResult = !!activeQuery;
  return <Page>
    <PageHead title="搜索" sub="歌曲、歌手、专辑，一次找到" />
    <Pills items={[{ key: 'song', label: '歌曲' }, { key: 'singer', label: '歌手' }, { key: 'album', label: '专辑' }]} value={mode} onChange={setMode} />
    <View dataSet={nm('search-box')}><Icon name="search" size={18} color="#737373" /><TextInput dataSet={nm('input')} value={kw} onChangeText={setKw} onSubmitEditing={() => search()} placeholder="搜索歌曲 / 歌手 / 专辑 / 歌单 / 播客…" placeholderTextColor="#737373" returnKeyType="search" autoFocus={!!nav.route.params?.focus} />{kw ? <IconButton icon="close" label="清空" onPress={() => { setKw(''); setActiveQuery(''); }} /> : null}<Button primary title="搜索" onPress={() => search()} /></View>
    {!hasResult ? <>
      <Section title="热门搜索" note="从这些名字开始"><Grid variant="three">{HOT_WORDS.map((w, i) => <Press key={w} name="hot-word" onPress={() => search(w)}><Text dataSet={nm('hot-index')}>{String(i + 1).padStart(2, '0')}</Text><Text dataSet={nm('row-title')} style={{ flex: 1 }}>{w}</Text><Icon name="chevronright" size={14} color="#737373" /></Press>)}</Grid></Section>
      <Section title="从歌手开始"><Grid variant="six">{HOT_ARTISTS.map(n => <Press key={n} name="artist-card" onPress={() => { setMode('singer'); search(n); }}><View dataSet={nm('artist-art')}><Art uri={artistArts.data[n]} icon="artist" round /></View><Text dataSet={nm('card-title')} numberOfLines={1}>{n}</Text></Press>)}</Grid></Section>
    </> : mode === 'song' ? (result.data.songs.length ? <SongList songs={result.data.songs} current={current} onPlay={playSong} onMore={nav.songMenu} /> : <Empty loading={result.loading} title={`正在搜索「${activeQuery}」`} sub={result.error} />)
      : mode === 'singer' ? (result.data.artists.length ? <Grid variant="six">{result.data.artists.map(a => <Press key={`${a.source}:${a.id}`} name="artist-card" onPress={() => nav.go('artist', a)}><View dataSet={nm('artist-art')}><Art uri={a.img} round icon="artist" /></View><Text dataSet={nm('card-title')}>{a.name}</Text></Press>)}</Grid> : <Empty loading={result.loading} title="没有找到相关歌手" />)
        : (result.data.albums.length ? <Grid>{result.data.albums.map(a => <CoverCard key={`${a.source}:${a.id}`} item={{ ...a, author: a.singer }} onOpen={() => nav.go('album', a)} />)}</Grid> : <Empty loading={result.loading} title="没有找到相关专辑" />)}
  </Page>;
}

function PlaylistTile({ name, sub, cover, favorite, seed, onOpen }: { name: string; sub: string; cover?: string; favorite?: boolean; seed?: string; onOpen: () => void }) {
  const { tintStyle } = useCoverTint(favorite ? null : cover);
  return <Press name="playlist-tile" onPress={onOpen} label={name} style={tintStyle}>
    <View dataSet={nm('playlist-tile-cover')}>
      {favorite ? <View dataSet={nm('playlist-tile-heart')}><Icon name="heart" size={96} color="#ff5a76" /></View>
        : <Art uri={cover} seed={seed || name} />}
    </View>
    <View dataSet={nm('playlist-tile-foot')}>
      <Text dataSet={nm('playlist-tile-name')} numberOfLines={1}>{name}</Text>
      <Text dataSet={nm('playlist-tile-sub')} numberOfLines={1}>{sub}</Text>
    </View>
  </Press>;
}

export function MyMusicScreen() {
  const nav = useNM2Nav(); const { playSong, current } = usePlayer(); const user = useUserMusic();
  const [tab, setTab] = useState('歌单');
  const allSongs = [...user.favorites, ...user.recents, ...user.playlists.flatMap(p => p.songs)];
  const artists = useMemo(() => [...new Set(allSongs.map(s => s.singer).filter(Boolean))].slice(0, 30), [user.tick]);
  const albums = useMemo(() => { const m = new Map<string, SongItem>(); allSongs.forEach(s => { if (s.albumName && !m.has(s.albumName)) m.set(s.albumName, s); }); return [...m.values()].slice(0, 30); }, [user.tick]);
  const quick = [
    { title: '最近播放', sub: `${user.recents.length} 首`, icon: 'history' as const, to: 'recent', tone: 'recent' },
    { title: '本地音乐', sub: '浏览器导入的本地音频', icon: 'download' as const, to: 'device', tone: 'local' },
    { title: '媒体库', sub: '公共 · 云 · 本机与第三方', icon: 'wave' as const, to: 'library', tone: 'media' },
  ];
  return <Page><Pills items={['歌单', '歌手', '专辑']} value={tab} onChange={setTab} />
    {tab === '歌单' ? <>
      <View dataSet={nm('mymusic-quick')}>{quick.map(q => <Press key={q.title} name="quick-card" variant={q.tone} onPress={() => nav.go(q.to)}>
        <View dataSet={nm('quick-top')}><Icon name={q.icon} size={24} color={GREEN} /></View>
        <View dataSet={nm('quick-copy')}><Text dataSet={nm('quick-title')}>{q.title}</Text><Text dataSet={nm('quick-sub')}>{q.sub}</Text></View>
      </Press>)}</View>
      <View dataSet={nm('mymusic-section')}>
        <View dataSet={nm('mymusic-head')}>
          <Text dataSet={nm('mymusic-title')}>我的歌单</Text>
          <Text dataSet={nm('mymusic-count')}>{user.playlists.length} 个</Text>
          <Press name="mymusic-import" onPress={() => nav.go('import')}><Icon name="add" size={14} color="#b3b3b3" /><Text dataSet={nm('mymusic-import-text')}>导入歌单</Text></Press>
        </View>
        <View dataSet={nm('playlist-grid')}>
          <PlaylistTile name="我喜欢的" sub={`${user.favorites.length} 首 · 收藏`} favorite onOpen={() => nav.go('favorites')} />
          {user.playlists.map(pl => <PlaylistTile key={pl.key} name={pl.name} sub={`${pl.total} 首 · 同步歌单`} cover={pl.img} seed={pl.key} onOpen={() => nav.go('playlist', { title: pl.name, songs: pl.songs, localId: pl.localId, cover: pl.img })} />)}
        </View>
      </View>
    </> : tab === '歌手' ? <Grid variant="six">{artists.map(n => <Press key={n} name="artist-card" onPress={() => nav.go('search', { q: n, mode: 'singer' })}><View dataSet={nm('artist-art')}><Art uri={allSongs.find(s => s.singer === n)?.img} icon="artist" round /></View><Text dataSet={nm('card-title')}>{n}</Text></Press>)}</Grid>
      : <Grid>{albums.map(s => <CoverCard key={s.albumName} item={{ id: s.albumId || s.albumName, name: s.albumName!, img: s.img, author: s.singer }} onOpen={() => nav.go('album', { id: s.albumId || s.albumName, name: s.albumName, img: s.img, singer: s.singer, source: s.source })} />)}</Grid>}
    <View style={{ height: 96 }} />
  </Page>;
}

export function LibraryScreen() {
  const nav = useNM2Nav(); const { token } = useApp(); const [tick, setTick] = useState(0);
  const accounts = providers.all();
  const [confirmDel, setConfirmDel] = useState<string | null>(null);
  const [connStats, setConnStats] = useState<Record<string, { albums: number; songs: number }>>({});
  useEffect(() => {
    let dead = false;
    void Promise.all(accounts.map(a => providerApi.libraryStats(a).then(s => [a.id, s] as const).catch(() => [a.id, null] as const)))
      .then(rows => {
        if (dead) return;
        const next: Record<string, { albums: number; songs: number }> = {};
        for (const [id, s] of rows) if (s) next[id] = s;
        setConnStats(next);
      });
    return () => { dead = true; };
  }, [accounts.map(a => a.id).join('|'), tick]); // eslint-disable-line react-hooks/exhaustive-deps
  const stats = useAsync(async () => {
    const [pub, cloud, pubSongs, device] = await Promise.all([
      token ? pubLib.summary().catch(() => null) : null,
      token ? cloudLib.home().catch(() => null) : null,
      token ? pubLib.songs('recent', 8).catch(() => null) : null,
      deviceSongsDetailed().catch(() => []),
    ]);
    return { pub, cloud, pubSongs, device };
  }, [token, tick], { pub: null, cloud: null, pubSongs: null, device: [] as SongItem[] });
  const pubCount = stats.data.pub?.scan?.songs || 0;
  const pubCovers = (stats.data.pubSongs?.songs || []).map(s => s.img || s.coverHttp).filter(Boolean).slice(0, 3) as string[];
  const cloudCovers = (stats.data.cloud?.recent || []).filter(s => s.hasCover).slice(0, 3).map(s => coverUrl(s.filename)).filter(Boolean) as string[];
  return <Page><Section title="曲库"><Grid variant="three">
      <MediaEntry title="公共曲库" kicker={`${pubCount} 首公共曲目`} sub={`${pubCount} 首公共曲目`} covers={pubCovers} tone="public" onPress={() => nav.go('public')} />
      <MediaEntry title={token ? '云曲库' : '登录后使用云曲库'} kicker="服务器个人音乐空间 · 缓存与下载" sub={token ? `${stats.data.cloud?.stats.songs || 0} 首 · 服务器` : '登录服务器账号后开启'} covers={cloudCovers} tone="cloud" onPress={() => nav.go(token ? 'cloud' : 'login')} />
      <MediaEntry title="本机音乐" kicker="浏览器导入 · 不上传服务器" sub="导入音频后离线可播" tone="local" onPress={() => nav.go('device')} />
    </Grid></Section>
    <Section title="第三方媒体库" actions={<>
      <Press name="lib-manage" onPress={() => nav.go('providers')}><Text dataSet={nm('lib-manage-text')}>管理连接</Text><Icon name="chevronright" size={13} color="#989898" /></Press>
      <Press name="lib-add" onPress={() => nav.go('provider')}><Icon name="add" size={15} color="#06130b" /><Text dataSet={nm('lib-add-text')}>添加媒体库</Text></Press>
    </>}>
      {accounts.length ? <View dataSet={nm('conn-grid')}>{accounts.map(a => {
        let host = a.base; try { host = new URL(a.base).host || host; } catch { /* keep raw */ }
        return <View key={a.id} dataSet={nm('conn-card')}>
          <Press name="conn-main" onPress={() => nav.go('provider', { id: a.id })}>
            <View dataSet={nm('conn-brand')}><BrandIcon name={a.type as any} size={30} /></View>
            <View dataSet={nm('conn-copy')}>
              <Text dataSet={nm('conn-name')}>{a.name}</Text>
              <Text dataSet={nm('conn-host')}>{host || '地址未填写'}</Text>
            </View>
          </Press>
          <View dataSet={nm('conn-foot')}>
            <Text dataSet={nm('conn-stat')}>{connStats[a.id] ? `${connStats[a.id].albums} 张专辑 · ${connStats[a.id].songs} 首歌曲` : '已保存 · 尚未读取内容'}</Text>
            <View dataSet={nm('conn-acts')}>
              <Press name="conn-act" onPress={() => nav.go('provider', { id: a.id })}><Text dataSet={nm('conn-act-text')}>连接设置</Text></Press>
              <Press name="conn-act" onPress={() => { if (confirmDel !== a.id) { setConfirmDel(a.id); return; } providers.remove(a.id); setConfirmDel(null); setTick(t => t + 1); }}>
                <Text dataSet={confirmDel === a.id ? nm('conn-danger') : nm('conn-act-text')}>{confirmDel === a.id ? '确认移除？' : '移除'}</Text>
              </Press>
            </View>
          </View>
        </View>;
      })}</View>
        : <View dataSet={nm('library-empty')}>
          <Icon name="server" size={28} color="#989898" />
          <Text dataSet={nm('library-empty-title')}>连接自己的音乐服务器</Text>
          <Text dataSet={nm('library-empty-sub')}>添加 Emby、Navidrome、WebDAV 等音乐来源</Text>
          <Press name="lib-add" onPress={() => nav.go('provider')}><Text dataSet={nm('lib-add-text')}>添加连接</Text></Press>
        </View>}
    </Section>
    <Press name="library-offline" onPress={() => nav.go('downloads')}>
      <Icon name="download" size={22} color="#b3b3b3" />
      <View dataSet={nm('library-offline-copy')}><Text dataSet={nm('library-offline-title')}>下载与缓存</Text><Text dataSet={nm('library-offline-sub')}>查看下载中、已完成的音乐</Text></View>
      <Icon name="chevronright" size={16} color="#737373" />
    </Press>
    <View style={{ height: 96 }} />
  </Page>;
}
function MediaEntry({ title, kicker, sub, wave, covers, tone, onPress }: { title: string; kicker: string; sub: string; wave?: boolean; covers?: string[]; tone: 'public' | 'cloud' | 'local'; onPress: () => void }) {
  return <Press name="media-entry" variant={tone} onPress={onPress} label={title}>
    <View dataSet={nm('media-entry-copy')}>
      <Text dataSet={nm('media-entry-kicker')}>{kicker}</Text>
      <Text dataSet={nm('media-entry-title')}>{title}</Text>
      <Text dataSet={nm('media-entry-sub')}>{sub}</Text>
    </View>
    {tone === 'local' ? <View dataSet={nm('media-entry-icon')}><Icon name="wave" size={42} color="#b3b3b3" /></View>
      : covers?.length ? <View dataSet={nm('lib-art-stack')}>{covers.map((u, i) => <View key={`${u}${i}`} dataSet={nm('lib-art', `s${i}`)}><Art uri={u} /></View>)}</View> : null}
  </Press>;
}

export function ServerLibraryScreen({ kind }: { kind: 'public' | 'cloud' }) {
  const nav = useNM2Nav(); const { playSong, current } = usePlayer(); const lib = kind === 'public' ? 'public' : undefined;
  const emptyHome: CloudHome = { stats: { songs: 0, artists: 0, albums: 0, totalBytes: 0 }, albums: [], artists: [], recent: [], available: true, writable: false };
  const home = useAsync(async (): Promise<CloudHome> => {
    if (kind === 'public') {
      const [sum, s, al, ar] = await Promise.all([
        pubLib.summary(),
        pubLib.songs('recent', 100),
        pubLib.albums('newest', 60),
        pubLib.artists(0, 100),
      ]);
      return {
        stats: { songs: sum.scan?.songs || 0, artists: sum.scan?.artists || 0, albums: sum.scan?.albums || 0, totalBytes: sum.scan?.totalBytes || 0 },
        recent: s.songs || [],
        albums: al.albums || [],
        artists: ar.artists || [],
        available: true,
        writable: false,
      };
    }
    return cloudLib.home();
  }, [kind], emptyHome);
  const songs = home.data.recent.map(s => {
    const song = toSongItem(s, lib);
    if (kind === 'cloud' && !song.img && s.hasCover) song.img = coverUrl(s.filename);
    return song;
  });
  const title = kind === 'public' ? '公共曲库' : '云曲库';
  const unavailable = kind === 'cloud' && !home.loading && !home.error && !home.data.available;
  return <Page><PageHead title={title} sub={unavailable ? '账号尚未开启云曲库，请在服务器后台开启自定义音乐目录' : `${home.data.stats.songs || 0} 首 · ${home.data.stats.artists || 0} 位歌手 · ${home.data.stats.albums || 0} 张专辑`} right={<Button icon="refresh" title="刷新" onPress={home.reload} />} />
    <Section title="最近收录">{songs.length ? <SongList songs={songs} current={current} onPlay={playSong} onMore={nav.songMenu} /> : unavailable ? <Empty title="云曲库尚未开启" sub="在服务器后台为当前账号开启自定义音乐目录并授权写入后，即可上传和同步。" /> : <Empty loading={home.loading} title="曲库内容加载中" sub={home.error} />}</Section>
    {home.data.albums.length ? <Section title="专辑"><Grid>{home.data.albums.map(a => <CoverCard key={a.id} item={{ id: a.id, name: a.name, author: a.artist, total: a.songCount }} onOpen={() => nav.go('playlist', { title: a.name, libraryAlbum: a.id, lib, cover: a.coverFile || undefined })} />)}</Grid></Section> : null}
    {home.data.artists.length ? <Section title="歌手"><Grid variant="six">{home.data.artists.map(a => <Press key={a.id} name="artist-card" onPress={() => nav.go('search', { q: a.name })}><View dataSet={nm('artist-art')}><Art uri={a.coverFile || undefined} round icon="artist" /></View><Text dataSet={nm('card-title')}>{a.name}</Text><Text dataSet={nm('card-sub')}>{a.songCount} 首</Text></Press>)}</Grid></Section> : null}
  </Page>;
}

export function DeviceScreen() {
  const nav = useNM2Nav(); const { playSong, current } = usePlayer();
  const songs = useAsync(() => deviceSongsDetailed(), [], [] as SongItem[]);
  return <Page><PageHead title="本机音乐" sub="设备里的音频，无需上传即可播放" right={<Button icon="refresh" title="重新读取" onPress={songs.reload} />} />
    {songs.data.length ? <SongList songs={songs.data} current={current} onPlay={playSong} onMore={nav.songMenu} /> : <Empty loading={songs.loading} title="还没有本机音乐" sub={songs.error || '可通过设备导入或服务器媒体库添加音频'} />}</Page>;
}

type ProvKind = 'albums' | 'artists' | 'playlists';

// Web discovery 的 product-wall 卡：无底色无边框，封面 1.3、名称 17、副信息 13
function ProductCard({ name, cover, sub, seed, onOpen }: { name: string; cover?: string; sub?: string; seed?: string; onOpen: () => void }) {
  return <Press name="product-card" onPress={onOpen} label={name}>
    <View dataSet={nm('product-cover')}><Art uri={cover} seed={seed || name} /></View>
    <Text dataSet={nm('product-name')} numberOfLines={1}>{name}</Text>
    {sub ? <Text dataSet={nm('product-sub')} numberOfLines={1}>{sub}</Text> : null}
  </Press>;
}

// Web discovery 的 song-entry：54 封面 / 18 歌名 / 13 歌手·专辑 / 时长 / 更多
function ProductSong({ song, songs, onPlay, onMore }: {
  song: SongItem; songs: SongItem[]; onPlay: (s: SongItem, list?: SongItem[]) => void; onMore?: (s: SongItem) => void;
}) {
  return <View dataSet={nm('song-entry')}>
    <Press name="song-entry-main" onPress={() => onPlay(song, songs)} label={`${song.name} ${song.singer}`}>
      <View dataSet={nm('song-entry-cover')}><Art uri={song.img} seed={song.songmid || `${song.name}${song.singer}`} /></View>
      <View dataSet={nm('song-entry-copy')}>
        <Text dataSet={nm('song-entry-name')} numberOfLines={1}>{song.name}</Text>
        <Text dataSet={nm('song-entry-sub')} numberOfLines={1}>{[song.singer, song.albumName].filter(Boolean).join(' · ')}</Text>
      </View>
      <Text dataSet={nm('song-entry-time')}>{song.interval || ''}</Text>
    </Press>
    {onMore ? <IconButton icon="more" label="更多" size={18} onPress={() => onMore(song)} /> : null}
  </View>;
}

export function ProviderScreen() {
  const nav = useNM2Nav(); const { playSong, current } = usePlayer();
  const existing = nav.route.params?.id ? providers.get(nav.route.params.id) : null;
  const isWebdav = existing?.type === 'webdav';
  const [editing, setEditing] = useState(!existing);
  const [type, setType] = useState<keyof typeof PROVIDER_META>(existing?.type || 'navidrome');
  const [name, setName] = useState(existing?.name || ''); const [base, setBase] = useState(existing?.base || '');
  const [user, setUser] = useState(existing?.user || ''); const [pass, setPass] = useState(existing?.pass || '');
  const [busy, setBusy] = useState(false); const [tick, setTick] = useState(0);
  const [kind, setKind] = useState<ProvKind>(existing?.type === 'tingfeng' ? 'playlists' : 'albums');
  const [counts, setCounts] = useState<Partial<Record<ProvKind, number>>>({});
  const [q, setQ] = useState(''); const [searching, setSearching] = useState(false);
  const [results, setResults] = useState<SongItem[] | null>(null);
  const [wdPath, setWdPath] = useState('/');
  const [filter, setFilter] = useState(''); const [view, setView] = useState<'grid' | 'list'>('grid'); const [sortName, setSortName] = useState(false);
  const [switchOpen, setSwitchOpen] = useState(false);
  const searchRef = React.useRef<TextInput>(null);

  useEffect(() => {
    if (!existing || existing.type === 'webdav') return;
    if (existing.type === 'tingfeng') return; // 听风走 discovery 四段式，不显示分类 Tab/数量
    let dead = false;
    Promise.all([
      providerApi.albums(existing).then(l => l.length).catch(() => 0),
      providerApi.artists(existing).then(l => l.length).catch(() => 0),
      providerApi.playlists(existing).then(l => l.length).catch(() => 0),
    ]).then(([a, ar, p]) => { if (!dead) setCounts({ albums: a, artists: ar, playlists: p }); });
    return () => { dead = true; };
  }, [existing?.id, tick]); // eslint-disable-line react-hooks/exhaustive-deps

  const data = useAsync(async () => {
    if (!existing || existing.type === 'webdav') return null;
    if (kind === 'albums') return { kind, list: await providerApi.albums(existing) as unknown[] };
    if (kind === 'artists') return { kind, list: await providerApi.artists(existing) as unknown[] };
    return { kind, list: await providerApi.playlists(existing) as unknown[] };
  }, [existing?.id, kind, tick], null as null | { kind: ProvKind; list: any[] });

  const wd = useAsync(async () => {
    if (!existing || existing.type !== 'webdav') return null;
    return await providerApi.webdavList(existing, wdPath);
  }, [existing?.id, wdPath, tick], null as null | { dirs: { name: string; path: string }[]; songs: SongItem[] });

  // 听风「新歌速递」固定 8 首（Web discovery 第四段；其他源不展示）
  const news = useAsync(async () => {
    if (!existing || existing.type !== 'tingfeng') return [] as SongItem[];
    return await providerApi.newSongs(existing, 8);
  }, [existing?.id, tick], [] as SongItem[]);

  const save = async () => {
    if (!base.trim()) return nav.notify('请填写服务器地址'); setBusy(true);
    try {
      const acct: ProviderAcct = { id: existing?.id || `pv-${Date.now()}`, type: type as any, name: name.trim() || PROVIDER_META[type].label, base: base.trim(), user, pass };
      const connected = await providerApi.connect(acct); providers.save(connected || acct);
      nav.notify('媒体库已连接'); setEditing(false); setTick(t => t + 1);
      if (!existing) nav.go('provider', { id: acct.id });
    } catch (e) { nav.notify((e as Error)?.message || '连接失败'); } finally { setBusy(false); }
  };

  const doSearch = async () => {
    if (!existing) return; const kw = q.trim(); if (!kw) return;
    setSearching(true);
    try { setResults(await providerApi.search(existing, kw)); }
    catch (e) { nav.notify((e as Error)?.message || '搜索失败'); setResults([]); }
    finally { setSearching(false); }
  };

  const randomPlay = async () => {
    if (!existing) return;
    try {
      const list = await providerApi.randomSongs(existing, 100);
      if (!list.length) return nav.notify('媒体库里还没有可播放的歌曲');
      const shuffled = [...list].sort(() => Math.random() - 0.5);
      playSong(shuffled[0], shuffled);
    } catch (e) { nav.notify((e as Error)?.message || '随机播放失败'); }
  };

  // Web「播放全部」：我的音乐各分组 + 新歌速递合并，去重后一次性入队
  const playAll = async () => {
    if (!existing) return;
    try {
      let pls = (data.data?.list || []) as any[];
      if (!pls.length) pls = await providerApi.playlists(existing);
      const ids = pls.filter(p => /^(liked:|recent:|dl:|mine:)/.test(String(p.id))).map(p => String(p.id));
      const groups = await Promise.all(ids.map(id => providerApi.playlistSongs(existing, id).catch(() => [] as SongItem[])));
      const merged: SongItem[] = [];
      const seen = new Set<string>();
      for (const s of [...groups.flat(), ...news.data]) {
        const k = `${s.source}:${s.songmid}`;
        if (seen.has(k)) continue;
        seen.add(k); merged.push(s);
      }
      if (!merged.length) return nav.notify('媒体库里还没有可播放的歌曲');
      playSong(merged[0], merged);
    } catch (e) { nav.notify((e as Error)?.message || '播放全部失败'); }
  };

  if (existing && !editing) {
    const label = PROVIDER_META[existing.type]?.label || existing.type;
    let host = existing.base; try { host = new URL(existing.base).host || host; } catch { /* raw */ }
    const tabs: ProvKind[] = existing.type === 'tingfeng' ? ['playlists'] : ['albums', 'artists', 'playlists'];
    const LABEL: Record<ProvKind, string> = { albums: '专辑', artists: '歌手', playlists: '歌单' };
    const supportsSearch = ['navidrome', 'subsonic', 'emby', 'jellyfin', 'tingfeng'].includes(existing.type);
    const items = data.data?.list || [];
    const kw = filter.trim().toLowerCase();
    const shown = items
      .filter((it: any) => !kw || `${it.name || ''} ${it.artist || it.singer || ''}`.toLowerCase().includes(kw))
      .sort((a: any, b: any) => sortName ? String(a.name || '').localeCompare(String(b.name || ''), 'zh-CN') : 0);
    const emptyTitle = kw ? '没有匹配内容' : `暂无${LABEL[kind]}`;
    const emptySub = kw ? '试试其他名称。' : '连接正常但当前分类没有返回内容。';
    const openAlbum = async (a: any) => {
      try { const songs = await providerApi.albumSongs(existing, a.id); nav.go('playlist', { title: a.name, songs, cover: a.cover }); }
      catch (e) { nav.notify((e as Error)?.message || '专辑读取失败'); }
    };
    const openArtist = async (a: any) => {
      try {
        const albums = await providerApi.artistAlbums(existing, a.id);
        const all = (await Promise.all(albums.map(al => providerApi.albumSongs(existing, al.id).catch(() => [] as SongItem[])))).flat();
        nav.go('playlist', { title: a.name, songs: all, meta: `${albums.length} 张专辑 · ${all.length} 首`, cover: a.cover });
      } catch (e) { nav.notify((e as Error)?.message || '歌手读取失败'); }
    };
    const openPlaylist = async (pl: any) => {
      try { const songs = await providerApi.playlistSongs(existing, pl.id); nav.go('playlist', { title: pl.name, songs, cover: pl.cover }); }
      catch (e) { nav.notify((e as Error)?.message || '歌单读取失败'); }
    };
    const goWdp = (path: string) => { setResults(null); setFilter(''); setWdPath(path); };
    const parentWd = wdPath === '/' ? '/' : wdPath.replace(/\/[^\/]+\/?$/, '') || '/';
    const wdCount = wd.data ? `${wd.data.dirs.length} 个文件夹 · ${wd.data.songs.length} 首已读取歌曲` : '正在读取远程目录';
    const tools = (kind === 'albums' ? openAlbum : kind === 'artists' ? openArtist : openPlaylist);

    // 听风：对齐 Web provider-adapted[data-family=discovery] 四段式（我的音乐 / 推荐歌单 / 排行榜 / 新歌速递）
    if (existing.type === 'tingfeng') {
      const all = items as any[];
      const byId = (p: string) => all.find(it => String(it.id).startsWith(p));
      const mineOrder = ['dl:', 'liked:', 'recent:'];
      const mine = [...mineOrder.map(p => byId(p)).filter(Boolean), ...all.filter(it => String(it.id).startsWith('mine:'))] as any[];
      const recs = all.filter(it => String(it.id).startsWith('pl:'));
      const tops = all.filter(it => String(it.id).startsWith('top:'));
      const tfTitle = (p: any) => {
        const id = String(p.id);
        if (id === 'dl:') return '已下载';
        if (id === 'liked:') return '我喜欢';
        if (id === 'recent:') return '最近播放';
        return p.name;
      };
      const otherProvs = providers.all().filter(p => p.id !== existing.id);
      return <Page>
        <View dataSet={nm('source-head')}>
          <View dataSet={nm('source-logo')}><BrandIcon name={existing.type as any} size={48} /></View>
          <View dataSet={nm('source-title')}>
            <Text dataSet={nm('source-small')}>{label}</Text>
            <Text dataSet={nm('source-name')} numberOfLines={1}>{existing.name}</Text>
            <Text dataSet={nm('source-host')} numberOfLines={1}>{existing.base}</Text>
          </View>
          <View dataSet={nm('source-switch-wrap')}>
            <Press name="source-switch" onPress={() => setSwitchOpen(v => !v)} label="切换媒体库">
              <Text dataSet={nm('source-switch-text')} numberOfLines={1}>{existing.name}</Text>
              <Text dataSet={nm('source-switch-caret')}>▾</Text>
            </Press>
            {switchOpen ? <View dataSet={nm('source-switch-menu')}>
              {otherProvs.length ? otherProvs.map(p => <Press key={p.id} name="source-switch-item" onPress={() => { setSwitchOpen(false); nav.go('provider', { id: p.id }); }}>
                <Text dataSet={nm('source-switch-item-text')} numberOfLines={1}>{p.name}</Text>
              </Press>) : <Text dataSet={nm('source-switch-empty')}>没有其他媒体库</Text>}
            </View> : null}
          </View>
          <View dataSet={nm('source-actions')}>
            <Button primary icon="play" title="播放全部" onPress={playAll} />
            <Button icon="shuffle" title="随机播放" onPress={randomPlay} />
            <IconButton icon="search" label="搜索" onPress={() => searchRef.current?.focus()} />
            <IconButton icon="settings" label="连接设置" onPress={() => setEditing(true)} />
            <IconButton icon="refresh" label="刷新" onPress={() => setTick(t => t + 1)} />
          </View>
        </View>

        <View dataSet={nm('source-search')}>
          <Icon name="search" size={18} color="#989898" />
          <TextInput ref={searchRef} dataSet={nm('prov-search')} value={q} onChangeText={setQ}
            placeholder={`在 ${existing.name} 中搜索歌曲`} placeholderTextColor="#737373"
            autoCapitalize="none" autoCorrect={false} returnKeyType="search" onSubmitEditing={doSearch}
            style={{ flex: 1, minWidth: 0 }} />
          {searching ? <Text dataSet={nm('source-search-hint')}>搜索中…</Text> : null}
        </View>

        {results !== null ? <Section title={`搜索结果 · ${results.length} 首`} actions={<Press name="lib-manage" onPress={() => setResults(null)}><Text dataSet={nm('lib-manage-text')}>返回浏览</Text><Icon name="chevronright" size={13} color="#989898" /></Press>}>
          {results.length ? <SongList songs={results} current={current} onPlay={s => playSong(s, results)} onMore={nav.songMenu} />
            : <Empty title="没有找到歌曲" sub={`「${q.trim()}」在 ${existing.name} 中没有结果`} />}
        </Section> : data.loading && !all.length ? <Empty loading title="正在读取媒体库" />
          : data.error ? <Empty title="暂时无法读取媒体库" sub={data.error} action={<Button title="重试" onPress={() => setTick(t => t + 1)} />} />
            : <View dataSet={nm('provider-discovery')}>
              {mine.length ? <Section title="我的音乐">
                <View dataSet={nm('product-wall')}>{mine.map(p => <ProductCard key={p.id} name={tfTitle(p)} cover={p.cover} sub={p.songCount ? `${p.songCount} 首` : '0 首'} seed={p.id} onOpen={() => openPlaylist(p)} />)}</View>
              </Section> : null}
              {recs.length ? <Section title="推荐歌单">
                <View dataSet={nm('product-wall')}>{recs.map(p => <ProductCard key={p.id} name={p.name} cover={p.cover} sub={p.songCount ? `${p.songCount} 首` : undefined} seed={p.id} onOpen={() => openPlaylist(p)} />)}</View>
              </Section> : null}
              {tops.length ? <Section title="排行榜">
                <View dataSet={nm('product-wall')}>{tops.map(p => <ProductCard key={p.id} name={p.name} cover={p.cover} sub="排行榜" seed={p.id} onOpen={() => openPlaylist(p)} />)}</View>
              </Section> : null}
              {news.data.length || news.loading ? <Section title="新歌速递">
                {news.data.length ? <View dataSet={nm('song-entry-list')}>{news.data.map(s => <ProductSong key={`${s.source}:${s.songmid}`} song={s} songs={news.data} onPlay={playSong} onMore={nav.songMenu} />)}</View>
                  : <Empty loading title="正在读取新歌" />}
              </Section> : null}
            </View>}
      </Page>;
    }

    return <Page>
      <View dataSet={nm('prov-hero')}>
        <View dataSet={nm('prov-hero-art')}><BrandIcon name={existing.type as any} size={66} /></View>
        <View dataSet={nm('prov-hero-info')}>
          <Text dataSet={nm('prov-kicker')}>{isWebdav ? 'WEBDAV' : label.toUpperCase()}</Text>
          <Text dataSet={nm('prov-title')} numberOfLines={2}>{existing.name}</Text>
          <Text dataSet={nm('prov-desc')}>{isWebdav ? `WebDAV · ${wdCount}` : '按专辑、歌手和歌单浏览，或搜索库中的歌曲。'}</Text>
          <View dataSet={nm('prov-actions')}>
            <Button primary icon="play" title="随机播放" onPress={randomPlay} />
            <Button icon="refresh" title="刷新" onPress={() => setTick(t => t + 1)} />
            <Button title="连接设置" onPress={() => setEditing(true)} />
          </View>
        </View>
      </View>

      {!isWebdav && supportsSearch && <View dataSet={nm('prov-tools')}>
        <View dataSet={nm('prov-searchbox')}>
          <Icon name="search" size={16} color="#989898" />
          <TextInput dataSet={nm('prov-search')} value={q} onChangeText={setQ} placeholder="搜索此媒体库的歌曲"
            placeholderTextColor="#737373" autoCapitalize="none" autoCorrect={false} returnKeyType="search"
            onSubmitEditing={doSearch} style={{ flex: 1, minWidth: 0 }} />
        </View>
        <Button primary title={searching ? '搜索中…' : '搜索'} onPress={doSearch} disabled={searching || !q.trim()} />
      </View>}

      {!isWebdav && <View dataSet={nm('prov-tabs')}>
        <Pills items={tabs.map(k => ({ key: k, label: counts[k] != null ? `${LABEL[k]} ${counts[k]}` : LABEL[k] }))}
          value={kind} onChange={k => { setResults(null); setFilter(''); setKind(k as ProvKind); }} />
      </View>}

      {results !== null ? <Section title={`搜索结果 · ${results.length} 首`} actions={<Press name="lib-manage" onPress={() => setResults(null)}><Text dataSet={nm('lib-manage-text')}>返回浏览</Text><Icon name="chevronright" size={13} color="#989898" /></Press>}>
        {results.length ? <SongList songs={results} current={current} onPlay={s => playSong(s, results)} onMore={nav.songMenu} />
          : <Empty title="没有找到歌曲" sub={`「${q.trim()}」在 ${existing.name} 中没有结果`} />}
      </Section> : null}

      {results === null && isWebdav ? <>
        <View dataSet={nm('prov-path')}>
          <Press name="prov-up" onPress={() => goWdp(parentWd)}><Icon name="back" size={14} color="#b3b3b3" /><Text dataSet={nm('prov-path-up')}>上一级</Text></Press>
          <Text dataSet={nm('prov-path-text')} numberOfLines={1}>{wdPath}</Text>
        </View>
        {wd.loading ? <Empty loading title="正在读取目录" /> : wd.error ? <Empty title="暂时无法读取目录" sub={wd.error} action={<Button title="重试" onPress={() => setTick(t => t + 1)} />} /> : <>
          {wd.data?.dirs.length ? <Section title={`文件夹 · ${wd.data.dirs.length}`}><View dataSet={nm('prov-dirs')}>{wd.data.dirs.map(d => <Press key={d.path} name="prov-dir" onPress={() => goWdp(d.path)}><Icon name="folder" size={18} color={GREEN} /><Text dataSet={nm('prov-dir-name')} numberOfLines={1}>{d.name}</Text><Icon name="chevronright" size={14} color="#737373" /></Press>)}</View></Section> : null}
          {wd.data?.songs.length ? <Section title={`歌曲 · ${wd.data.songs.length}`}><SongList songs={wd.data.songs} current={current} onPlay={s => playSong(s, wd.data!.songs)} onMore={nav.songMenu} /></Section> : null}
          {!wd.data?.dirs.length && !wd.data?.songs.length ? <Empty title="这个文件夹是空的" sub="换一个目录看看" /> : null}
        </>}
      </> : null}

      {results === null && !isWebdav ? (data.loading && !items.length ? <Empty loading title="正在读取媒体库" />
        : data.error ? <Empty title="暂时无法读取媒体库" sub={data.error} action={<Button title="重试" onPress={() => setTick(t => t + 1)} />} />
        : <>
          <View dataSet={nm('prov-filter')}>
            <View dataSet={nm('prov-searchbox')} style={{ flex: 1, minWidth: 0 }}>
              <Icon name="search" size={15} color="#8f8f8f" />
              <TextInput dataSet={nm('prov-search')} value={filter} onChangeText={setFilter} placeholder="筛选已加载内容"
                placeholderTextColor="#737373" autoCapitalize="none" autoCorrect={false} style={{ flex: 1, minWidth: 0 }} />
            </View>
            <Button title="按名称" primary={sortName} onPress={() => setSortName(v => !v)} />
            <Button title={view === 'grid' ? '列表视图' : '封面视图'} onPress={() => setView(v => v === 'grid' ? 'list' : 'grid')} />
          </View>
          {shown.length ? (view === 'grid'
            ? (kind === 'artists'
              ? <Grid variant="six">{shown.map((a: any) => <Press key={a.id} name="artist-card" onPress={() => openArtist(a)}><View dataSet={nm('artist-art')}><Art uri={a.cover} round icon="artist" /></View><Text dataSet={nm('card-title')}>{a.name}</Text>{a.albumCount ? <Text dataSet={nm('card-sub')}>{a.albumCount} 张专辑</Text> : null}</Press>)}</Grid>
              : <Grid>{shown.map((it: any) => kind === 'albums'
                ? <CoverCard key={it.id} item={{ ...it, img: it.cover, author: it.artist, total: it.songCount }} onOpen={() => openAlbum(it)} />
                : <CoverCard key={it.id} item={{ id: it.id, name: it.name, img: it.cover, total: it.songCount, author: it.songCount ? `${it.songCount} 首` : undefined }} onOpen={() => openPlaylist(it)} />)}</Grid>)
            : <View dataSet={nm('prov-list')}>{shown.map((it: any) => <Press key={it.id} name="prov-list-row" onPress={() => tools(it)}>
                <View dataSet={nm('prov-list-art')}><Art uri={it.cover} round={kind === 'artists'} icon={kind === 'artists' ? 'artist' : 'music'} seed={it.id || it.name} /></View>
                <View dataSet={nm('prov-list-copy')}>
                  <Text dataSet={nm('prov-list-name')} numberOfLines={1}>{it.name}</Text>
                  <Text dataSet={nm('prov-list-sub')} numberOfLines={1}>{kind === 'artists' ? (it.albumCount ? `${it.albumCount} 张专辑` : '歌手') : (it.songCount ? `${it.songCount} 首` : LABEL[kind])}</Text>
                </View>
                <Icon name="chevronright" size={14} color="#737373" />
              </Press>)}</View>)
            : <Empty title={emptyTitle} sub={emptySub} />}
        </>) : null}
    </Page>;
  }

  return <Page><PageHead title={existing ? '编辑媒体库' : '添加媒体库'} sub="连接自己的音乐服务器，配置保存在本机" />
    <View dataSet={nm('form')}><Pills items={Object.entries(PROVIDER_META).slice(0, 12).map(([key, m]) => ({ key, label: m.label }))} value={type} onChange={k => setType(k as any)} />
      <Field label="显示名称" value={name} onChangeText={setName} placeholder={PROVIDER_META[type].label} /><Field label="服务器地址" value={base} onChangeText={setBase} placeholder={PROVIDER_META[type].placeholder} />
      <Field label="账号" value={user} onChangeText={setUser} placeholder="服务器账号" /><Field label="密码 / Token" value={pass} onChangeText={setPass} placeholder="登录凭据" secure />
      <View dataSet={nm('detail-actions')}><Button primary title={busy ? '正在连接…' : '测试并保存'} onPress={save} disabled={busy} /><Button title="取消" onPress={() => existing ? setEditing(false) : nav.back()} /></View>
    </View></Page>;
}

export function ProvidersScreen() {
  const nav = useNM2Nav(); const list = providers.all();
  return <Page><PageHead title="媒体库连接" sub="管理所有第三方音乐来源" right={<Button primary icon="add" title="添加连接" onPress={() => nav.go('provider')} />} />
    {list.length ? <Grid variant="two">{list.map(a => <Press key={a.id} name="setting-row" onPress={() => nav.go('provider', { id: a.id })}><View dataSet={nm('settings-icon')}><Icon name="server" size={20} color={GREEN} /></View><View dataSet={nm('setting-copy')}><Text dataSet={nm('setting-label')}>{a.name}</Text><Text dataSet={nm('setting-help')}>{PROVIDER_META[a.type]?.label} · {a.base}</Text></View><Icon name="chevronright" size={15} color="#737373" /></Press>)}</Grid> : <Empty title="还没有媒体库连接" />}
  </Page>;
}
