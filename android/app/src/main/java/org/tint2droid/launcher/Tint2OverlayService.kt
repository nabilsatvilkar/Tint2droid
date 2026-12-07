package org.tint2droid.launcher

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.Service
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.PackageManager
import android.content.pm.ServiceInfo
import android.graphics.PixelFormat
import android.graphics.drawable.Drawable
import android.graphics.drawable.GradientDrawable
import android.graphics.drawable.StateListDrawable
import android.media.AudioManager
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import android.os.BatteryManager
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.os.PowerManager
import android.provider.Settings
import android.text.TextUtils
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.view.WindowManager
import android.widget.FrameLayout
import android.widget.HorizontalScrollView
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextClock
import android.widget.TextView
import java.io.File
import java.util.concurrent.Executors
import java.util.concurrent.ScheduledExecutorService
import java.util.concurrent.TimeUnit

/**
 * Draws the tint2 panel as a system overlay, built from files/tint2rc
 * (copied there by "Import tint2rc" in MainActivity).
 *
 * L launcher icons  - always works
 * T taskbar         - recent apps via Usage access
 * S system tray     - app notification icons via Notification access, plus Wi-Fi and volume
 * E executor        - runs execp_command in the app sandbox every execp_interval seconds
 * B battery, C clock
 */
class Tint2OverlayService : Service() {

    private val handler = Handler(Looper.getMainLooper())
    private var windowManager: WindowManager? = null
    private var panel: View? = null
    private var rc = Tint2Rc()

    private lateinit var tracker: TaskTracker
    private var taskRow: LinearLayout? = null
    private var taskSig = ""
    private var trayRow: LinearLayout? = null
    private var traySig = ""

    private val batteryViews = ArrayList<TextView>()
    private var receiverRegistered = false
    private var execService: ScheduledExecutorService? = null

    private val batteryReceiver = object : BroadcastReceiver() {
        override fun onReceive(context: Context, intent: Intent) {
            updateBattery(intent)
        }
    }

    private val tick = object : Runnable {
        override fun run() {
            val pm = getSystemService(PowerManager::class.java)
            if (pm != null && pm.isInteractive) {
                refreshTasks(false)
                refreshTray(false)
            }
            handler.postDelayed(this, TICK_MS)
        }
    }

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onCreate() {
        super.onCreate()
        tracker = TaskTracker(this)
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        startAsForeground()
        if (!Settings.canDrawOverlays(this)) {
            stopSelf()
            return START_NOT_STICKY
        }
        rebuildPanel()
        return START_STICKY
    }

    override fun onDestroy() {
        removePanel()
        super.onDestroy()
    }

    // ---- foreground notification -------------------------------------------------

    private fun startAsForeground() {
        val nm = getSystemService(NOTIFICATION_SERVICE) as NotificationManager
        nm.createNotificationChannel(
            NotificationChannel(CHANNEL_ID, "Taskbar panel", NotificationManager.IMPORTANCE_MIN)
        )
        val notification = Notification.Builder(this, CHANNEL_ID)
            .setSmallIcon(android.R.drawable.ic_menu_view)
            .setContentTitle("Tint2Droid panel running")
            .setOngoing(true)
            .build()
        if (Build.VERSION.SDK_INT >= 34) {
            startForeground(NOTIFICATION_ID, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE)
        } else {
            startForeground(NOTIFICATION_ID, notification)
        }
    }

    // ---- helpers -----------------------------------------------------------------

    private fun dp(v: Int): Int = (v * resources.displayMetrics.density).toInt()

    /** "100%" of [screenPx], or a plain number of dp. */
    private fun resolveSize(spec: String, screenPx: Int): Int =
        if (spec.endsWith("%")) {
            val pct = spec.dropLast(1).toIntOrNull() ?: 100
            if (pct >= 100) WindowManager.LayoutParams.MATCH_PARENT else screenPx * pct / 100
        } else {
            dp(spec.toIntOrNull() ?: 40)
        }

