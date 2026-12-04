package com.mubeyworks.nextmusic

import android.app.role.RoleManager
import android.content.Context
import android.content.Intent
import android.content.res.Configuration
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.PowerManager
import android.provider.Settings
import android.util.Log
import android.view.KeyEvent
import android.view.View
import com.facebook.react.ReactActivity
import com.facebook.react.ReactActivityDelegate
import com.facebook.react.ReactApplication
import com.facebook.react.defaults.DefaultNewArchitectureEntryPoint.fabricEnabled
import com.facebook.react.defaults.DefaultReactActivityDelegate
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.ReactContext
import com.facebook.react.modules.core.DeviceEventManagerModule

class MainActivity : ReactActivity() {

  override fun getMainComponentName(): String = "NextMusic"

  override fun onCreate(savedInstanceState: Bundle?) {
    setTheme(if (ThemePrefs.isDark(this)) R.style.AppTheme else R.style.AppThemeLight)
    // react-native-screens 要求：Activity 重建时不恢复 Fragment 状态，否则
    // "Screen fragments should never be restored" 直接闪退（旋转/改分辨率/系统回收后必现）。
    super.onCreate(null)
    requestCarOptimizations()
  }

  /**
   * [1203 三合一] hdnext 已是原生 RN 页面，遥控必须交给 Android 原生焦点引擎。
   * 这里保留 onTVKey 事件（WebShell/car.html 仍靠它注入键盘事件），但绝不消费按键：
   * 返回 false 让 DPAD/OK 继续走 RN Pressable 焦点链，否则原生 HD 的方向键会被全部吞掉。
   */
  override fun dispatchKeyEvent(event: KeyEvent): Boolean {
    val a = event.action
    if ((a == KeyEvent.ACTION_DOWN || a == KeyEvent.ACTION_UP) && event.keyCode in TV_KEY_CODES) {
      val kc = event.keyCode
      Log.d("NM-TVKey", "kc=" + kc + " act=" + a + " rep=" + event.repeatCount + " dev=" + event.deviceId)
      val ctx = (application as? ReactApplication)?.reactHost?.currentReactContext as? ReactContext
      if (ctx != null) {
        val params = Arguments.createMap().apply {
          putInt("keyCode", kc)
          putInt("action", if (a == KeyEvent.ACTION_DOWN) 0 else 1)
          putBoolean("repeat", event.repeatCount > 0)
          putInt("repeatCount", event.repeatCount)
        }
        ctx.getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
            .emit("onTVKey", params)
      } else {
        Log.w("NM-TVKey", "reactContext null (boot?) — kc=" + kc + " emit skipped")
      }
    }
    // 确认键：优先走无障碍 ACTION_CLICK（RN Pressable 会映射到 onPress）。
    if ((a == KeyEvent.ACTION_DOWN || a == KeyEvent.ACTION_UP) &&
        event.keyCode in setOf(KeyEvent.KEYCODE_DPAD_CENTER, KeyEvent.KEYCODE_ENTER, KeyEvent.KEYCODE_NUMPAD_ENTER, KeyEvent.KEYCODE_BUTTON_A)) {
      val v = currentFocus ?: window.decorView.findFocus()
      if (v != null && v.isShown && v.width > 0 && v.height > 0) {
        if (a == KeyEvent.ACTION_DOWN) {
          val ok = v.performAccessibilityAction(android.view.accessibility.AccessibilityNodeInfo.ACTION_CLICK, null)
          Log.d("NM-TVKey", "ok-action focused=${v.javaClass.simpleName} handled=$ok")
          if (!ok) tapView(v)
        }
        return true
      }
    }
    // 右键边界兜底：侧栏按右键直接进内容区首项。
    if (a == KeyEvent.ACTION_DOWN && event.keyCode == KeyEvent.KEYCODE_DPAD_RIGHT &&
        TVFocusModule.focusRightAnchor(this, 216)) return true
    // 左键边界兜底：内容区按左键直接回侧栏首项，避免 RN 焦点搜索落到不可见节点后丢失焦点。
    if (a == KeyEvent.ACTION_DOWN && event.keyCode == KeyEvent.KEYCODE_DPAD_LEFT &&
        TVFocusModule.focusLeftAnchor(this, 216)) return true
    // 其余按键不消费：原生 HD 焦点/激活由 RN 处理；WebView 壳已通过 onTVKey 收到同一按键。
    return super.dispatchKeyEvent(event)
  }

  private fun tapView(v: View) {
    val loc = IntArray(2)
    v.getLocationOnScreen(loc)
    val x = loc[0] + v.width / 2f
    val y = loc[1] + v.height / 2f
    val now = android.os.SystemClock.uptimeMillis()
    val root = window.decorView
    val down = android.view.MotionEvent.obtain(now, now, android.view.MotionEvent.ACTION_DOWN, x, y, 0)
    val up = android.view.MotionEvent.obtain(now, now + 60, android.view.MotionEvent.ACTION_UP, x, y, 0)
    root.dispatchTouchEvent(down)
    root.dispatchTouchEvent(up)
    down.recycle()
    up.recycle()
  }

  /** 批18:TV 遥控器键族——DPAD 4 向+确认(23)+蓝牙遥控/键盘的 Enter 族(66/160)+手柄 A(96) */
  private val TV_KEY_CODES = setOf(
    KeyEvent.KEYCODE_DPAD_UP, KeyEvent.KEYCODE_DPAD_DOWN,
    KeyEvent.KEYCODE_DPAD_LEFT, KeyEvent.KEYCODE_DPAD_RIGHT,
    KeyEvent.KEYCODE_DPAD_CENTER,
    KeyEvent.KEYCODE_ENTER, KeyEvent.KEYCODE_NUMPAD_ENTER, KeyEvent.KEYCODE_BUTTON_A,
  )

  private fun requestCarOptimizations() {
    // [1203] 只有真正 uiMode=car 的车机才请求忽略电池优化/音乐角色；平板(>=1400dp)不能被当成车机弹窗。
    val isCar = (resources.configuration.uiMode and Configuration.UI_MODE_TYPE_MASK) == Configuration.UI_MODE_TYPE_CAR
    if (!isCar) return
    val pm = getSystemService(Context.POWER_SERVICE) as? PowerManager
    if (pm != null && !pm.isIgnoringBatteryOptimizations(packageName)) {
      try {
        startActivity(Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, Uri.parse("package:" + packageName)))
      } catch (_: Exception) { }
    }
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
      try {
        val rm = getSystemService(Context.ROLE_SERVICE) as? RoleManager
        if (rm != null && rm.isRoleAvailable("android.app.role.MUSIC") && !rm.isRoleHeld("android.app.role.MUSIC")) {
          startActivity(rm.createRequestRoleIntent("android.app.role.MUSIC"))
        }
      } catch (_: Exception) { }
    }
  }

  override fun createReactActivityDelegate(): ReactActivityDelegate =
      DefaultReactActivityDelegate(this, mainComponentName, fabricEnabled)
}
