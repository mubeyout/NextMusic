// 后台管理内嵌视图：在主应用同一窗口内以 iframe 加载后台控制台，不再弹独立窗口。
// 默认加载本机内嵌后端 /admin/；传入 route.params.url 时加载远程后台。
import { useState } from 'react';
import { View, Text } from 'react-native';
import { nm } from './ui';

export function AdminScreen({ url }: { url?: string }) {
  const [loaded, setLoaded] = useState(false);
  const src = url || 'http://127.0.0.1:9527/admin/';
  return (
    <View dataSet={nm('admin-frame')} style={{ width: '100%', height: '100%', position: 'relative' }}>
      {!loaded ? (
        <View style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Text dataSet={nm('setting-help')}>后台管理加载中…</Text>
        </View>
      ) : null}
      <iframe
        src={src}
        onLoad={() => setLoaded(true)}
        style={{ width: '100%', height: '100%', border: 0, background: '#121212' }}
      />
    </View>
  );
}
