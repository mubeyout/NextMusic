// pagecards.tsx —— 车机内容页卡片件（探索/榜单/播客/我的/媒体库）
// 1:1 对齐 CAR 原型：尺寸与层级取自 probe 有效值（.work/car-ref/probe-1418x720-*.json）。
import React from 'react';
import { Image, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { Icon, type IconName } from '../theme/Icon';
import { CarTouch } from './CarTouch';
import { CarArt, type CarCtx } from './cards';
import { TintLayer, tintBorderOr, useCarTint } from './tintcard';
import { carColors } from './carmetrics';
import { BOARD, LIB, PODCAST, SONG, SHORTCUT, THEME } from './carpage';

type Art = any;
const artSrc = (a: Art) => (typeof a === 'string' ? { uri: a } : (a ?? undefined));

/** 主题卡（原型 .screen-genre）：封面铺满 + 双向渐变 + 左下 EN/CN */
export function CarThemeCard({ en, cn, art, onPress, width }: {
  en: string; cn: string; art: Art; onPress: () => void; width: number;
}) {
  const c = carColors();
  // 英文标签字距按卡宽自适应：窄卡（如电视紧凑档 138px）里 ELECTRONIC/CLASSICAL 这类长词按原型字距 2.56 会右端截断
  const enLs = Math.max(0.3, Math.min(THEME.enLs, (width - THEME.pad * 2 - en.length * THEME.enFs * 0.64) / en.length));
  return (
    <CarTouch onPress={onPress} style={{
      width, height: THEME.h, borderRadius: THEME.r, overflow: 'hidden',
      backgroundColor: THEME.bg, borderWidth: 1, borderColor: c.border,
    }}>
      <Image source={artSrc(art) as never} style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, opacity: THEME.coverOp }} resizeMode="cover" />
      <LinearGradient colors={THEME.shadeBottom} start={{ x: 0.5, y: 0 }} end={{ x: 0.5, y: 1 }} style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} />
      <LinearGradient colors={THEME.shadeLeft} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} />
      <Text style={{
        position: 'absolute', left: THEME.pad, top: THEME.enTop, color: '#ffffff',
        fontSize: THEME.enFs, lineHeight: THEME.enLh, fontWeight: '600', letterSpacing: enLs, opacity: THEME.enOp,
        maxWidth: width - THEME.pad * 2,
      }} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>{en}</Text>
      <Text style={{
        position: 'absolute', left: THEME.pad, bottom: THEME.cnBottom, color: '#ffffff',
        fontSize: THEME.cnFs, lineHeight: THEME.cnLh, fontWeight: '700',
      }} numberOfLines={1}>{cn}</Text>
    </CarTouch>
  );
}

/** 精选歌卡（原型 .song-entry：封面 1.15 + 时长角标 + 歌名/歌手 + 更多；1204 起背景取封面色） */
export function CarSongCard({ title, sub, art, dur, current, onPress, onMore, width }: {
  title: string; sub?: string; art?: string | null; dur?: string; current?: boolean;
  onPress: () => void; onMore?: () => void; width: number;
}) {
  const c = carColors();
  const rgb = useCarTint(art); // [1204 统一] 封面取色背景（对齐 web nm2 grid song-card）；当前播放态仍用品牌色描边
  return (
    <View style={{ width, borderRadius: SONG.r, overflow: 'hidden', backgroundColor: c.surface, borderWidth: 1, borderColor: current ? c.brand : tintBorderOr(rgb, 0.16, c.border) }}>
      <TintLayer rgb={rgb} />
      <CarTouch onPress={onPress} style={{ width: '100%' }}>
        <View style={{ width: '100%' }}>
          <CarArt uri={art} style={{ width: '100%', aspectRatio: SONG.coverAspect }} radius={12} />
          {dur ? (
            <View style={{
              position: 'absolute', right: SONG.durInset, top: SONG.durInset, paddingVertical: SONG.durPv, paddingHorizontal: SONG.durPh,
              borderRadius: SONG.durR, backgroundColor: SONG.durBg,
            }}>
              <Text style={{ color: '#90959c', fontSize: SONG.durFs, lineHeight: SONG.durLh }}>{dur}</Text>
            </View>
          ) : null}
        </View>
        <View style={{ paddingTop: SONG.titlePadT, paddingRight: SONG.titlePadR, paddingBottom: SONG.titlePadB, paddingLeft: SONG.titlePadL }}>
          <Text style={{ color: current ? c.brand : c.text, fontSize: SONG.titleFs, lineHeight: SONG.titleLh, fontWeight: '600' }} numberOfLines={1}>{title}</Text>
          {sub ? <Text style={{ color: c.text3, fontSize: SONG.subFs, lineHeight: SONG.subLh, marginTop: 2 }} numberOfLines={1}>{sub}</Text> : null}
        </View>
      </CarTouch>
      {onMore ? (
        <CarTouch onPress={onMore} accessibilityLabel="更多操作" style={{
          position: 'absolute', right: SONG.addInsetR, bottom: SONG.addInsetB, width: SONG.addW, height: SONG.addH,
          alignItems: 'center', justifyContent: 'center',
        }}>
          <Icon name="more" size={17} color={c.text2} />
        </CarTouch>
      ) : null}
    </View>
  );
}

