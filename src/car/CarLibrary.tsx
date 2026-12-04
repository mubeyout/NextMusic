// CarLibrary.tsx —— 车机媒体库页（1:1 对齐 CAR 原型 PAGES.library）
// 结构：我的曲库（2 张大卡）→ 发现与共享（2 张卡）→ 第三方媒体库（分组头 + 连接卡墙）
import React, { useEffect, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { BrandIcon, Icon } from '../theme/Icon';
import { useApp } from '../state/AppState';
import { useNM2Nav } from '../hdnext/router';
import { cloudLib } from '../services/cloudLibrary';
import { pubLib } from '../services/publicLibrary';
import { providers, providerApi } from '../services/providers';
import type { CarCtx } from './cards';
import { CarLibraryEntry, CarMediaCard, CarProviderCard, CarTextBtn } from './pagecards';
import { CarTouch } from './CarTouch';
import { carColors } from './carmetrics';
import { LIB, PAGE, SECTION } from './carpage';

export function CarLibrary({ ctx }: { ctx: CarCtx & { contentW: number } }) {
  const { M, contentW } = ctx; const c = carColors();
  const nav = useNM2Nav(); const { token } = useApp();
  const accounts = providers.all();
  const [stats, setStats] = useState<Record<string, { albums: number; songs: number }>>({});
  const [lib, setLib] = useState({ pub: 0, cloud: 0 });

  useEffect(() => {
    let dead = false;
    void Promise.all(accounts.map(a => providerApi.libraryStats(a).then(s => [a.id, s] as const).catch(() => [a.id, null] as const)))
      .then(rows => {
        if (dead) return;
        const next: Record<string, { albums: number; songs: number }> = {};
        for (const [id, s] of rows) if (s) next[id] = s;
        setStats(next);
      });
    void Promise.all([
      token ? pubLib.summary().catch(() => null) : null,
      token ? cloudLib.home().catch(() => null) : null,
    ]).then(([pub, cloud]) => {
      if (dead) return;
      setLib({ pub: pub?.scan?.songs || 0, cloud: cloud?.stats?.songs || 0 });
    });
    return () => { dead = true; };
  }, [token, accounts.map(a => a.id).join('|')]); // eslint-disable-line react-hooks/exhaustive-deps

  const innerW = contentW - PAGE.padX * 2;
  const colW = Math.floor((innerW - LIB.gap) / 2);
  const providerW = Math.floor((innerW - LIB.gap * (LIB.providerCols - 1)) / LIB.providerCols);

  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 2, paddingBottom: 28 }} showsVerticalScrollIndicator={false}>
      {/* 我的曲库 */}
      <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: SECTION.h2Lh, marginTop: PAGE.groupMt, marginBottom: PAGE.groupMb }}>
        <Text style={{ color: c.text, fontSize: SECTION.h2Fs, lineHeight: SECTION.h2Lh, fontWeight: '600' }}>我的曲库</Text>
      </View>
      <View style={{ flexDirection: 'row', gap: LIB.gap }}>
        <CarLibraryEntry eyebrow="留在身边的音乐" title="本机音乐" meta="浏览器导入 · 离线可播" onPress={() => nav.go('device')} width={colW} />
        <CarLibraryEntry eyebrow="你的个人音乐空间" title="云曲库" meta={token ? `${lib.cloud} 首 · 服务器个人空间` : '登录服务器账号后开启'}
          onPress={() => nav.go(token ? 'cloud' : 'login')} width={colW} />
      </View>

      {/* 发现与共享 */}
      <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: SECTION.h2Lh, marginTop: PAGE.secMt, marginBottom: PAGE.groupMb }}>
        <Text style={{ color: c.text, fontSize: SECTION.h2Fs, lineHeight: SECTION.h2Lh, fontWeight: '600' }}>发现与共享</Text>
      </View>
      <View style={{ flexDirection: 'row', gap: LIB.gap }}>
        <CarMediaCard icon="library" title="公共曲库" sub={`${lib.pub} 首 · 服务器公开的音乐内容`} onPress={() => nav.go('public')} width={colW} />
        <CarMediaCard icon="download" title="下载与缓存" sub="查看下载中、已完成的音乐" onPress={() => nav.go('downloads')} width={colW} />
      </View>

      {/* 第三方媒体库 */}
      <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: SECTION.h2Lh, marginTop: 48, marginBottom: PAGE.groupMb }}>
        <Text style={{ color: c.text, fontSize: SECTION.h2Fs, lineHeight: SECTION.h2Lh, fontWeight: '700' }}>第三方媒体库</Text>
        <CarTextBtn label="管理连接" onPress={() => nav.go('providers')} style={{ marginLeft: 'auto' }} />
        <CarTouch onPress={() => nav.go('provider')} accessibilityLabel="添加媒体库" style={{
          minHeight: M.btnMinH, paddingHorizontal: 22, borderRadius: M.btnRadius, marginLeft: 12,
          backgroundColor: c.brand, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8,
        }}>
          <Icon name="add" size={18} color={c.on} />
          <Text style={{ color: c.on, fontSize: M.btnFs, fontWeight: '600' }}>添加媒体库</Text>
        </CarTouch>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: LIB.gap }}>
        {accounts.map(a => {
          let host = a.base;
          try { host = new URL(a.base).host || host; } catch { /* keep raw */ }
          const st = stats[a.id] ? `${stats[a.id].albums} 张专辑 · ${stats[a.id].songs} 首` : '已保存 · 尚未读取内容';
          return (
            <CarProviderCard key={a.id} name={a.name} host={host} stat={st} width={providerW}
              brand={<BrandIcon name={a.type as any} size={32} />}
              onPress={() => nav.go('provider', { id: a.id })} onSettings={() => nav.go('provider', { id: a.id })} />
          );
        })}
        <CarProviderCard name="添加媒体库" host="Emby / Jellyfin / Navidrome / WebDAV" stat="连接新的媒体服务器" width={providerW}
          onPress={() => nav.go('provider')} onSettings={() => nav.go('provider')} />
      </View>
    </ScrollView>
  );
}
