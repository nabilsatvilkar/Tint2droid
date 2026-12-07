import { Tint2Config } from '../types/tint2';

export function generateAndroidManifestXml(): string {
  return `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android"
    xmlns:tools="http://schemas.android.com/tools">

    <!-- Draw over other apps: needed to show the panel above everything. -->
    <uses-permission android:name="android.permission.SYSTEM_ALERT_WINDOW" />

    <!-- Normal permissions, granted automatically at install: no prompts. -->
    <uses-permission android:name="android.permission.FOREGROUND_SERVICE" />
    <uses-permission android:name="android.permission.FOREGROUND_SERVICE_SPECIAL_USE" />
    <uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />

    <!-- Special access you switch on yourself in Settings (taskbar). -->
    <uses-permission
        android:name="android.permission.PACKAGE_USAGE_STATS"
        tools:ignore="ProtectedPermissions" />

    <!-- Lets the launcher see other launchable apps without QUERY_ALL_PACKAGES. -->
    <queries>
        <intent>
            <action android:name="android.intent.action.MAIN" />
            <category android:name="android.intent.category.LAUNCHER" />
        </intent>
    </queries>

    <application
        android:allowBackup="false"
        android:label="Tint2Droid"
        android:theme="@android:style/Theme.Material.Wallpaper.NoTitleBar">

        <activity
            android:name=".MainActivity"
            android:exported="true"
            android:launchMode="singleTask"
            android:stateNotNeeded="true">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.HOME" />
                <category android:name="android.intent.category.DEFAULT" />
            </intent-filter>
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>

        <service
            android:name=".Tint2OverlayService"
            android:exported="false"
            android:foregroundServiceType="specialUse">
            <property
                android:name="android.app.PROPERTY_SPECIAL_USE_FGS_SUBTYPE"
                android:value="Persistent taskbar overlay panel" />
        </service>

        <!-- System tray: which apps have notifications (package names only). -->
        <service
            android:name=".Tint2NotificationListener"
            android:exported="true"
            android:label="Tint2Droid system tray"
            android:permission="android.permission.BIND_NOTIFICATION_LISTENER_SERVICE">
            <intent-filter>
                <action android:name="android.service.notification.NotificationListenerService" />
            </intent-filter>
        </service>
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
import android.os.IBinder
import android.provider.Settings
import android.view.Gravity
import android.view.WindowManager
import android.widget.LinearLayout
import java.io.File

/**
 * Simplified sketch of the overlay service, generated from your current panel geometry.
 * The full launcher (taskbar, tray, executor, battery, clock) lives in the android/ folder
 * of the repository. tint2rc is imported through the file picker, so no storage permission.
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
        val rcFile = File(filesDir, "tint2rc")
        val iconsDir = File(filesDir, "icons")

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
