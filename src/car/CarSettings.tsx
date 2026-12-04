// CarSettings.tsx —— 车机安全区校准（车机形态专属设置页）
// 车机顶栏 / 底部 dock 多为 ROM 悬浮窗，系统 insets 读不到 → 手动让位，画布只落在安全区内；配参考线对照真车校准。
import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import { Icon } from '../theme/Icon';
import { settings, useSettings, type AppSettings } from '../services/settings';
import { useNM2Nav } from '../hdnext/router';
import { CarTouch } from './CarTouch';
import { carColors, type CarMetrics } from './carmetrics';

const STEP = 4;
const MAX = 240;
const KEYS: { key: 'carSafeTop' | 'carSafeBottom' | 'carSafeLeft' | 'carSafeRight'; label: string; hint: string }[] = [
  { key: 'carSafeTop', label: '顶部让位', hint: '车机状态栏压住内容时调大' },
  { key: 'carSafeBottom', label: '底部让位', hint: '底部 dock bar 压住播放区时调大' },
  { key: 'carSafeLeft', label: '左侧让位', hint: '竖屏车机或左侧异形区' },
  { key: 'carSafeRight', label: '右侧让位', hint: '右侧异形区' },
];

export function CarSettings({ M }: { M: CarMetrics }) {
  const nav = useNM2Nav();
  const s = useSettings();
  const c = carColors();
  const row = { minHeight: 82, flexDirection: 'row' as const, alignItems: 'center' as const, gap: 18, paddingHorizontal: 22, paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: c.border };
  const stepBtn = { width: 54, height: 54, borderRadius: 14, backgroundColor: c.surface2, alignItems: 'center' as const, justifyContent: 'center' as const };
  const total = (s.carSafeTop || 0) + (s.carSafeBottom || 0) + (s.carSafeLeft || 0) + (s.carSafeRight || 0);
  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: M.mainPadB }} showsVerticalScrollIndicator={false}>
      <View style={{ minHeight: M.secMinH, marginTop: 0, marginBottom: M.secMb, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <Text style={{ color: c.text, fontSize: M.h2, fontWeight: '700', letterSpacing: -0.6 }}>车机安全区</Text>
        <Text style={{ color: c.text2, fontSize: M.meta }}>顶栏与底部 bar 让位</Text>
      </View>
      <Text style={{ color: c.text2, fontSize: M.meta, lineHeight: Math.round(M.meta * 1.6), marginBottom: 20 }}>
        车机顶栏与底部 dock 多为 ROM 悬浮窗，系统 insets 读不到。在此手动让位，画布只落在安全区内；打开参考线后对照真车校准（步进 {STEP}dp）。
      </Text>

      <View style={{ borderRadius: 18, borderWidth: 1, borderColor: c.border, backgroundColor: c.surface, overflow: 'hidden', marginBottom: M.gap }}>
        {KEYS.map(k => (
          <View key={k.key} style={row}>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={{ color: c.text, fontSize: 21, fontWeight: '600' }}>{k.label}</Text>
              <Text style={{ color: c.text3, fontSize: 17, marginTop: 6 }} numberOfLines={1}>{k.hint}</Text>
            </View>
            <CarTouch style={stepBtn} accessibilityLabel={`${k.label} 减少`} onPress={() => settings.set(k.key, Math.max(0, (s[k.key] || 0) - STEP))}>
              <Text style={{ color: c.text, fontSize: 26, lineHeight: 30, fontWeight: '600' }}>−</Text>
            </CarTouch>
            <Text style={{ color: c.text, fontSize: 21, fontWeight: '700', minWidth: 56, textAlign: 'center', fontVariant: ['tabular-nums' as never] }}>{s[k.key] || 0}</Text>
            <CarTouch style={stepBtn} accessibilityLabel={`${k.label} 增加`} onPress={() => settings.set(k.key, Math.min(MAX, (s[k.key] || 0) + STEP))}>
              <Icon name="add" size={22} color={c.text} />
            </CarTouch>
          </View>
        ))}
        <CarTouch style={[row, { borderBottomWidth: 0 }]} onPress={() => settings.set('carSafeGuide', !s.carSafeGuide)} accessibilityLabel="显示安全区参考线">
          <Icon name="info" size={24} color={c.text2} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={{ color: c.text, fontSize: 21, fontWeight: '600' }}>显示安全区参考线</Text>
            <Text style={{ color: c.text3, fontSize: 17, marginTop: 6 }} numberOfLines={1}>红带=让位区，绿框=画布安全区</Text>
          </View>
          <View style={{ paddingHorizontal: 18, height: 44, borderRadius: 22, backgroundColor: s.carSafeGuide ? c.brand : c.surface2, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ color: s.carSafeGuide ? c.on : c.text2, fontSize: 18, fontWeight: '700' }}>{s.carSafeGuide ? '已开启' : '已关闭'}</Text>
          </View>
        </CarTouch>
      </View>

      {/* 预设档：真车顶栏/dock 尺寸差异大，先套档再微调 */}
      <Text style={{ color: c.text2, fontSize: M.meta, marginBottom: 10 }}>快速预设</Text>
      <View style={{ flexDirection: 'row', gap: M.gap, marginBottom: M.gap, flexWrap: 'wrap' }}>
        {([
          { label: '手机/平板模拟', top: 0, bottom: 0 },
          { label: '真车 顶栏56 + dock72', top: 56, bottom: 72 },
          { label: '只让顶栏 56', top: 56, bottom: 0 },
          { label: '只让 dock 72', top: 0, bottom: 72 },
        ]).map(pf => (
          <CarTouch key={pf.label} accessibilityLabel={`预设 ${pf.label}`}
            onPress={() => { settings.patch({ carSafeTop: pf.top, carSafeBottom: pf.bottom }); nav.notify(`已套用：${pf.label}`); }}
            style={{ minHeight: M.btnMinH, paddingHorizontal: 20, borderRadius: M.btnRadius, backgroundColor: s.carSafeTop === pf.top && s.carSafeBottom === pf.bottom ? c.brandTint : c.surface, borderWidth: 1, borderColor: c.border, justifyContent: 'center' }}>
            <Text style={{ color: s.carSafeTop === pf.top && s.carSafeBottom === pf.bottom ? c.tabInk : c.text, fontSize: 18, fontWeight: '600' }}>{pf.label}</Text>
          </CarTouch>
        ))}
      </View>

      <View style={{ flexDirection: 'row', gap: M.gap }}>
        <CarTouch onPress={() => { const patch: Partial<AppSettings> = { carSafeTop: 0, carSafeBottom: 0, carSafeLeft: 0, carSafeRight: 0 }; settings.patch(patch); nav.notify('安全区让位已复位'); }}
          style={{ minHeight: M.btnMinH, paddingHorizontal: 22, borderRadius: M.btnRadius, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: c.text, fontSize: M.btnFs, fontWeight: '600' }}>复位让位</Text>
        </CarTouch>
        <View style={{ flex: 1, justifyContent: 'center' }}>
          <Text style={{ color: c.text3, fontSize: 17 }}>当前合计让位 {total}dp</Text>
        </View>
      </View>
    </ScrollView>
  );
}
