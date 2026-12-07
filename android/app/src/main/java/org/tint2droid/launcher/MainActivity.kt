package org.tint2droid.launcher

import android.app.Activity
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.provider.Settings
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.widget.BaseAdapter
import android.widget.Button
import android.widget.GridView
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.TextView
import android.widget.Toast
import java.io.File

/** Home screen: a plain app grid plus the three controls for the overlay panel. */
class MainActivity : Activity() {

    private fun dp(v: Int): Int = (v * resources.displayMetrics.density).toInt()

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        val root = LinearLayout(this)
        root.orientation = LinearLayout.VERTICAL
        root.setPadding(dp(12), dp(36), dp(12), dp(12))

        val bar = LinearLayout(this)
        bar.orientation = LinearLayout.HORIZONTAL
        bar.addView(button("Panel on") { startPanel() }, weight())
        bar.addView(button("Panel off") { stopService(Intent(this, Tint2OverlayService::class.java)) }, weight())
        bar.addView(button("Import tint2rc") { pickRc() }, weight())
        root.addView(bar)

        val access = LinearLayout(this)
        access.orientation = LinearLayout.HORIZONTAL
        access.addView(button("Taskbar access") { openSettings(Settings.ACTION_USAGE_ACCESS_SETTINGS) }, weight())
        access.addView(button("Tray access") { openSettings(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS) }, weight())
        root.addView(access)

        val pm = packageManager
        val query = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER)
        val apps = pm.queryIntentActivities(query, 0)
            .sortedBy { it.loadLabel(pm).toString().lowercase() }

        val grid = GridView(this)
        grid.numColumns = 4
        grid.verticalSpacing = dp(12)
        grid.adapter = object : BaseAdapter() {
            override fun getCount() = apps.size
            override fun getItem(position: Int) = apps[position]
            override fun getItemId(position: Int) = position.toLong()
            override fun getView(position: Int, convertView: View?, parent: ViewGroup): View {
                val info = apps[position]
                val cell = LinearLayout(this@MainActivity)
                cell.orientation = LinearLayout.VERTICAL
                cell.gravity = Gravity.CENTER_HORIZONTAL
                val icon = ImageView(this@MainActivity)
                icon.setImageDrawable(info.loadIcon(pm))
                cell.addView(icon, LinearLayout.LayoutParams(dp(48), dp(48)))
                val label = TextView(this@MainActivity)
                label.text = info.loadLabel(pm)
                label.setTextColor(0xFFFFFFFF.toInt())
                label.textSize = 11f
                label.maxLines = 1
                label.gravity = Gravity.CENTER
                cell.addView(label)
                return cell
            }
        }
        grid.setOnItemClickListener { _, _, position, _ ->
            val launch = pm.getLaunchIntentForPackage(apps[position].activityInfo.packageName)
            if (launch != null) startActivity(launch)
        }
        root.addView(grid, LinearLayout.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT))

        setContentView(root)
    }

    private fun weight() = LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f)

    private fun button(text: String, onClick: () -> Unit): Button {
        val b = Button(this)
        b.text = text
        b.isAllCaps = false
        b.setOnClickListener { onClick() }
        return b
    }

    private fun openSettings(action: String) {
        try {
            startActivity(Intent(action))
        } catch (e: Exception) {
            Toast.makeText(this, "Settings page not available on this device", Toast.LENGTH_LONG).show()
        }
    }

    private fun startPanel() {
        if (!Settings.canDrawOverlays(this)) {
            Toast.makeText(this, "Allow \"Draw over other apps\", then tap Panel on again", Toast.LENGTH_LONG).show()
            startActivity(
                Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:$packageName"))
            )
            return
        }
        startForegroundService(Intent(this, Tint2OverlayService::class.java))
    }

    private fun pickRc() {
        val intent = Intent(Intent.ACTION_OPEN_DOCUMENT)
        intent.addCategory(Intent.CATEGORY_OPENABLE)
        intent.type = "*/*"
        startActivityForResult(intent, REQ_IMPORT)
    }

    @Deprecated("Plain Activity, no AndroidX")
    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        super.onActivityResult(requestCode, resultCode, data)
        if (requestCode != REQ_IMPORT || resultCode != RESULT_OK) return
        val uri = data?.data ?: return
        try {
            contentResolver.openInputStream(uri)?.use { input ->
                File(filesDir, "tint2rc").outputStream().use { out -> input.copyTo(out) }
            }
            Toast.makeText(this, "tint2rc imported", Toast.LENGTH_SHORT).show()
            if (Settings.canDrawOverlays(this)) {
                startForegroundService(Intent(this, Tint2OverlayService::class.java))
            }
        } catch (e: Exception) {
            Toast.makeText(this, "Import failed: ${e.message}", Toast.LENGTH_LONG).show()
        }
    }

    companion object {
        private const val REQ_IMPORT = 1
    }
}
