// HDComments.tsx —— 歌曲评论(HD 原生):当前曲评论列表(lxapi.comment),热度/最新切换
// [1204 全原生迁移补齐] 数据源对齐 phone CommentsScreen(current 曲 + lxapi.comment)
import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, TextInput } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C, H } from './hdtokens';
const HS = (n: number) => (n <= 12 ? H.font.xs : n <= 14 ? H.font.sm : n <= 17 ? H.font.md : n <= 22 ? H.font.lg : n <= 28 ? H.font.xl : H.font.hero);
import { HDTouch } from './HDTouch';
import { usePlayer } from '../state/PlayerProvider';
import { lxapi } from '../services/lxapi';
import { toast } from '../components/Dialog';

type Cmt = { user?: { nickname?: string }; content?: string; time?: number | string; likedCount?: number; nick?: string };

export function HDCommentsScreen() {
  const insets = useSafeAreaInsets();
  const { current } = usePlayer();
  const [sort, setSort] = useState<'hot' | 'new'>('hot');
  const [list, setList] = useState<Cmt[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [draft, setDraft] = useState('');

  useEffect(() => {
    let dead = false;
    if (!current) { setList([]); return; }
    setBusy(true); setList(null);
    lxapi.comment(current, sort, 1, 30)
      .then((r: unknown) => {
        if (dead) return;
        const j = (r || {}) as { comments?: Cmt[]; hotComments?: Cmt[]; data?: Cmt[] };
        setList((j.comments || j.hotComments || j.data || []) as Cmt[]);
      })
      .catch(() => { if (!dead) setList([]); })
      .finally(() => { if (!dead) setBusy(false); });
    return () => { dead = true; };
  }, [current ? current.songmid : '', sort]);

  return (
    <View style={[st.host, { paddingTop: insets.top + 8 }]}>
      <View style={st.header}>
        <Text style={st.title}>评论</Text>
        {current && <Text style={st.song} numberOfLines={1}>{current.name || '正在播放'}</Text>}
        <View style={st.tabs}>
          <HDTouch style={[st.tab, sort === 'hot' && st.tabOn]} onPress={() => setSort('hot')}><Text style={[st.tabTxt, sort === 'hot' && st.tabTxtOn]}>最热</Text></HDTouch>
          <HDTouch style={[st.tab, sort === 'new' && st.tabOn]} onPress={() => setSort('new')}><Text style={[st.tabTxt, sort === 'new' && st.tabTxtOn]}>最新</Text></HDTouch>
        </View>
      </View>
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}>
        {busy && <ActivityIndicator color={C.brand} style={{ marginTop: 60 }} />}
        {list && list.length === 0 && !busy && <Text style={st.empty}>{current ? '暂无评论' : '当前无播放歌曲'}</Text>}
        {(list || []).map((c, i) => (
          <View key={i} style={st.row}>
            <View style={st.avatar}><Text style={st.avatarTxt}>{((c.user && c.user.nickname) || c.nick || '访')[0] || '访'}</Text></View>
            <View style={st.body}>
              <Text style={st.nick}>{(c.user && c.user.nickname) || c.nick || '访客'}</Text>
              <Text style={st.content}>{c.content}</Text>
              <Text style={st.time}>{typeof c.time === 'number' ? new Date(c.time).toLocaleDateString() : (c.time || '')}{typeof c.likedCount === 'number' && c.likedCount > 0 ? ' · ♥ ' + c.likedCount : ''}</Text>
            </View>
          </View>
        ))}
      </ScrollView>
      {current && (
        <View style={[st.inputBar, { paddingBottom: insets.bottom + 10 }]}>
          <TextInput style={st.input} placeholder="发一条友善的评论" placeholderTextColor={C.text3} value={draft} onChangeText={setDraft} />
          <HDTouch style={st.send} onPress={() => { if (draft.trim()) { setDraft(''); toast('评论功能待接入'); } }}>
            <Text style={st.sendTxt}>发送</Text>
          </HDTouch>
        </View>
      )}
    </View>
  );
}

const st = StyleSheet.create({
  host: { flex: 1, backgroundColor: C.bg },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 12, gap: 12 },
  title: { color: C.text, fontSize: HS(20), fontWeight: '700' },
  song: { color: C.text3, fontSize: HS(12), flex: 1 },
  tabs: { flexDirection: 'row', gap: 8 },
  tab: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 8, backgroundColor: C.inset },
  tabOn: { backgroundColor: C.brand },
  tabTxt: { color: C.text2, fontSize: HS(12) },
  tabTxtOn: { color: C.bg, fontWeight: '700' },
  empty: { color: C.text3, textAlign: 'center', marginTop: 80, fontSize: HS(14) },
  row: { flexDirection: 'row', gap: 12, paddingHorizontal: 20, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: C.border },
  avatar: { width: HS(34), height: HS(34), borderRadius: HS(17), backgroundColor: C.inset, alignItems: 'center', justifyContent: 'center' },
  avatarTxt: { color: C.brand, fontSize: HS(14), fontWeight: '700' },
  body: { flex: 1 },
  nick: { color: C.text2, fontSize: HS(12), marginBottom: 4 },
  content: { color: C.text, fontSize: HS(13), lineHeight: HS(19) },
  time: { color: C.text3, fontSize: HS(11), marginTop: 4 },
  inputBar: { flexDirection: 'row', gap: 10, paddingHorizontal: 20, paddingTop: 10, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: C.border, backgroundColor: C.surface },
  input: { flex: 1, backgroundColor: C.inset, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 8, color: C.text, fontSize: HS(13) },
  send: { backgroundColor: C.brand, borderRadius: 10, paddingHorizontal: 18, justifyContent: 'center' },
  sendTxt: { color: C.bg, fontSize: HS(13), fontWeight: '700' },
});
