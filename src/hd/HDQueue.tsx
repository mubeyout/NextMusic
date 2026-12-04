// HDQueue.tsx —— 播放队列(HD 原生):当前播放卡 + 队列行列表(HDSongRow),D-pad 可导航
// [1204 全原生迁移补齐] sanin1 线丢失屏重写:数据源=usePlayer().queue
import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '../theme/Icon';
import { C, H } from './hdtokens';
const HS = (n: number) => (n <= 12 ? H.font.xs : n <= 14 ? H.font.sm : n <= 17 ? H.font.md : n <= 22 ? H.font.lg : n <= 28 ? H.font.xl : H.font.hero);
import { HDTouch } from './HDTouch';
import { HDSongRow } from './HDSongRow';
import { usePlayer, type QueueTrack } from '../state/PlayerProvider';
import { toast } from '../components/Dialog';

export function HDQueueScreen() {
  const insets = useSafeAreaInsets();
  const [limit, setLimit] = useState(40);
  const { queue, current, playSong, clearQueue } = usePlayer();

  const upcoming: QueueTrack[] = current ? queue.filter(t => t.songmid !== current.songmid) : queue;
  const shown = upcoming.slice(0, limit);

  return (
    <View style={[st.host, { paddingTop: insets.top + 8 }]}>
      <View style={st.header}>
        <Text style={st.title}>播放队列</Text>
        <Text style={st.meta}>{queue.length} 首</Text>
        {queue.length > 0 && (
          <HDTouch style={st.clear} onPress={() => { clearQueue(); toast('队列已清空'); }}>
            <Icon name="trash" size={HS(16)} color={C.text2} />
            <Text style={st.clearTxt}>清空</Text>
          </HDTouch>
        )}
      </View>
      <ScrollView
        style={st.scroll}
        contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
        onScroll={(e) => {
          const c = e.nativeEvent;
          if (c.layoutMeasurement.height + c.contentOffset.y > c.contentSize.height - 500 && limit < upcoming.length) {
            setLimit(n => n + 40);
          }
        }}
        scrollEventThrottle={120}
      >
        {current && (
          <View style={st.nowCard}>
            <Icon name="play" size={HS(14)} color={C.brand} />
            <Text style={st.nowTxt} numberOfLines={1}>{current.name || '正在播放'}</Text>
            <Text style={st.nowArtist} numberOfLines={1}>{'· 播放中'}</Text>
          </View>
        )}
        {shown.map((t, i) => (
          <HDSongRow
            key={(t.uid ? String(t.uid) : String(t.songmid)) + '_' + i}
            song={t as never}
            index={i + 1}
            onPress={() => playSong(t as never)}
            playing={false}
            showAlbum
          />
        ))}
        {upcoming.length === 0 && !current && (
          <Text style={st.empty}>队列为空</Text>
        )}
        {limit < upcoming.length && (
          <Text style={st.more}>滚动加载更多 {limit}/{upcoming.length}</Text>
        )}
      </ScrollView>
    </View>
  );
}

const st = StyleSheet.create({
  host: { flex: 1, backgroundColor: C.bg },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 12, gap: 12 },
  title: { color: C.text, fontSize: HS(20), fontWeight: '700' },
  meta: { color: C.text3, fontSize: HS(13) },
  clear: { marginLeft: 'auto', flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8, backgroundColor: C.inset },
  clearTxt: { color: C.text2, fontSize: HS(12) },
  scroll: { flex: 1 },
  nowCard: { flexDirection: 'row', alignItems: 'center', gap: 10, marginHorizontal: 20, marginBottom: 10, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 12, backgroundColor: C.surface },
  nowTxt: { color: C.brand, fontSize: HS(14), fontWeight: '600', flex: 1 },
  nowArtist: { color: C.text3, fontSize: HS(12) },
  empty: { color: C.text3, textAlign: 'center', marginTop: 80, fontSize: HS(14) },
  more: { color: C.text3, textAlign: 'center', paddingVertical: 14, fontSize: HS(12) },
});
