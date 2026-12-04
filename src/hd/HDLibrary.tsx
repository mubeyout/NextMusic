// HDLibrary.tsx —— 媒体库(HD 原生):音源媒体库(providers.all) + 我的本地歌单(library.all)
// [1204 全原生迁移补齐] 对齐 phone MediaLibsScreen 数据面;行进 ProviderBrowseRoute 复用浏览页
import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Icon } from '../theme/Icon';
import { C, H } from './hdtokens';
const HS = (n: number) => (n <= 12 ? H.font.xs : n <= 14 ? H.font.sm : n <= 17 ? H.font.md : n <= 22 ? H.font.lg : n <= 28 ? H.font.xl : H.font.hero);
import { HDTouch } from './HDTouch';
import { HDSongRow } from './HDSongRow';
import { providers, PROVIDER_META } from '../services/providers';
import { library } from '../state/library';
import { usePlayer } from '../state/PlayerProvider';
import type { SongItem } from '../services/server';

type Acct = { id: string; type: string; name?: string };

export function HDLibrary() {
  const insets = useSafeAreaInsets();
  const nav = useNavigation() as { navigate: (s: string, p?: Record<string, unknown>) => void };
  const { playSong } = usePlayer();
  const [accts, setAccts] = useState<Acct[]>([]);
  const [plList, setPlList] = useState<{ id: string; name: string; songs: SongItem[] }[]>([]);

  const refresh = useCallback(() => {
    setAccts(providers.all() as Acct[]);
    setPlList((library.all() || []).map((p: { id: string; name: string; songs?: SongItem[] }) => ({ id: p.id, name: p.name, songs: (p.songs || []) as SongItem[] })));
  }, []);
  useEffect(refresh, [refresh]);

  return (
    <View style={[st.host, { paddingTop: insets.top + 8 }]}>
      <View style={st.header}>
        <Text style={st.title}>媒体库</Text>
        <Text style={st.meta}>{accts.length} 个音源 · {plList.length} 个歌单</Text>
      </View>
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}>
        <Text style={st.section}>音源媒体库</Text>
        {accts.map(a => {
          const label = (PROVIDER_META as Record<string, { label: string }>)[a.type]?.label || a.type;
          return (
            <HDTouch key={a.id} style={st.row} onPress={() => nav.navigate('ProviderBrowse', { acct: a })}>
              <View style={st.iconWrap}><Icon name="library" size={HS(20)} color={C.brand} /></View>
              <View style={st.rowBody}>
                <Text style={st.rowTitle} numberOfLines={1}>{a.name || label}</Text>
                <Text style={st.rowSub}>{label}</Text>
              </View>
              <Icon name="chevronright" size={HS(16)} color={C.text3} />
            </HDTouch>
          );
        })}
        {accts.length === 0 && <Text style={st.empty}>还没有音源媒体库(设置→音源管理添加)</Text>}

        <Text style={st.section}>我的歌单</Text>
        {plList.map(p => (
          <HDTouch key={p.id} style={st.row} onPress={() => nav.navigate('PlaylistDetail', { localId: p.id })}>
            <View style={st.iconWrap}><Icon name="queue" size={HS(20)} color={C.brand} /></View>
            <View style={st.rowBody}>
              <Text style={st.rowTitle} numberOfLines={1}>{p.name}</Text>
              <Text style={st.rowSub}>{p.songs.length} 首</Text>
            </View>
            <Icon name="chevronright" size={HS(16)} color={C.text3} />
          </HDTouch>
        ))}
        {plList.length === 0 && <Text style={st.empty}>暂无本地歌单</Text>}

        {plList.length > 0 && (
          <Text style={st.section}>最近歌单歌曲</Text>
        )}
        {plList.slice(0, 3).map(p => p.songs.slice(0, 3).map((s, i) => (
          <HDSongRow key={p.id + '_' + i} song={s} index={i + 1} onPress={() => playSong(s)} />
        )))}
      </ScrollView>
    </View>
  );
}

const st = StyleSheet.create({
  host: { flex: 1, backgroundColor: C.bg },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 12, gap: 12 },
  title: { color: C.text, fontSize: HS(20), fontWeight: '700' },
  meta: { color: C.text3, fontSize: HS(12) },
  section: { color: C.text2, fontSize: HS(13), fontWeight: '700', marginTop: 18, marginBottom: 8, paddingHorizontal: 20 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, marginHorizontal: 20, marginBottom: 8, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 12, backgroundColor: C.surface },
  iconWrap: { width: HS(38), height: HS(38), borderRadius: 10, backgroundColor: C.inset, alignItems: 'center', justifyContent: 'center' },
  rowBody: { flex: 1 },
  rowTitle: { color: C.text, fontSize: HS(14), fontWeight: '600' },
  rowSub: { color: C.text3, fontSize: HS(11), marginTop: 2 },
  empty: { color: C.text3, textAlign: 'center', paddingVertical: 18, fontSize: HS(12) },
});
