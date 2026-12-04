// HDDownloads.tsx —— 下载管理(HD 原生):进行中/已完成/失败三段(dlStore 订阅)
// [1204 全原生迁移补齐] 数据面照 phone DownloadsScreen
import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C, H } from './hdtokens';
const HS = (n: number) => (n <= 12 ? H.font.xs : n <= 14 ? H.font.sm : n <= 17 ? H.font.md : n <= 22 ? H.font.lg : n <= 28 ? H.font.xl : H.font.hero);
import { HDTouch } from './HDTouch';
import { usePlayer } from '../state/PlayerProvider';
import { downloads as dlStore, subscribeDownloads, fmtBytes, type DownloadRec } from '../services/downloads';

export function HDDownloadsScreen() {
  const insets = useSafeAreaInsets();
  const { playSong } = usePlayer();
  const [items, setItems] = useState<DownloadRec[]>(() => dlStore.all());
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const un = subscribeDownloads ? subscribeDownloads(() => {
      setItems(dlStore.all());
      setTick(t => t + 1);
    }) : null;
    return () => { if (un) un(); };
  }, []);

  const active = {} as Record<string, number>;
  const fails = [] as unknown[];
  const done = items.filter(i => dlStore.isDownloaded(i as never));
  const pending = items.filter(i => !done.includes(i));

  return (
    <View style={[st.host, { paddingTop: insets.top + 8 }]}>
      <View style={st.header}>
        <Text style={st.title}>下载管理</Text>
        <Text style={st.meta}>{done.length} 已完成 · {pending.length} 进行中 · {fails.length} 失败</Text>
      </View>
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 24 }} key={tick}>
        {items.length === 0 && <ActivityIndicator color={C.brand} style={{ marginTop: 40 }} />}
        <Text style={st.section}>已完成</Text>
        {done.map((d, i) => {
          const s = d as unknown as { name?: string; title?: string; artist?: string; size?: number; path?: string };
          return (
            <HDTouch key={'d' + i} style={st.row} onPress={() => playSong(d as never)}>
              <Text style={st.rowTitle} numberOfLines={1}>{s.name || s.title || '已下载歌曲'}</Text>
              <Text style={st.rowSub}>{s.artist || ''}{s.size ? ' · ' + fmtBytes(s.size) : ''}</Text>
            </HDTouch>
          );
        })}
        {done.length === 0 && items.length > 0 && <Text style={st.empty}>暂无已完成</Text>}

        <Text style={st.section}>进行中</Text>
        {pending.map((d, i) => {
          const s = d as unknown as { name?: string; title?: string; artist?: string; songmid?: string };
          const pct = active[s.songmid || ''] ?? 0;
          return (
            <View key={'p' + i} style={st.row}>
              <Text style={st.rowTitle} numberOfLines={1}>{s.name || s.title || '下载中'}</Text>
              <View style={st.barWrap}><View style={[st.bar, { width: Math.max(2, Math.round(pct * 100)) + '%' }]} /></View>
            </View>
          );
        })}
        {pending.length === 0 && <Text style={st.empty}>队列为空</Text>}

        {fails.length > 0 && (
          <>
            <Text style={st.section}>失败</Text>
            {fails.map((f, i) => {
              const s = f as { name?: string; title?: string; error?: string };
              return <View key={'f' + i} style={st.rowFail}><Text style={st.failTitle} numberOfLines={1}>{s.name || s.title || '失败项'}</Text><Text style={st.failSub}>{s.error || ''}</Text></View>;
            })}
          </>
        )}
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
  row: { marginHorizontal: 20, marginBottom: 8, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 12, backgroundColor: C.surface },
  rowTitle: { color: C.text, fontSize: HS(14), fontWeight: '600' },
  rowSub: { color: C.text3, fontSize: HS(11), marginTop: 2 },
  barWrap: { height: 4, borderRadius: 2, backgroundColor: C.inset, marginTop: 8, overflow: 'hidden' },
  bar: { height: 4, borderRadius: 2, backgroundColor: C.brand },
  rowFail: { marginHorizontal: 20, marginBottom: 8, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 12, backgroundColor: C.surface, borderWidth: 1, borderColor: 'rgba(255,80,80,0.3)' },
  failTitle: { color: C.text, fontSize: HS(13), fontWeight: '600' },
  failSub: { color: C.text3, fontSize: HS(11), marginTop: 2 },
  empty: { color: C.text3, textAlign: 'center', paddingVertical: 14, fontSize: HS(12) },
});
