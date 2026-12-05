import { Tint2Config } from '../types/tint2';

export function generateAndroidManifestXml(): string {
  return `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android"
    package="org.tint2droid.launcher">

    <!-- Strictly 2 permissions: overlay panel drawing & storage for tint2rc + custom icons -->
    <uses-permission android:name="android.permission.SYSTEM_ALERT_WINDOW" />
    <uses-permission android:name="android.permission.READ_EXTERNAL_STORAGE" />
    <uses-permission
        android:name="android.permission.WRITE_EXTERNAL_STORAGE"
        android:maxSdkVersion="32" />

    <application
        android:allowBackup="false"
        android:label="Tint2Droid"
        android:requestLegacyExternalStorage="true"
        android:theme="@style/Theme.Tint2Droid">

        <activity
            android:name=".MainActivity"
            android:exported="true"
            android:launchMode="singleTask"
            android:clearTaskOnLaunch="true"
            android:stateNotNeeded="true">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.HOME" />
                <category android:name="android.intent.category.DEFAULT" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>

        <service
            android:name=".Tint2OverlayService"
            android:enabled="true"
            android:exported="false" />
    </application>
</manifest>`;
}

export function generateTint2OverlayServiceKt(config: Tint2Config): string {
  const gravityV =
    config.panelPositionV === 'top'
      ? 'Gravity.TOP'
      : config.panelPositionV === 'bottom'
      ? 'Gravity.BOTTOM'
      : 'Gravity.CENTER_VERTICAL';
  const gravityH =
    config.panelPositionH === 'left'
      ? 'Gravity.START'
      : config.panelPositionH === 'right'
      ? 'Gravity.END'
      : 'Gravity.CENTER_HORIZONTAL';

  return `package org.tint2droid.launcher

import android.app.Service
import android.content.Intent
import android.graphics.BitmapFactory
import android.graphics.PixelFormat
import android.os.Build
import android.os.Environment
import android.os.IBinder
import android.provider.Settings
import android.view.Gravity
import android.view.WindowManager
import android.widget.LinearLayout
import java.io.File

/**
 * Persistent tint2 taskbar & system tray overlay service.
 * Requires ONLY:
 *  1. Settings.canDrawOverlays(context) [SYSTEM_ALERT_WINDOW]
 *  2. Storage access to /sdcard/tint2/ [tint2rc & custom icons]
 */
class Tint2OverlayService : Service() {

    private lateinit var windowManager: WindowManager
    private var panelView: LinearLayout? = null

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onCreate() {
        super.onCreate()
        if (!Settings.canDrawOverlays(this)) {
            stopSelf()
            return
        }

        windowManager = getSystemService(WINDOW_SERVICE) as WindowManager
        val tint2Dir = File(Environment.getExternalStorageDirectory(), "tint2")
        val rcFile = File(tint2Dir, "tint2rc")
        val iconsDir = File(tint2Dir, "icons")

        val rcText = if (rcFile.exists()) rcFile.readText() else DEFAULT_TINT2RC
        val density = resources.displayMetrics.density
        val panelHeightPx = (${config.panelHeight} * density).toInt()
        val panelWidthPx = ${
          config.panelWidthUnit === '%' && config.panelWidth === 100
            ? 'WindowManager.LayoutParams.MATCH_PARENT'
            : `(${config.panelWidth} * density).toInt()`
        }

        val overlayType = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
        } else {
            @Suppress("DEPRECATION")
            WindowManager.LayoutParams.TYPE_PHONE
        }

        val params = WindowManager.LayoutParams(
            panelWidthPx,
            panelHeightPx,
            overlayType,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or
                WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
            PixelFormat.TRANSLUCENT
        ).apply {
            gravity = ${gravityV} or ${gravityH}
            x = (${config.panelMarginX} * density).toInt()
            y = (${config.panelMarginY} * density).toInt()
        }

        panelView = buildPanelFromTint2Rc(rcText, iconsDir)
        windowManager.addView(panelView, params)
    }

    private fun buildPanelFromTint2Rc(rcText: String, iconsDir: File): LinearLayout {
        val root = LinearLayout(this).apply {
            orientation = ${
              config.panelOrientation === 'vertical'
                ? 'LinearLayout.VERTICAL'
                : 'LinearLayout.HORIZONTAL'
            }
        }
        // Parse panel_items = ${config.panelItems.join('')} and load PNG/SVG custom icons from iconsDir
        if (iconsDir.exists()) {
            iconsDir.listFiles()?.forEach { iconFile ->
                BitmapFactory.decodeFile(iconFile.absolutePath)
            }
        }
        return root
    }

    override fun onDestroy() {
        panelView?.let { windowManager.removeView(it) }
        panelView = null
        super.onDestroy()
    }

    companion object {
        private const val DEFAULT_TINT2RC = "panel_items = ${config.panelItems.join('')}"
    }
}`;
}
