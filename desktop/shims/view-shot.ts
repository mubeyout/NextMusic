// react-native-view-shot 桌面 stub:桌面端无系统相册/ MediaStore,截图存相册能力不落地。
// captureRef 调用即返回拒绝,错误由调用方兜底展示;占位默认导出空组件。
export const captureRef = (_ref: unknown, _opts?: Record<string, unknown>) =>
  Promise.reject(new Error('桌面版暂不支持保存截图到相册'));

export default function ViewShot(_props: Record<string, unknown>) {
  return null;
}