/** 榜单卡（原型 .board-directory-card）：渐变画区 + 榜单名 + 底栏 */
export function CarBoardCard({ name, source, tone, onPress, width }: {
  name: string; source: string; tone: number; onPress: () => void; width: number;
}) {
  const c = carColors();
  const [a, b] = BOARD.tones[tone % BOARD.tones.length];
  return (
    <CarTouch onPress={onPress} style={{
      width, borderRadius: BOARD.r, overflow: 'hidden', backgroundColor: c.surface,
      borderWidth: 1, borderColor: c.border,
    }}>
      <LinearGradient colors={[a, b]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ height: BOARD.artH, padding: BOARD.artPad, justifyContent: 'center', overflow: 'hidden' }}>
        <View pointerEvents="none" style={{ position: 'absolute', right: -18, bottom: -28, opacity: BOARD.artIconOp }}>
          <Icon name="ranking" size={BOARD.artIcon} color="#ffffff" />
        </View>
        <Text style={{ color: 'rgba(255,255,255,0.75)', fontSize: BOARD.srcFs, lineHeight: 24 }}>{source}</Text>
        <Text style={{ color: '#ffffff', fontSize: BOARD.nameFs, lineHeight: BOARD.nameLh, fontWeight: '700', marginTop: BOARD.artGap }} numberOfLines={2}>{name}</Text>
      </LinearGradient>
      <View style={{ height: BOARD.footH, paddingHorizontal: BOARD.footPadH, flexDirection: 'row', alignItems: 'center' }}>
        <Text style={{ color: c.text2, fontSize: BOARD.footFs }}>查看榜单</Text>
      </View>
    </CarTouch>
  );
}

/** 播客卡（原型 .podcast-card）：封面压频道名 + 标题 + 副行；1204 起背景取封面色 */
export function CarPodcastCard({ title, sub, channel, art, onPress, width }: {
  title: string; sub?: string; channel: string; art?: string | null; onPress: () => void; width: number;
}) {
  const c = carColors();
  const rgb = useCarTint(art); // [1204 统一] 封面取色背景（对齐 web nm2 podcast-card）
  return (
    <CarTouch onPress={onPress} style={{
      width, borderRadius: PODCAST.r, overflow: 'hidden', backgroundColor: c.surface,
      borderWidth: 1, borderColor: tintBorderOr(rgb, 0.16, c.border),
    }}>
      <TintLayer rgb={rgb} />
      <View style={{ width: '100%', aspectRatio: PODCAST.coverAspect, backgroundColor: PODCAST.coverBg, overflow: 'hidden' }}>
        <CarArt uri={art} style={{ width: '100%', height: '100%' }} icon={26} />
        <Text style={{
          position: 'absolute', left: PODCAST.chInset, top: PODCAST.chInset - 1, color: '#ffffff',
          fontSize: PODCAST.chFs, lineHeight: PODCAST.chLh, opacity: PODCAST.chOp,
        }} numberOfLines={1}>{channel}</Text>
      </View>
      <View style={{ paddingTop: PODCAST.titlePadT, paddingHorizontal: PODCAST.titlePadH }}>
        <Text style={{ color: c.text, fontSize: PODCAST.titleFs, lineHeight: PODCAST.titleLh, fontWeight: '600' }} numberOfLines={1}>{title}</Text>
      </View>
      <View style={{ paddingTop: PODCAST.subPadT, paddingHorizontal: PODCAST.titlePadH, paddingBottom: PODCAST.subPadB }}>
        <Text style={{ color: c.text2, fontSize: PODCAST.subFs, lineHeight: PODCAST.subLh }} numberOfLines={1}>{sub || ' '}</Text>
      </View>
    </CarTouch>
  );
}

