// cards.tsx —— 车机卡片件（1:1 对齐 CAR 原型 car.css）
// recommend-card / car-resume / pill / section-head / shortcut；全部按 carmetrics 度量，颜色走共享 token。
import React from 'react';
import { Image, ScrollView, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { Icon, type IconName } from '../theme/Icon';
import { CarTouch } from './CarTouch';
import { TintLayer, tintBorderOr, tintRing, useCarTint } from './tintcard';
import { carColors, type CarMetrics } from './carmetrics';
import { C } from '../theme/tokens';
import { CAR, CAR_FS } from './cartokens';
import type { SongItem } from '../services/server';

export type CarCtx = { M: CarMetrics; K: number };

/** 封面（无图走品牌浅底 + 音符占位） */
export function CarArt({ uri, style, radius = 0, icon = 28 }: { uri?: string | null; style: StyleProp<ViewStyle>; radius?: number; icon?: number }) {
  const c = carColors();
  if (uri) return <Image source={{ uri }} style={[{ borderRadius: radius }, style as never]} resizeMode="cover" />;
  return (
    <View style={[{ borderRadius: radius, backgroundColor: c.surface2, alignItems: 'center', justifyContent: 'center' }, style]}>
      <Icon name="music" size={icon} color={c.text3} />
    </View>
  );
}

/** 筛选胶囊（原型 .home-filters button：h54/pad 24/r16/fs20，on=品牌底深字） */
export function CarPill({ label, on, onPress, ctx }: { label: string; on?: boolean; onPress: () => void; ctx: CarCtx }) {
  const { M } = ctx; const c = carColors();
  return (
    <CarTouch onPress={onPress} style={{
      height: M.pillH, paddingHorizontal: M.pillPadX, borderRadius: M.pillRadius,
      backgroundColor: on ? c.brand : c.surface, alignItems: 'center', justifyContent: 'center',
    }}>
      <Text style={{ color: on ? c.on : c.text2, fontSize: M.pillFs, fontWeight: on ? '700' : '500', lineHeight: Math.round(M.pillFs * 1.3) }}>{label}</Text>
    </CarTouch>
  );
}

/** 分区头（原型 .product-section：h2 26 + text-btn 18） */
export function CarSectionHead({ title, note, more, onMore, ctx }: { title: string; note?: string; more?: string; onMore?: () => void; ctx: CarCtx }) {
  const { M } = ctx; const c = carColors();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: M.secMinH, marginTop: M.secMt, marginBottom: M.secMb, gap: 14 }}>
      <Text style={{ color: c.text, fontSize: M.h2, fontWeight: '700', letterSpacing: -0.6 }}>{title}</Text>
      {note ? <Text style={{ color: c.text2, fontSize: M.meta }}>{note}</Text> : null}
      {more && onMore ? (
        <CarTouch onPress={onMore} style={{ marginLeft: 'auto', minHeight: M.textBtnMinH, paddingHorizontal: 12, borderRadius: 12, justifyContent: 'center' }}>
          <Text style={{ color: c.text2, fontSize: M.textBtnFs }}>{more}</Text>
        </CarTouch>
      ) : null}
    </View>
  );
}

/** 推荐卡（原型 .recommend-card：封面 1.15 + 名称 + 副行 + 封面右下播放钮；1204 起背景取封面色） */
export function CarRecCard({ title, meta, img, onPress, onPlay, ctx, width }: {
  title: string; meta?: string; img?: string | null; onPress: () => void; onPlay?: () => void; ctx: CarCtx; width?: number;
}) {
  const { M } = ctx; const c = carColors();
  const rgb = useCarTint(img); // [1204 统一] 封面取色背景（对齐 web nm2 grid 卡）
  return (
    <View style={{ width, borderWidth: 1, borderColor: tintBorderOr(rgb, 0.16, c.border), borderRadius: M.cardRadius, overflow: 'hidden', backgroundColor: c.surface }}>
      <TintLayer rgb={rgb} />
      <CarTouch onPress={onPress} style={{ width: '100%' }}>
        <View style={{ width: '100%' }}>
          <CarArt uri={img} style={{ width: '100%', aspectRatio: M.cardAspect }} />
          {onPlay ? (
            <CarTouch onPress={onPlay} style={{
              position: 'absolute', right: M.recPlayR, bottom: M.recPlayR, width: M.recPlay, height: M.recPlay, borderRadius: M.recPlay / 2,
              backgroundColor: '#111214bf', borderWidth: 1, borderColor: '#ffffff33', alignItems: 'center', justifyContent: 'center',
            }}>
              <Icon name="play" size={24} color="#ffffff" />
            </CarTouch>
          ) : null}
        </View>
        <View style={{ paddingTop: M.cardNamePadT, paddingHorizontal: M.cardNamePadX }}>
          <Text style={{ color: c.text, fontSize: M.title, fontWeight: '600', lineHeight: Math.round(M.title * 1.35) }} numberOfLines={1}>{title}</Text>
        </View>
        <View style={{ paddingTop: M.cardMetaPadT, paddingHorizontal: M.cardNamePadX, paddingBottom: M.cardMetaPadB }}>
          <Text style={{ color: c.text2, fontSize: M.meta, lineHeight: Math.round(M.meta * 1.35) }} numberOfLines={1}>{meta || ' '}</Text>
        </View>
      </CarTouch>
    </View>
  );
}

