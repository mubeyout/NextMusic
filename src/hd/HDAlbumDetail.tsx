// HDAlbumDetail.tsx —— 专辑详情(HD 原生):专辑封面头 + 全曲 HDSongRow(api.albumSongs)
// [1204 全原生迁移补齐] 数据面照 phone AlbumDetailScreen
import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, Image } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRoute } from '@react-navigation/native';
import { C, H } from './hdtokens';
const HS = (n: number) => (n <= 12 ? H.font.xs : n <= 14 ? H.font.sm : n <= 17 ? H.font.md : n <= 22 ? H.font.lg : n <= 28 ? H.font.xl : H.font.hero);
import { HDSongRow } from './HDSongRow';
import { usePlayer } from '../state/PlayerProvider';
import { api, type SongItem } from '../services/server';

type Album = { id: string; name: string; img?: string; artist?: string; publishTime?: string; source?: string };
type Params = { album?: Album };

export function HDAlbumDetailScreen() {
  const insets = useSafeAreaInsets();
  const route = useRoute();
  const p = (route.params || {}) as Params;
  const album = p.album;
  const { playSong } = usePlayer();
  const [songs, setSongs] = useState<SongItem[] | null>(null);
  const [limit, setLimit] = useState(40);

  useEffect(() => {
    let dead = false;
    if (!album) { setSongs([]); return; }
    setSongs(null);
    api.albumSongs(album.id, album.source || 'wy')
      .then((s: unknown) => { if (!dead) setSongs((s || []) as SongItem[]); })
      .catch(() => { if (!dead) setSongs([]); });
    return () => { dead = true; };
  }, [album ? album.id : '']);

  if (!album) return <View style={[st.host, { paddingTop: insets.top }]}><Text style={st.empty}>参数缺失</Text></View>;

  return (
    <View style={[st.host, { paddingTop: insets.top + 8 }]}>
      <View style={st.header}>
        {album.img ? <Image source={{ uri: album.img }} style={st.cover} /> : <View style={[st.cover, st.coverFallback]}><Text style={st.coverTxt}>{(album.name || '?')[0]}</Text></View>}
        <View style={st.headerBody}>
          <Text style={st.label}>专辑</Text>
          <Text style={st.title} numberOfLines={2}>{album.name}</Text>
          <Text style={st.meta} numberOfLines={1}>{[album.artist, album.publishTime].filter(Boolean).join(' · ')}</Text>
        </View>
        {songs && songs.length > 0 && (
          <View style={st.playAll} />
        )}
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
        {songs !== null && songs.length > 0 && (
          <Text style={st.count}>{songs.length} 首 · 点击首行播放全辑</Text>
        )}
        {(songs || []).slice(0, limit).map((s, i) => (
          <HDSongRow key={String(s.songmid || i)} song={s} index={i + 1} onPress={() => playSong(s)} />
        ))}
        {songs !== null && songs.length === 0 && <Text style={st.empty}>暂无歌曲(或音源不可用)</Text>}
      </ScrollView>
    </View>
  );
}

const st = StyleSheet.create({
  host: { flex: 1, backgroundColor: C.bg },
  header: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 20, paddingVertical: 14 },
  cover: { width: HS(76), height: HS(76), borderRadius: 10 },
  coverFallback: { backgroundColor: C.inset, alignItems: 'center', justifyContent: 'center' },
  coverTxt: { color: C.brand, fontSize: HS(26), fontWeight: '700' },
  headerBody: { flex: 1 },
  label: { color: C.brand, fontSize: HS(11), fontWeight: '700', textTransform: 'uppercase' },
  title: { color: C.text, fontSize: HS(20), fontWeight: '700', marginTop: 2 },
  meta: { color: C.text3, fontSize: HS(12), marginTop: 4 },
  playAll: { width: HS(10) },
  count: { color: C.text3, fontSize: HS(12), paddingHorizontal: 20, paddingVertical: 8 },
  empty: { color: C.text3, textAlign: 'center', marginTop: 80, fontSize: HS(14) },
});
