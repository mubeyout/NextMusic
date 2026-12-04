// CarBoards.tsx —— 车机榜单页（1:1 对齐 CAR 原型 renderBoardGallery）
// 结构：来源胶囊（右对齐首行）→ 榜单分区头（榜名 + 数量 + 搜索框）→ 4 列榜单卡
import React, { useEffect, useState } from 'react';
import { ScrollView, Text, TextInput, View } from 'react-native';
import { Icon } from '../theme/Icon';
import { lxapi } from '../services/lxapi';
import { useNM2Nav } from '../hdnext/router';
import { CarPill, type CarCtx } from './cards';
import { CarBoardCard } from './pagecards';
import { carColors } from './carmetrics';
import { BOARD, PAGE, SECTION, wallCols, wallWidth } from './carpage';

export const BOARD_SOURCES = [
  { key: 'kg', label: '酷狗' }, { key: 'kw', label: '酷我' }, { key: 'wy', label: '网易' },
  { key: 'tx', label: 'QQ音乐' }, { key: 'mg', label: '咪咕' },
];

type Board = { id?: string; bangid?: string; name?: string };

/** 榜单画廊：来源胶囊 + 分区头（榜名 + 数量 + 搜索）+ 4 列榜单卡
 *  sourceSlot: right=来源胶囊右对齐独占首行（榜单页）｜inline=来源胶囊独占一行左对齐（探索页榜单 tab）｜none=无来源胶囊 */
export function CarBoardGallery({ ctx, sourceSlot = 'none', innerW }: {
  ctx: CarCtx & { contentW: number }; sourceSlot?: 'right' | 'inline' | 'none'; innerW?: number;
}) {
  const { M, contentW } = ctx; const c = carColors();
  const nav = useNM2Nav();
  const [src, setSrc] = useState('kg');
  const [q, setQ] = useState('');
  const [boards, setBoards] = useState<Board[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let dead = false;
    setLoading(true); setQ('');
    lxapi.leaderboardBoards(src).then(list => {
      if (dead) return;
      setBoards((list || []) as Board[]); setLoading(false);
    }).catch(() => { if (!dead) { setBoards([]); setLoading(false); } });
    return () => { dead = true; };
  }, [src]);

  const label = BOARD_SOURCES.find(s => s.key === src)?.label || src;
  const list = boards.filter(b => !q.trim() || (b.name || '').includes(q.trim()));
  const availW = innerW ?? contentW - PAGE.padX * 2;
  const cols = wallCols(availW, BOARD.min, BOARD.gap);
  const cardW = wallWidth(availW, cols, BOARD.gap);

  const sources = (
    <View style={{
      flexDirection: 'row', alignItems: 'center', gap: M.pillGap, minHeight: M.pillH,
      justifyContent: sourceSlot === 'right' ? 'flex-end' : 'flex-start',
      marginBottom: sourceSlot === 'right' ? PAGE.afterTabs : PAGE.secMb,
    }}>
      {BOARD_SOURCES.map(s => (
        <CarPill key={s.key} label={s.label} on={src === s.key} ctx={ctx} onPress={() => setSrc(s.key)} />
      ))}
    </View>
  );

  return (
    <View style={{ flex: 1 }}>
      {sourceSlot !== 'none' ? sources : null}

      {/* 分区头：榜名 + 数量 + 搜索框 */}
      <View style={{
        flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 54,
        marginTop: sourceSlot === 'none' ? PAGE.secMt : 0, marginBottom: PAGE.secMb,
      }}>
        <Text style={{ color: c.text, fontSize: SECTION.h2Fs, lineHeight: SECTION.h2Lh, fontWeight: '700' }}>{label}榜单</Text>
        <Text style={{ color: c.text2, fontSize: SECTION.noteFs }}>{list.length} 个</Text>
        <View style={{
          marginLeft: 'auto', width: 260, height: 54, borderRadius: 10, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 10,
          backgroundColor: c.surface, borderWidth: 1, borderColor: c.border,
        }}>
          <Icon name="search" size={18} color={c.text3} />
          <TextInput
            value={q} onChangeText={setQ} placeholder="搜索榜单名称" placeholderTextColor={c.text3}
            style={{ flex: 1, color: c.text, fontSize: 18, height: '100%', padding: 0 }} returnKeyType="search"
          />
        </View>
      </View>

      {/* 榜单卡墙 */}
      {list.length ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: BOARD.gap }}>
          {list.map((b, i) => (
            <CarBoardCard key={`${b.id || b.bangid || b.name}`} name={b.name || '榜单'} source={label} tone={i}
              onPress={() => nav.go('playlist', { title: b.name, boardId: b.bangid || b.id, source: src, meta: '实时榜单' })}
              width={cardW} />
          ))}
        </View>
      ) : (
        <View style={{ minHeight: 160, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: c.text2, fontSize: 18 }}>{loading ? '榜单加载中…' : q.trim() ? '没有匹配的榜单' : '暂时没有榜单数据'}</Text>
        </View>
      )}
    </View>
  );
}

/** 榜单页：来源胶囊右对齐在首行（原型的 .ux-head-tools 位） */
export function CarBoards({ ctx }: { ctx: CarCtx & { contentW: number } }) {
  const { contentW } = ctx;
  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 2, paddingBottom: 28 }} showsVerticalScrollIndicator={false}>
      <CarBoardGallery ctx={ctx} sourceSlot="right" innerW={contentW - PAGE.padX * 2} />
    </ScrollView>
  );
}