/** 最近播放续播条（原型 .car-resume：64 封面 + 标题/副行 + 播放钮；1204 起背景取封面色） */
export function CarResumeItem({ title, sub, img, onPress, ctx, width }: {
  title: string; sub?: string; img?: string | null; onPress: () => void; ctx: CarCtx; width?: number;
}) {
  const { M } = ctx; const c = carColors();
  const rgb = useCarTint(img); // [1204 统一] 封面取色背景（对齐 web nm2 recent-card 行卡）
  return (
    <CarTouch onPress={onPress} style={{
      width, flexDirection: 'row', alignItems: 'center', gap: M.resumeGap, padding: M.resumePad,
      backgroundColor: c.surface, borderWidth: 1, borderColor: tintBorderOr(rgb, 0.24, c.border), borderRadius: M.resumeRadius, overflow: 'hidden',
    }}>
      <TintLayer rgb={rgb} row />
      <CarArt uri={img} style={{ width: M.resumeImg, height: M.resumeImg }} radius={M.resumeImgRadius} icon={24} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={{ color: c.text, fontSize: M.resumeBFs, fontWeight: '600' }} numberOfLines={1}>{title}</Text>
        {sub ? <Text style={{ color: c.text2, fontSize: M.resumeSmallFs, marginTop: 6 }} numberOfLines={1}>{sub}</Text> : null}
      </View>
      <Icon name="play" size={24} color={c.text2} />
    </CarTouch>
  );
}

/** 横向单行轨：对齐 HD 的 .rail-x / .sys-single-row —— 不折行、横向滚动、隐藏滚动条。
 *  车机横屏宽度固定，卡片行一律走单行轨，超出部分左右滑，不再换行堆第二排。 */
export function CarRail({ children, gap = 18, snap, style, contentStyle }: {
  children: React.ReactNode; gap?: number; snap?: number; style?: StyleProp<ViewStyle>; contentStyle?: StyleProp<ViewStyle>;
}) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      showsVerticalScrollIndicator={false}
      bounces={false}
      overScrollMode="never"
      snapToInterval={snap}
      snapToAlignment={snap ? 'start' : undefined}
      decelerationRate={snap ? 'fast' : undefined}
      style={[{ flexGrow: 0 }, style]}
      contentContainerStyle={[{ flexDirection: 'row', gap }, contentStyle]}
    >
      {children}
    </ScrollView>
  );
}

/** 歌手圆图（原型 .artist-tile：圆图 + 名称；1204b 起圆环随封面取色，替换方卡形态） */
export function CarArtistTile({ uri, name, onPress, ctx, width, size = 64 }: {
  uri?: string | null; name: string; onPress: () => void; ctx: CarCtx; width?: number; size?: number;
}) {
  const { M } = ctx; const c = carColors();
  const rgb = useCarTint(uri);
  // 显式总高 = 圆图(size+6) + 间距10 + 名字行高：横向 rail 的视口高度在某些 Android 机型上只按首子节点测量，会把名字切掉
  const tileH = size + 6 + 10 + Math.round(M.title * 1.4);
  return (
    <CarTouch onPress={onPress} accessibilityLabel={name} style={{ width, height: tileH, alignItems: 'center' }}>
      <View style={[{ width: size + 6, height: size + 6, borderRadius: (size + 6) / 2, alignItems: 'center', justifyContent: 'center' }, tintRing(rgb, 0.44, 2)]}>
        <CarArt uri={uri} style={{ width: size, height: size }} radius={size / 2} icon={Math.round(size * 0.42)} />
      </View>
      <Text style={{ color: c.text, fontSize: M.title, fontWeight: '600', marginTop: 10, maxWidth: '100%', textAlign: 'center' }} numberOfLines={1}>{name}</Text>
    </CarTouch>
  );
}

/** 首页快捷卡（原型 .car-home-shortcut：图标块 + 标题 + 副行） */
export function CarShortcut({ icon, title, sub, tint, onPress, ctx, style }: {
  icon: IconName; title: string; sub: string; tint?: 'brand' | 'heart'; onPress: () => void; ctx: CarCtx; style?: StyleProp<ViewStyle>;
}) {
  const { M } = ctx; const c = carColors();
  return (
    <CarTouch onPress={onPress} style={[{
      flexDirection: M.shortcutColumn ? 'column' : 'row',
      alignItems: M.shortcutColumn ? 'flex-start' : 'center',
      justifyContent: M.shortcutColumn ? 'center' : 'flex-start',
      gap: M.shortcutGap, padding: M.shortcutPad, backgroundColor: c.surface,
      borderWidth: 1, borderColor: c.border, borderRadius: M.shortcutRadius, minWidth: 0,
    }, style]}>
      <View style={{
        width: M.shortcutIcon, height: M.shortcutIcon, borderRadius: M.shortcutIconRadius,
        backgroundColor: tint === 'heart' ? c.heartTint : c.brandTint, alignItems: 'center', justifyContent: 'center',
      }}>
        <Icon name={icon} size={M.shortcutIconSvg} color={tint === 'heart' ? c.heart : c.tabInk} />
      </View>
      <View style={{ minWidth: 0 }}>
        <Text style={{ color: c.text, fontSize: M.shortcutBFs, fontWeight: '600' }} numberOfLines={1}>{title}</Text>
        <Text style={{ color: c.text2, fontSize: M.shortcutSmallFs, marginTop: M.shortcutSmallMt }} numberOfLines={1}>{sub}</Text>
      </View>
    </CarTouch>
  );
}


