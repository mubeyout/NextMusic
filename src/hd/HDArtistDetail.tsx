// HDArtistDetail.tsx —— 歌手详情(HD 原生):热门歌曲(HDSongRow)+ 专辑行;api.artistSongs/artistAlbums 带缓存
// [1204 全原生迁移补齐] 数据面照 phone ArtistDetailScreen(artCache 10min)
import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, Image } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRoute } from '@react-navigation/native';
import { C, H } from './hdtokens';
const HS = (n: number) => (n <= 12 ? H.font.xs : n <= 14 ? H.font.sm : n <= 17 ? H.font.md : n <= 22 ? H.font.lg : n <= 28 ? H.font.xl : H.font.hero);
import { HDTouch } from './HDTouch';
import { HDSongRow } from './HDSongRow';
import { api, type SongItem } from '../services/server';

type Artist = { id: string; name: string; img?: string; source?: string };
type Album = { id: string; name: string; img?: string; publishTime?: string };
type Params = { artist?: Artist };
const cache = new Map<string, { at: number; songs: SongItem[]; albums: Album[] }>();

export function HDArtistDetailScreen() {
  const insets = useSafeAreaInsets();
  const route = useRoute();
  const p = (route.params || {}) as Params;
  const artist = p.artist;
  const [songs, setSongs] = useState<SongItem[] | null>(null);
  const [albums, setAlbums] = useState<Album[]>([]);
  const [limit, setLimit] = useState(40);

  useEffect(() => {
    let dead = false;
    if (!artist) { setSongs([]); return; }
    const key = artist.source + '_' + artist.id;
    const hit = cache.get(key);
    if (hit && Date.now() - hit.at < 600000) { setSongs(hit.songs); setAlbums(hit.albums); return; }
    setSongs(null);
    Promise.all([
      api.artistSongs(artist.id, artist.source || 'wy').catch(() => [] as never),
      api.artistAlbums(artist.id, artist.source || 'wy').catch(() => [] as never),
    ]).then((res: unknown[]) => {
      if (dead) return;
      const s = (res[0] || []) as SongItem[];
      const al = (res[1] || []) as Album[];
      cache.set(key, { at: Date.now(), songs: s, albums: al });
      setSongs(s); setAlbums(al);
    }).catch(() => { if (!dead) setSongs([]); });
    return () => { dead = true; };
  }, [artist ? artist.id : '']);

  if (!artist) return <View style={[st.host, { paddingTop: insets.top }]}><Text style={st.empty}>参数缺失</Text></View>;

  return (
    <View style={[st.host, { paddingTop: insets.top + 8 }]}>
      <View style={st.header}>
        {artist.img ? <Image source={{ uri: artist.img }} style={st.avatar} /> : <View style={[st.avatar, st.avatarFallback]}><Text style={st.avatarTxt}>{artist.name[0] || '?'}</Text></View>}
        <View style={st.headerBody}>
          <Text style={st.title} numberOfLines={1}>{artist.name}</Text>
          <Text style={st.meta}>{songs ? songs.length + ' 首热门歌曲' : '加载中…'}{albums.length ? ' · ' + albums.length + ' 张专辑' : ''}</Text>
        </View>
      </View>
      <ScrollView
        contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
        onScroll={(e) => {
          const c = e.nativeEvent;
          if (songs && c.layoutMeasurement.height + c.contentOffset.y > c.contentSize.height - 500 && limit < songs.length) setLimit(n => n + 40);
        }}
        scrollEventThrottle={120}
      >
        {songs === null && <ActivityIndicator color={C.brand} style={{ marginTop: 60 }} />}
        {(songs || []).slice(0, limit).map((s, i) => (
          <HDSongRow key={String(s.songmid || i)} song={s} index={i + 1} />
        ))}
        {albums.length > 0 && <Text style={st.section}>专辑</Text>}
        {albums.map(a => (
          <HDTouch key={a.id} style={st.albumRow}>
            {a.img ? <Image source={{ uri: a.img }} style={st.albumCover} /> : <View style={[st.albumCover, st.avatarFallback]}><Icon19 /></View>}
            <View style={st.rowBody}>
              <Text style={st.rowTitle} numberOfLines={1}>{a.name}</Text>
              <Text style={st.rowSub}>{a.publishTime || ''}</Text>
            </View>
          </HDTouch>
        ))}
      </ScrollView>
    </View>
  );
}

function Icon19() { return null; }

const st = StyleSheet.create({
  host: { flex: 1, backgroundColor: C.bg },
  header: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 20, paddingVertical: 14 },
  avatar: { width: HS(64), height: HS(64), borderRadius: HS(32) },
  avatarFallback: { backgroundColor: C.inset, alignItems: 'center', justifyContent: 'center' },
  avatarTxt: { color: C.brand, fontSize: HS(24), fontWeight: '700' },
  headerBody: { flex: 1 },
  title: { color: C.text, fontSize: HS(22), fontWeight: '700' },
  meta: { color: C.text3, fontSize: HS(12), marginTop: 4 },
  section: { color: C.text2, fontSize: HS(13), fontWeight: '700', marginTop: 18, marginBottom: 8, paddingHorizontal: 20 },
  albumRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginHorizontal: 20, marginBottom: 8, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12, backgroundColor: C.surface },
  albumCover: { width: HS(44), height: HS(44), borderRadius: 8 },
  rowBody: { flex: 1 },
  rowTitle: { color: C.text, fontSize: HS(14), fontWeight: '600' },
  rowSub: { color: C.text3, fontSize: HS(11), marginTop: 2 },
  empty: { color: C.text3, textAlign: 'center', marginTop: 80, fontSize: HS(14) },
});