/** 场景卡（原型 .scene-card） */
export function CarSceneCard({ icon, label, onPress, width }: {
  icon: IconName; label: string; onPress: () => void; width: number;
}) {
  const c = carColors();
  return (
    <CarTouch onPress={onPress} style={{
      width, minHeight: 90, borderRadius: 18, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 12,
      backgroundColor: c.surface, borderWidth: 1, borderColor: c.border,
    }}>
      <Icon name={icon} size={28} color={c.tabInk} />
      <Text style={{ color: c.text, fontSize: 22, fontWeight: '600', flex: 1 }} numberOfLines={1}>{label}</Text>
      <Icon name="chevronright" size={16} color={c.text3} />
    </CarTouch>
  );
}

/** 收藏快捷卡（原型 .collection-shortcut） */
export function CarCollectShortcut({ icon, title, sub, heart, onPress, width }: {
  icon: IconName; title: string; sub: string; heart?: boolean; onPress: () => void; width: number;
}) {
  const c = carColors();
  return (
    <CarTouch onPress={onPress} style={{
      width, height: SHORTCUT.h, borderRadius: SHORTCUT.r, paddingVertical: SHORTCUT.padV, paddingHorizontal: SHORTCUT.padH,
      flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border,
    }}>
      <View style={{
        width: SHORTCUT.icon, height: SHORTCUT.icon, borderRadius: SHORTCUT.iconR,
        backgroundColor: heart ? c.heartTint : c.brandTint, alignItems: 'center', justifyContent: 'center',
      }}>
        <Icon name={icon} size={25} color={heart ? c.heart : c.tabInk} />
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={{ color: c.text, fontSize: SHORTCUT.titleFs, lineHeight: SHORTCUT.titleLh, fontWeight: '600' }} numberOfLines={1}>{title}</Text>
        <Text style={{ color: c.text3, fontSize: SHORTCUT.subFs, lineHeight: SHORTCUT.subLh }} numberOfLines={1}>{sub}</Text>
      </View>
      <Icon name="chevronright" size={16} color="#ffffffb3" />
    </CarTouch>
  );
}

/** 曲库大卡（原型 .library-entry）：眉标 + 标题 + 说明 */
export function CarLibraryEntry({ eyebrow, title, meta, onPress, width }: {
  eyebrow: string; title: string; meta: string; onPress: () => void; width: number;
}) {
  const c = carColors();
  return (
    <CarTouch onPress={onPress} style={{
      width, minHeight: 154, borderRadius: LIB.entryR, padding: LIB.entryPad, justifyContent: 'center',
      backgroundColor: c.surface, borderWidth: 1, borderColor: c.border,
    }}>
      <View style={{ minWidth: 0 }}>
        <Text style={{ color: c.text3, fontSize: LIB.eyebrowFs, lineHeight: LIB.eyebrowLh }} numberOfLines={1}>{eyebrow}</Text>
        <Text style={{ color: c.text, fontSize: LIB.titleFs, lineHeight: LIB.titleLh, fontWeight: '600', marginTop: 18 }} numberOfLines={1}>{title}</Text>
        <Text style={{ color: 'rgba(255,255,255,0.66)', fontSize: LIB.metaFs, lineHeight: LIB.metaLh, marginTop: 16 }} numberOfLines={1}>{meta}</Text>
      </View>
    </CarTouch>
  );
}