// [1204 fix] CarSongRow re-add: 12-04 car refactor removed it from cards but 5 imports left; impl from sanin1 line
export function CarSongRow({ song, onPress, dense, tight }: { song: SongItem; onPress: () => void; dense?: boolean; tight?: boolean }) {
  return (
    <CarTouch onPress={onPress} style={tight ? st.songRowTight : dense ? st.songRowDense : st.songRow}>
      {song.img
        ? <Image source={{ uri: song.img }} style={tight ? st.songArtTight : dense ? st.songArtDense : st.songArt} />
        : <View style={[dense ? st.songArtDense : st.songArt, { backgroundColor: C.surface2, alignItems: 'center', justifyContent: 'center' }]}><Icon name="music" size={20} color={C.text3} /></View>}
      <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
        <Text style={st.songName} numberOfLines={1}>{song.name}</Text>
        <Text style={st.songSub} numberOfLines={1}>{song.singer}{song.albumName ? ` · ${song.albumName}` : ''}</Text>
      </View>
      {song.interval ? <Text style={st.songTime}>{song.interval}</Text> : null}
    </CarTouch>
  );
}

const st = {
  bigCard: { height: CAR.bigCard.h, borderRadius: CAR.bigCard.r, flexDirection: 'row' as const, alignItems: 'center' as const, paddingHorizontal: 24, gap: 16, flex: 1 },
  bigTexts: { flex: 1, gap: 5 },
  bigBadge: { color: '#FFFFFFCC', fontSize: CAR_FS.sub, fontWeight: '600' as const },
  bigTitle: { color: '#FFFFFF', fontSize: CAR_FS.title, fontWeight: '800' as const },
  bigSub: { color: '#FFFFFFA8', fontSize: CAR_FS.sub },
  bigPlay: { width: 42, height: 42, borderRadius: 21, backgroundColor: '#FFFFFF38', alignItems: 'center' as const, justifyContent: 'center' as const },
  recCard: { width: CAR.recCard.w, gap: 7 },
  recArt: { width: CAR.recCard.w, height: CAR.recCard.w, borderRadius: CAR.recCard.r },
  recPlay: { position: 'absolute' as const, right: 4, top: CAR.recCard.w - 46, width: 38, height: 38, borderRadius: 19, backgroundColor: '#00000066', alignItems: 'center' as const, justifyContent: 'center' as const },
  recName: { color: C.text, fontSize: CAR_FS.mini, fontWeight: '500' as const },
  recSub: { color: C.text3, fontSize: CAR_FS.mini },
  songRow: { height: CAR.songRow.h, flexDirection: 'row' as const, alignItems: 'center' as const, gap: 14, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.07)' }, // [v7.9] 64 密度行
  songArt: { width: CAR.songRow.art, height: CAR.songRow.art, borderRadius: CAR.songRow.r },
  songName: { color: C.text, fontSize: CAR_FS.body, fontWeight: '600' as const },
  songSub: { color: C.text3, fontSize: CAR_FS.mini },
  songTime: { color: C.text3, fontSize: CAR_FS.sub },
  // [v7.9 QQ对齐 1110] 紧凑档并入 64 密度行/148 竖卡
  bigCardDense: { height: 132, paddingHorizontal: 20, gap: 13 },
  songRowDense: { height: 60, gap: 12, borderBottomColor: 'rgba(255,255,255,0.07)' },
  songRowTight: { height: 52, gap: 10, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.07)' },
  songArtTight: { width: 40, height: 40, borderRadius: 8 },
  songArtDense: { width: 48, height: 48, borderRadius: 8 },
  recArtDense: { width: 148, height: 148, borderRadius: 12 },
  recPlayDense: { position: 'absolute' as const, right: 4, top: 78, width: 34, height: 34, borderRadius: 17, backgroundColor: '#00000066', alignItems: 'center' as const, justifyContent: 'center' as const },
};

const stCompat = StyleSheet.create({
    songRow: { height: CAR.songRow.h, flexDirection: 'row' as const, alignItems: 'center' as const, gap: 14, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.07)' },
    songRowDense: { height: 60, gap: 12, borderBottomColor: 'rgba(255,255,255,0.07)' },
    songRowTight: { height: 52, gap: 10, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.07)' },
});
