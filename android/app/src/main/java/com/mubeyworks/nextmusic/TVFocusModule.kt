package com.mubeyworks.nextmusic

import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.uimanager.UIManagerHelper
import com.facebook.react.bridge.UiThreadUtil
import android.app.Activity
import android.util.Log
import android.view.View
import java.lang.ref.WeakReference

/**
 * [1203 三合一] TV/Pad 遥控首焦桥：标准 RN Android 没有实现 hasTVPreferredFocus，
 * JS 传入 Pressable 的 reactTag，这里解析成原生 View 并 requestFocus()。
 */
class TVFocusModule(reactContext: ReactApplicationContext) : ReactContextBaseJavaModule(reactContext) {
  override fun getName(): String = "TVFocus"

  /** 侧栏首项作为“左边界锚点”：内容区按左键时强制回到它，避免落到不可见节点导致焦点丢失 */
  @ReactMethod
  fun setLeftAnchor(tag: Double) {
    val id = tag.toInt()
    UiThreadUtil.runOnUiThread {
      val v = UIManagerHelper.getUIManagerForReactTag(reactApplicationContext, id)?.resolveView(id)
      anchor = if (v != null) WeakReference(v) else null
      Log.d("NM-TVFocus", "setLeftAnchor tag=$id resolved=${v != null}")
    }
  }

  @ReactMethod
  fun clearLeftAnchor() { anchor = null }

  @ReactMethod
  fun setRightAnchor(tag: Double) {
    val id = tag.toInt()
    UiThreadUtil.runOnUiThread {
      val v = UIManagerHelper.getUIManagerForReactTag(reactApplicationContext, id)?.resolveView(id)
      rightAnchor = if (v != null) WeakReference(v) else null
      Log.d("NM-TVFocus", "setRightAnchor tag=$id resolved=${v != null}")
    }
  }

  @ReactMethod
  fun requestFocus(tag: Double) {
    val id = tag.toInt()
    UiThreadUtil.runOnUiThread {
      UIManagerHelper.getUIManagerForReactTag(reactApplicationContext, id)?.resolveView(id)?.requestFocus()
    }
  }

  companion object {
    private var anchor: WeakReference<View>? = null
    private var rightAnchor: WeakReference<View>? = null

    /** 当前焦点在内容区(x>=width)时，左键回到侧栏锚点；已在侧栏则放行原生焦点搜索 */
    @JvmStatic
    fun focusLeftAnchor(activity: Activity?, width: Int): Boolean {
      val cur = activity?.currentFocus ?: activity?.window?.decorView?.findFocus() ?: return false
      Log.d("NM-TVFocus", "left cur=${cur.javaClass.simpleName} x=${cur.left} anchor=${anchor?.get() != null}")
      val v = anchor?.get() ?: return false
      if (!v.isShown) return false
      return v.requestFocus()
    }

    /** 当前焦点在侧栏(x<width)时，右键进入内容区首个可操作项 */
    @JvmStatic
    fun focusRightAnchor(activity: Activity?, width: Int): Boolean {
      val cur = activity?.currentFocus ?: activity?.window?.decorView?.findFocus() ?: return false
      if (cur.left >= width) return false
      val v = rightAnchor?.get() ?: return false
      if (!v.isShown || v.width <= 0) return false
      Log.d("NM-TVFocus", "right -> content anchor")
      return v.requestFocus()
    }
  }
}
