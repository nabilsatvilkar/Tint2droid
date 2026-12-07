package org.tint2droid.launcher

import android.app.AppOpsManager
import android.app.usage.UsageEvents
import android.app.usage.UsageStatsManager
import android.content.Context
import android.os.Process

/**
 * Builds the taskbar's app list from Android's usage events (needs the one-time
 * "Usage access" toggle). Android cannot list truly *running* apps, so this shows
 * apps opened in the last few hours, in the order they were first seen, and marks
 * the one currently in front.
 */
class TaskTracker(private val ctx: Context) {

    private val usm = ctx.getSystemService(Context.USAGE_STATS_SERVICE) as UsageStatsManager
    private val lastSeen = LinkedHashMap<String, Long>()
    private var since = 0L

    var foreground: String? = null
        private set

    fun hasAccess(): Boolean {
        val ops = ctx.getSystemService(Context.APP_OPS_SERVICE) as AppOpsManager
        @Suppress("DEPRECATION")
        val mode = ops.checkOpNoThrow(
            AppOpsManager.OPSTR_GET_USAGE_STATS, Process.myUid(), ctx.packageName
        )
        return mode == AppOpsManager.MODE_ALLOWED
    }

    /** Returns packages in stable (first-seen) order, newest additions last. */
    fun poll(): List<String> {
        val now = System.currentTimeMillis()
        if (since == 0L) since = now - WINDOW_MS
        val events = usm.queryEvents(since, now)
        val e = UsageEvents.Event()
        while (events.hasNextEvent()) {
            events.getNextEvent(e)
            val pkg = e.packageName ?: continue
            @Suppress("DEPRECATION")
            when (e.eventType) {
                UsageEvents.Event.MOVE_TO_FOREGROUND -> {
                    foreground = pkg
                    lastSeen[pkg] = e.timeStamp
                }
                UsageEvents.Event.MOVE_TO_BACKGROUND -> {
                    if (foreground == pkg) foreground = null
                }
            }
        }
        since = now - 1000 // small overlap so no event is missed at the boundary
        val it = lastSeen.entries.iterator()
        while (it.hasNext()) {
            if (now - it.next().value > WINDOW_MS) it.remove()
        }
        return lastSeen.keys.toList()
    }

    companion object {
        private const val WINDOW_MS = 6L * 60 * 60 * 1000
    }
}
