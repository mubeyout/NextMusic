# Windows 桌面版打包（本机可复现）

> 目标产物：`NextMusic-Setup-<version>.exe`（NSIS，oneClick:false，可选安装目录）

## 0. 前提
- Node 22 + npm（本机已验证 v22.23.2 / npm 10.9.8）
- renderer 由 `vite build` 产出，需在主仓环境构建（vite alias 指向 `../node_modules`）：
  在服务器 `NextMusic/desktop` 执行 `npm run build`，取 `dist/` 拷到本机工程根。

## 1. 装依赖
```powershell
$env:ELECTRON_MIRROR='https://npmmirror.com/mirrors/electron/'
$env:ELECTRON_BUILDER_BINARIES_MIRROR='https://npmmirror.com/mirrors/electron-builder-binaries/'
npm install --no-audit --no-fund
```

## 2. 打包（两步 + 手动 rcedit）
本机没有创建符号链接的权限，electron-builder 解 `winCodeSign` 缓存（内含 mac 的 .dylib 符号链接）会失败，
所以 `win.signAndEditExecutable` 置 false，改由打包后用缓存里的 `rcedit-x64.exe` 手写图标/版本信息。

```powershell
# 2.1 生成 win-unpacked
npx electron-builder --win --dir --config electron-builder.win.yml

# 2.2 写入 icon + 版本信息（rcedit 来自 winCodeSign 缓存，首次可让它下载到失败为止再手动解压 -x!darwin*）
$rc="$env:LOCALAPPDATA\electron-builder\Cache\winCodeSign\<hash>\rcedit-x64.exe"
& $rc release\win-unpacked\NextMusic.exe --set-icon build\icon.ico `
  --set-version-string ProductName NextMusic --set-version-string FileDescription "NextMusic 桌面版" `
  --set-version-string CompanyName "MUBEY WORKS" --set-file-version 1.4.5 --set-product-version 1.4.5

# 2.3 出 NSIS 安装包
npx electron-builder --prepackaged release\win-unpacked --win nsis --config electron-builder.win.yml
```

## 3. 安装 / 验证
```powershell
Start-Process .\release\NextMusic-Setup-1.4.5.exe -ArgumentList '/S' -Wait   # 静默装到 %LOCALAPPDATA%\Programs\NextMusic
Start-Process "$env:LOCALAPPDATA\Programs\NextMusic\NextMusic.exe" -ArgumentList '--remote-debugging-port=9444'
# 另开 node 脚本连 http://127.0.0.1:9444/json/list，Page.captureScreenshot 截图校验首屏
```

## 4. 已知约束
- `electron-builder.yml` 的 `extraResources` 指向 `desktop/embedded-server`，该目录**当前不存在**；
  本机配置 `electron-builder.win.yml` 已注释掉该段 → 产出的包**不含内嵌后端**，运行时连远端服务。
  要恢复内嵌后端需先补齐 `desktop/embedded-server`（含 Node22 运行时）并把 `extraResources` 打开。
- renderer 曾在 `src/hdnative/nmcss.js` 上用 CJS `exports.*`，被 vite 当作 ESM 打包 → 白屏 `exports is not defined`；
  已改为 `export { build, parseCss }`。新增纯 JS 模块请用 ESM 导出。