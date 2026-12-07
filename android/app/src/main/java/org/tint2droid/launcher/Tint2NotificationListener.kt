package org.tint2droid.launcher

import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification

/**
 * Feeds the system tray: which apps currently have a notification.
 * Only package names are kept, in memory; notification text is never read.
 */
class Tint2NotificationListener : NotificationListenerService() {

    override fun onListenerConnected() = refresh()

    override fun onNotificationPosted(sbn: StatusBarNotification?) = refresh()

    override fun onNotificationRemoved(sbn: StatusBarNotification?) = refresh()

    override fun onListenerDisconnected() {
        packages = emptyList()
    }

    private fun refresh() {
        packages = try {
            activeNotifications
                ?.map { it.packageName }
                ?.filter { it != packageName }
                ?.distinct()
                ?: emptyList()
        } catch (e: SecurityException) {
            emptyList()
        }
    }

    companion object {
        @Volatile
        var packages: List<String> = emptyList()
    }
}
