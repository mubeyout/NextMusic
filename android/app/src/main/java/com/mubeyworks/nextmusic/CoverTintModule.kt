package com.mubeyworks.nextmusic

import android.content.ContentResolver
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.net.Uri
import android.util.LruCache
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import java.io.File
import java.io.InputStream
import java.net.HttpURLConnection
import java.net.URL
import java.util.concurrent.Executors
import kotlin.math.roundToInt

// 封面取色（CoverTint，1204 样式统一令）：对齐 web 基线 coverTint.js ——
// 离屏小图采样封面主色，高饱和簇按饱和度加权，回退全量平均；异常回退 null（JS 侧再回退中性 40,40,40）。
// 纯表现层：只读图，不触碰播放/下载链路。JS 侧 src/services/coverTint.ts 的 useTintRgb 调用。
class CoverTintModule(reactContext: ReactApplicationContext) : ReactContextBaseJavaModule(reactContext) {
    override fun getName() = "NextMusicCoverTint"

    // 结果缓存（封面 URL 稳定，重复渲染不重采样）
    private val cache = LruCache<String, String>(256)

    private val exec = Executors.newSingleThreadExecutor()

    @ReactMethod
    fun sample(src: String, promise: Promise) {
        val hit = cache.get(src)
        if (hit != null) { promise.resolve(hit); return }
        exec.execute {
            var bmp: Bitmap? = null
            try {
                bmp = decodeSmall(src) ?: return@execute promise.resolve(null)
                val rgb = avgColor(bmp)
                if (rgb != null) cache.put(src, rgb)
                promise.resolve(rgb)
            } catch (e: Exception) {
                promise.resolve(null)
            } finally {
                bmp?.recycle()
            }
        }
    }

    private fun open(src: String): InputStream? = try {
        when {
            src.startsWith("http://") || src.startsWith("https://") -> {
                val conn = URL(src).openConnection() as HttpURLConnection
                conn.connectTimeout = 10000
                conn.readTimeout = 10000
                conn.setRequestProperty("User-Agent", "NextMusic/1.0")
                conn.inputStream
            }
            src.startsWith("content://") -> reactApplicationContext.contentResolver.openInputStream(Uri.parse(src))
            src.startsWith("file://") -> File(src.removePrefix("file://")).inputStream()
            else -> File(src).inputStream()
        }
    } catch (e: Exception) { null }

    // 先取 bounds，再按目标 ~48px 降采样解码（小图省内存，算法与 web 的 32×32 等效）
    private fun decodeSmall(src: String): Bitmap? {
        val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
        open(src)?.use { BitmapFactory.decodeStream(it, null, bounds) }
        if (bounds.outWidth <= 0 || bounds.outHeight <= 0) return null
        val target = 48
        var sample = 1
        while (bounds.outWidth / (sample * 2) >= target && bounds.outHeight / (sample * 2) >= target) sample *= 2
        val opt = BitmapFactory.Options().apply {
            inSampleSize = sample
            inPreferredConfig = Bitmap.Config.ARGB_8888
        }
        return open(src)?.use { BitmapFactory.decodeStream(it, null, opt) }
    }

    // 与 web sampleImageEl 同算法：全量平均 + 高饱和簇(sat>0.18 且 lum>30)按饱和度加权，簇占比≥6% 才用加权值；限幅 18..240
    private fun avgColor(bmp: Bitmap): String? {
        val w = bmp.width; val h = bmp.height
        val px = IntArray(w * h)
        bmp.getPixels(px, 0, w, 0, 0, w, h)
        var r = 0L; var g = 0L; var b = 0L; var n = 0L
        var wr = 0.0; var wg = 0.0; var wb = 0.0; var wn = 0.0
        for (p in px) {
            val R = (p shr 16) and 0xff
            val G = (p shr 8) and 0xff
            val B = p and 0xff
            r += R; g += G; b += B; n++
            val mx = maxOf(R, G, B); val mn = minOf(R, G, B)
            val sat = if (mx == 0) 0.0 else (mx - mn).toDouble() / mx
            val lum = (R + G + B) / 3.0
            if (sat > 0.18 && lum > 30) {
                wr += R * sat; wg += G * sat; wb += B * sat; wn += sat
            }
        }
        if (n == 0L) return null
        val avg = if (wn >= n * 0.06) doubleArrayOf(wr / wn, wg / wn, wb / wn)
                  else doubleArrayOf(r.toDouble() / n, g.toDouble() / n, b.toDouble() / n)
        val clamped = avg.map { it.roundToInt().coerceIn(18, 240) }
        return "${clamped[0]},${clamped[1]},${clamped[2]}"
    }
}
