// HDDeviceMusic.tsx —— 本机音乐(HD 原生):本地乐库歌曲列表(library 设备库)+ 添加引导
// [1204 全原生迁移补齐] 数据面照 phone DeviceMusicScreen(library 共享态)
import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C, H } from './hdtokens';
const HS = (n: number) => (n <= 12 ? H.font.xs : n <= 14 ? H.font.sm : n <= 17 ? H.font.md : n <= 22 ? H.font.lg : n <= 28 ? H.font.xl : H.font.hero);
import { HDTouch } from './HDTouch';
import { HDSongRow } from './HDSongRow';
import { usePlayer } from '../state/PlayerProvider';
import { library } from '../state/library';
import type { SongItem } from '../services/server';

const DEVICE_KEY = '__device__';

export function HDDeviceMusicScreen() {
  const insets = useSafeAreaInsets();
  const { playSong } = usePlayer();
  const [songs, setSongs] = useState<SongItem[] | null>(null);
  const [limit, setLimit] = useState(40);

  useEffect(() => {
    let dead = false;
    const load = () => {
      try {
        const all = (library.all ? library.all() : []) as { id: string; songs?: SongItem[] }[];
        const dev = all.find(x => x.id === DEVICE_KEY);
        setSongs(((dev && dev.songs) || []) as SongItem[]);
      } catch (e) {
        if (!dead) setSongs([]);
      }
    };
    const t = setTimeout(load, 60);
    return () => { dead = true; clearTimeout(t); };
  }, []);

  return (
    <View style={[st.host, { paddingTop: insets.top + 8 }]}>
      <View style={st.header}>
        <Text style={st.title}>本机音乐</Text>
        <Text style={st.meta}>{songs ? songs.length + ' 首' : '读取中…'}</Text>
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
          <HDSongRow key={String(s.songmid || i)} song={s} index={i + 1} onPress={() => playSong(s)} />
        ))}
        {songs !== null && songs.length === 0 && (
          <View style={st.emptyBox}>
            <Text style={st.empty}>本机乐库为空</Text>
            <Text style={st.hint}>在手机版「我的→本机音乐」扫描导入,乐库云端同源共享后此处可见</Text>
          </View>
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
  emptyBox: { alignItems: 'center', marginTop: 80, paddingHorizontal: 40 },
  empty: { color: C.text2, fontSize: HS(15), fontWeight: '600' },
  hint: { color: C.text3, fontSize: HS(12), marginTop: 10, textAlign: 'center', lineHeight: HS(18) },
});