    private fun bgDrawable(id: Int): Drawable? {
        val bg = rc.bg(id) ?: return null
        fun shape(fill: Int, border: Int): GradientDrawable {
            val d = GradientDrawable()
            d.setColor(fill)
            d.cornerRadius = dp(bg.rounded).toFloat()
            if (bg.borderWidth > 0) d.setStroke(maxOf(1, dp(bg.borderWidth)), border)
            return d
        }
        val states = StateListDrawable()
        states.addState(intArrayOf(android.R.attr.state_pressed), shape(bg.fillPressed, bg.borderPressed))
        states.addState(intArrayOf(), shape(bg.fill, bg.border))
        return states
    }

    private fun style(v: View, bgId: Int, padH: Int, padV: Int) {
        v.background = bgDrawable(bgId)
        v.setPadding(dp(padH), dp(padV), dp(padH), dp(padV))
    }

    /** Margin between panel items, along the panel's direction. */
    private fun itemParams(): LinearLayout.LayoutParams {
        val lp = LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.WRAP_CONTENT,
            LinearLayout.LayoutParams.WRAP_CONTENT
        )
        val half = dp(rc.gap) / 2
        if (rc.vertical) lp.setMargins(0, half, 0, half) else lp.setMargins(half, 0, half, 0)
        return lp
    }

    private fun gapParams(w: Int, h: Int, gap: Int): LinearLayout.LayoutParams {
        val lp = LinearLayout.LayoutParams(w, h)
        val half = dp(gap) / 2
        if (rc.vertical) lp.setMargins(0, half, 0, half) else lp.setMargins(half, 0, half, 0)
        return lp
    }

    private fun launchPackage(pkg: String) {
        val launch = packageManager.getLaunchIntentForPackage(pkg) ?: return
        launch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        startActivity(launch)
    }

    private fun openSettings(action: String) {
        val i = Intent(action)
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        try {
            startActivity(i)
        } catch (e: Exception) {
            // no handler for this settings page on this device
        }
    }

    // ---- panel -------------------------------------------------------------------

    private fun rebuildPanel() {
        removePanel()
        val rcFile = File(filesDir, "tint2rc")
        rc = Tint2Rc.parse(if (rcFile.exists()) rcFile.readText() else "")
        val wm = getSystemService(WINDOW_SERVICE) as WindowManager
        windowManager = wm

        val metrics = resources.displayMetrics
        // tint2: first value = length along the edge, second = thickness.
        val width: Int
        val height: Int
        if (rc.vertical) {
            width = resolveSize(rc.sizeThickness, metrics.widthPixels)
            height = resolveSize(rc.sizeLength, metrics.heightPixels)
        } else {
            width = resolveSize(rc.sizeLength, metrics.widthPixels)
            height = resolveSize(rc.sizeThickness, metrics.heightPixels)
        }

        val params = WindowManager.LayoutParams(
            width,
            height,
            WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or
                WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
            PixelFormat.TRANSLUCENT
        )
        val gv = when (rc.posV) {
            "top" -> Gravity.TOP
            "bottom" -> Gravity.BOTTOM
            else -> Gravity.CENTER_VERTICAL
        }
        val gh = when (rc.posH) {
            "left" -> Gravity.START
            "right" -> Gravity.END
            else -> Gravity.CENTER_HORIZONTAL
        }
        params.gravity = gv or gh
        params.x = dp(rc.marginX)
        params.y = dp(rc.marginY)

        val view = buildPanel()
        wm.addView(view, params)
        panel = view

        refreshTasks(true)
        refreshTray(true)
        handler.postDelayed(tick, TICK_MS)
    }

    private fun removePanel() {
        handler.removeCallbacks(tick)
        execService?.shutdownNow()
        execService = null
        if (receiverRegistered) {
            try {
                unregisterReceiver(batteryReceiver)
            } catch (e: IllegalArgumentException) {
                // already unregistered
            }
            receiverRegistered = false
        }
        batteryViews.clear()
        taskRow = null
        trayRow = null
        taskSig = ""
        traySig = ""
        panel?.let { v ->
            try {
                windowManager?.removeView(v)
            } catch (e: IllegalArgumentException) {
                // view was never attached
            }
        }
        panel = null
    }

    private fun buildPanel(): LinearLayout {
        val root = LinearLayout(this)
        root.orientation = if (rc.vertical) LinearLayout.VERTICAL else LinearLayout.HORIZONTAL
        root.gravity = Gravity.CENTER
        style(root, rc.panelBgId, rc.padH, rc.padV)

        for (code in rc.panelItems) {
            when (code) {
                'L' -> addLauncher(root)
                'T' -> addTaskbar(root)
                'S' -> addTray(root)
                'E' -> addExecutor(root)
                'B' -> addBattery(root)
                'C' -> addClock(root)
                else -> Unit
            }
        }
        return root
    }

    // ---- L: launcher -------------------------------------------------------------

    private fun addLauncher(root: LinearLayout) {
        val pm = packageManager
        val row = LinearLayout(this)
        row.orientation = if (rc.vertical) LinearLayout.VERTICAL else LinearLayout.HORIZONTAL
        row.gravity = Gravity.CENTER
        style(row, rc.launcherBgId, rc.launcherPadH, rc.launcherPadV)

        var count = 0
        for (entry in rc.launcherApps) {
            val name = entry.substringAfterLast('/').removeSuffix(".desktop")
            val pkg = Tint2Rc.DESKTOP_TO_PACKAGE[name]
                ?: (if (entry.endsWith(".desktop")) null else entry)
                ?: continue
            if (pm.getLaunchIntentForPackage(pkg) == null) continue
            val icon = ImageView(this)
            icon.setImageDrawable(pm.getApplicationIcon(pkg))
            icon.setOnClickListener { launchPackage(pkg) }
            val size = dp(rc.launcherIconSize)
            row.addView(icon, gapParams(size, size, rc.launcherGap))
            count++
        }
        if (count > 0) root.addView(row, itemParams())
    }

    // ---- T: taskbar --------------------------------------------------------------

    private fun addTaskbar(root: LinearLayout) {
        val row = LinearLayout(this)
        row.orientation = if (rc.vertical) LinearLayout.VERTICAL else LinearLayout.HORIZONTAL
        row.gravity = Gravity.CENTER_VERTICAL
        taskRow = row

        val scroller: FrameLayout = if (rc.vertical) ScrollView(this) else HorizontalScrollView(this)
        scroller.isVerticalScrollBarEnabled = false
        scroller.isHorizontalScrollBarEnabled = false
        scroller.addView(
            row,
            FrameLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT)
        )
        val lp = if (rc.vertical) {
            LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, 0, 1f)
        } else {
            LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f)
        }
        lp.gravity = Gravity.CENTER
        root.addView(scroller, lp)
    }

    private fun taskButton(pkg: String, active: Boolean): View {
        val pm = packageManager
        val cell = LinearLayout(this)
        cell.orientation = LinearLayout.HORIZONTAL
        cell.gravity = Gravity.CENTER_VERTICAL
        style(cell, if (active) rc.taskActiveBgId else rc.taskBgId, rc.taskPadH, rc.taskPadV)

        if (rc.taskIcon) {
            val size = dp(maxOf(12, rc.taskMaxH - 2 * rc.taskPadV))
            val iv = ImageView(this)
            iv.setImageDrawable(pm.getApplicationIcon(pkg))
            cell.addView(iv, LinearLayout.LayoutParams(size, size))
        }
        if (rc.taskText) {
            val label = try {
                pm.getApplicationLabel(pm.getApplicationInfo(pkg, 0)).toString()
            } catch (e: PackageManager.NameNotFoundException) {
                pkg
            }
            val tv = TextView(this)
            tv.text = label
            tv.setTextColor(if (active) rc.taskActiveColor else rc.taskColor)
            tv.textSize = rc.taskFontSize
            tv.maxLines = 1
            tv.ellipsize = TextUtils.TruncateAt.END
            tv.maxWidth = dp(rc.taskMaxW - 2 * rc.taskPadH)
            val lp = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.WRAP_CONTENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
            )
            if (rc.taskIcon) lp.marginStart = dp(rc.taskGap)
            cell.addView(tv, lp)
        }
        cell.setOnClickListener { launchPackage(pkg) }
        return cell
    }

    private fun refreshTasks(force: Boolean) {
        val row = taskRow ?: return
        val access = tracker.hasAccess()
        val pm = packageManager
        val pkgs = if (access) {
            tracker.poll().filter { it != packageName && pm.getLaunchIntentForPackage(it) != null }
        } else {
            emptyList()
        }
        val fg = tracker.foreground
        val sig = access.toString() + "|" + fg + "|" + pkgs.joinToString(",")
        if (!force && sig == taskSig) return
        taskSig = sig

        row.removeAllViews()
        if (!access) {
            val hint = TextView(this)
            hint.text = "Tap to allow usage access"
            hint.setTextColor(rc.taskColor)
            hint.textSize = rc.taskFontSize
            hint.setOnClickListener { openSettings(Settings.ACTION_USAGE_ACCESS_SETTINGS) }
            row.addView(hint)
            return
        }
        for (p in pkgs) {
            row.addView(
                taskButton(p, p == fg),
                gapParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT, rc.taskbarGap)
            )
        }
    }

    // ---- S: system tray ----------------------------------------------------------

    private fun addTray(root: LinearLayout) {
        val row = LinearLayout(this)
        row.orientation = if (rc.vertical) LinearLayout.VERTICAL else LinearLayout.HORIZONTAL
        row.gravity = Gravity.CENTER
        style(row, rc.trayBgId, rc.trayPadH, rc.trayPadV)
        trayRow = row
        root.addView(row, itemParams())
    }

    private fun wifiOn(): Boolean {
        val cm = getSystemService(ConnectivityManager::class.java) ?: return false
        val caps = cm.getNetworkCapabilities(cm.activeNetwork) ?: return false
        return caps.hasTransport(NetworkCapabilities.TRANSPORT_WIFI)
    }

    private fun trayIcon(res: Int, alpha: Float, onClick: () -> Unit): ImageView {
        val iv = ImageView(this)
        iv.setImageResource(res)
        iv.setColorFilter(rc.clockColor)
        iv.alpha = alpha
        iv.setOnClickListener { onClick() }
        return iv
    }

    private fun refreshTray(force: Boolean) {
        val row = trayRow ?: return
        val pm = packageManager
        val notifPkgs = Tint2NotificationListener.packages
            .filter { pm.getLaunchIntentForPackage(it) != null }
            .take(MAX_TRAY_APPS)
        val audio = getSystemService(AudioManager::class.java)
        val muted = audio == null || audio.getStreamVolume(AudioManager.STREAM_MUSIC) == 0
        val wifi = wifiOn()
        val sig = notifPkgs.joinToString(",") + "|" + wifi + "|" + muted
        if (!force && sig == traySig) return
        traySig = sig

        row.removeAllViews()
        val size = dp(rc.trayIconSize)
        for (p in notifPkgs) {
            val iv = ImageView(this)
            iv.setImageDrawable(pm.getApplicationIcon(p))
            iv.setOnClickListener { launchPackage(p) }
            row.addView(iv, gapParams(size, size, rc.trayGap))
        }
        row.addView(
            trayIcon(R.drawable.ic_wifi, if (wifi) 1f else 0.35f) {
                openSettings(
                    if (Build.VERSION.SDK_INT >= 29) Settings.Panel.ACTION_INTERNET_CONNECTIVITY
                    else Settings.ACTION_WIFI_SETTINGS
                )
            },
            gapParams(size, size, rc.trayGap)
        )
        row.addView(
            trayIcon(if (muted) R.drawable.ic_volume_off else R.drawable.ic_volume_up, 1f) {
                audio?.adjustStreamVolume(
                    AudioManager.STREAM_MUSIC, AudioManager.ADJUST_SAME, AudioManager.FLAG_SHOW_UI
                )
            },
            gapParams(size, size, rc.trayGap)
        )
    }

    // ---- E: executor -------------------------------------------------------------

    private fun addExecutor(root: LinearLayout) {
        if (rc.execCommand.isBlank()) return
        val tv = TextView(this)
        tv.setTextColor(rc.execColor)
        tv.textSize = 12f
        tv.maxLines = 2
        tv.ellipsize = TextUtils.TruncateAt.END
        style(tv, rc.execBgId, rc.execPadH, rc.execPadV)
        root.addView(tv, itemParams())

        val svc = Executors.newSingleThreadScheduledExecutor()
        execService = svc
        val command = rc.execCommand
        val job = Runnable {
            val out = runCommand(command)
            handler.post { tv.text = out }
        }
        if (rc.execIntervalSec > 0) {
            svc.scheduleWithFixedDelay(job, 0, rc.execIntervalSec.toLong(), TimeUnit.SECONDS)
        } else {
            svc.execute(job)
        }
    }

    /** Runs the command with the app's own sandbox permissions; gives up after 5 seconds. */
    private fun runCommand(command: String): String {
        return try {
            val p = ProcessBuilder("/system/bin/sh", "-c", command)
                .redirectErrorStream(true)
                .start()
            if (!p.waitFor(5, TimeUnit.SECONDS)) {
                p.destroyForcibly()
                return "timeout"
            }
            p.inputStream.bufferedReader().readText().trim().take(200)
        } catch (e: Exception) {
            "error"
        }
    }

    // ---- B: battery, C: clock ----------------------------------------------------

    private fun addBattery(root: LinearLayout) {
        val tv = TextView(this)
        tv.setTextColor(rc.batteryColor)
        tv.textSize = 12f
        style(tv, rc.batteryBgId, rc.batteryPadH, rc.batteryPadV)
        batteryViews.add(tv)
        root.addView(tv, itemParams())
        val sticky = registerReceiver(batteryReceiver, IntentFilter(Intent.ACTION_BATTERY_CHANGED))
        receiverRegistered = true
        if (sticky != null) updateBattery(sticky)
    }

    private fun updateBattery(intent: Intent) {
        val level = intent.getIntExtra(BatteryManager.EXTRA_LEVEL, -1)
        val scale = intent.getIntExtra(BatteryManager.EXTRA_SCALE, 100)
        if (level < 0 || scale <= 0) return
        val status = intent.getIntExtra(BatteryManager.EXTRA_STATUS, -1)
        val charging = status == BatteryManager.BATTERY_STATUS_CHARGING ||
            status == BatteryManager.BATTERY_STATUS_FULL
        val text = (level * 100 / scale).toString() + "%" + if (charging) "+" else ""
        batteryViews.forEach { it.text = text }
    }

    private fun addClock(root: LinearLayout) {
        val clock = TextClock(this)
        val f1 = Tint2Rc.strftimeToJava(rc.time1)
        val f2 = Tint2Rc.strftimeToJava(rc.time2)
        val thickness = rc.sizeThickness.toIntOrNull() ?: 0
        val format = if (f2.isNotEmpty() && !rc.vertical && thickness >= 40) f1 + "\n" + f2 else f1
        clock.format12Hour = format
        clock.format24Hour = format
        clock.setTextColor(rc.clockColor)
        clock.textSize = 12f
        clock.gravity = Gravity.CENTER
        style(clock, rc.clockBgId, rc.clockPadH, rc.clockPadV)
        root.addView(clock, itemParams())
    }

    companion object {
        private const val CHANNEL_ID = "tint2droid_panel"
        private const val NOTIFICATION_ID = 1
        private const val TICK_MS = 3000L
        private const val MAX_TRAY_APPS = 5
    }
}
