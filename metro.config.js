const path = require('path');
const { getDefaultConfig, mergeConfig } = require('@react-native/metro-config');

// [KAI 1201] HD 原生对齐 docker web:src/hdnext/ 页面里对 'react-native' 的引用改走 src/hdnative/rn.tsx 垫片
// (原生端把 data-nm2 属性解释成样式,样式源 = hdnext/style.ts 的 NM2_CSS)。style.ts 保持直连避免循环依赖;桌面 vite 构建不受影响。
// 注意:Metro 0.87 起自定义 resolver 签名是 (context, specifier, platform),来源文件在 context.originModulePath。
const NM2_DIR = path.join('src', 'hdnext') + path.sep;
const NM2_SHIM = path.resolve(__dirname, 'src/hdnative/rn.tsx');
const config = {
  resolver: {
    resolveRequest: (ctx, specifier, platform) => {
      const origin = ctx.originModulePath || '';
      if (specifier === 'react-native' && origin.includes(NM2_DIR) && !/[\\/]style\.ts$/.test(origin)) {
        return { type: 'sourceFile', filePath: NM2_SHIM };
      }
      return ctx.resolveRequest(ctx, specifier, platform);
    },
  },
};

module.exports = mergeConfig(getDefaultConfig(__dirname), config);