/** 发现与共享卡（原型 .media-card）：图标块 + 标题 + 说明 + 箭头 */
export function CarMediaCard({ icon, title, sub, onPress, width }: {
  icon: IconName; title: string; sub: string; onPress: () => void; width: number;
}) {
  const c = carColors();
  return (
    <CarTouch onPress={onPress} style={{
      width, minHeight: 108, borderRadius: LIB.cardR, paddingVertical: LIB.cardPadV, paddingHorizontal: LIB.cardPadH,
      flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border,
    }}>
      <View style={{ width: LIB.iconBox, height: LIB.iconBox, borderRadius: LIB.iconR, backgroundColor: c.surface2, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={icon} size={19} color={c.text2} />
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={{ color: c.text, fontSize: LIB.cardTitleFs, lineHeight: 30, fontWeight: '600' }} numberOfLines={1}>{title}</Text>
        <Text style={{ color: c.text3, fontSize: LIB.cardSubFs, lineHeight: 26, marginTop: 4 }} numberOfLines={1}>{sub}</Text>
      </View>
      <Icon name="chevronright" size={16} color={c.text3} />
    </CarTouch>
  );
}

/** 文字按钮（原型 .text-btn）：44 高 / r12 / fs18，箭头在车机态隐藏 */
export function CarTextBtn({ label, icon, onPress, style }: {
  label: string; icon?: IconName; onPress: () => void; style?: StyleProp<ViewStyle>;
}) {
  const c = carColors();
  return (
    <CarTouch onPress={onPress} accessibilityLabel={label} style={[{
      minHeight: 44, paddingHorizontal: 4, borderRadius: 12, flexDirection: 'row', alignItems: 'center',
      justifyContent: 'center', gap: 4,
    }, style]}>
      {icon ? <Icon name={icon} size={16} color={c.text2} /> : null}
      <Text style={{ color: c.text2, fontSize: 18 }}>{label}</Text>
    </CarTouch>
  );
}

/** 第三方媒体库卡（原型 .server-connection）：品牌块 + 名称/地址 + 底部统计与连接设置 */
export function CarProviderCard({ name, host, stat, brand, onPress, onSettings, width, style }: {
  name: string; host: string; stat: string; brand?: React.ReactNode;
  onPress: () => void; onSettings: () => void; width: number; style?: StyleProp<ViewStyle>;
}) {
  const c = carColors();
  return (
    <View style={[{
      width, borderRadius: LIB.providerR, overflow: 'hidden', backgroundColor: c.surface,
      borderWidth: 1, borderColor: c.border,
    }, style]}>
      <CarTouch onPress={onPress} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, padding: 18 }}>
        <View style={{
          width: LIB.providerBrand, height: LIB.providerBrand, borderRadius: LIB.providerBrandR,
          backgroundColor: c.surface2, alignItems: 'center', justifyContent: 'center',
        }}>
          {brand ?? <Icon name="library" size={24} color={c.text2} />}
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={{ color: c.text, fontSize: LIB.providerNameFs, fontWeight: '700' }} numberOfLines={1}>{name}</Text>
          <Text style={{ color: c.text3, fontSize: LIB.providerHostFs, marginTop: 6 }} numberOfLines={1}>{host}</Text>
        </View>
      </CarTouch>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18, paddingTop: 4, paddingBottom: 10 }}>
        <Text style={{ color: c.text3, fontSize: LIB.providerFootFs, flex: 1 }} numberOfLines={1}>{stat}</Text>
        <CarTouch onPress={onSettings} style={{ minHeight: LIB.providerBtnH, paddingHorizontal: 12, borderRadius: 12, justifyContent: 'center' }}>
          <Text style={{ color: c.text2, fontSize: LIB.providerBtnFs }}>连接设置</Text>
        </CarTouch>
      </View>
    </View>
  );
}
