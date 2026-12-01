const { getDefaultConfig, mergeConfig } = require('@react-native/metro-config');

/**
 * Metro configuration
 * https://reactnative.dev/docs/metro
 *
 * @type {import('@react-native/metro-config').MetroConfig}
 */
const path = require('path');
// [KAI 1201] HD 原生对齐 docker web:src/hdnext/ 页面里对 'react-native' 的引用改走 src/hdnative/rn.tsx 垫片
// (原生端把 data-nm2 属性解释成样式,样式源 = hdnext/style.ts 的 NM2_CSS)。style.ts 保持直连避免循环依赖;桌面 vite 构建不受影响。
const NM2_DIR = path.join('src', 'hdnext') + path.sep;
const NM2_SHIM = path.resolve(__dirname, 'src/hdnative/rn.tsx');
const config = {
  resolver: {
    resolveRequest: (ctx, originModuleName, moduleName, resolution) => {
      if (moduleName === 'react-native' && originModuleName && originModuleName.includes(NM2_DIR) && !/[\\/]style\.ts$/.test(originModuleName)) {
        return { type: 'sourceFile', filePath: NM2_SHIM };
      }
      return ctx.resolveRequest(ctx, originModuleName, moduleName, resolution);
    },
  },
};

module.exports = mergeConfig(getDefaultConfig(__dirname), config);
