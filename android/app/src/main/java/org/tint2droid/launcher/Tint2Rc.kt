package org.tint2droid.launcher

import android.graphics.Color

/** One "# Background N" block from tint2rc (ids are 1-based, in order of appearance). */
data class Bg(
    val rounded: Int = 0,
    val borderWidth: Int = 1,
    val fill: Int = Color.parseColor("#EB11161F"),
    val border: Int = Color.parseColor("#FF242E42"),
    val fillPressed: Int = fill,
    val borderPressed: Int = border,
)

/** The subset of tint2rc that the Android overlay panel understands. */
data class Tint2Rc(
    // panel
    val panelItems: String = "LTSBC",
    val sizeLength: String = "100%",
    val sizeThickness: String = "40",
    val marginX: Int = 0,
    val marginY: Int = 0,
    val padH: Int = 6,
    val padV: Int = 4,
    val gap: Int = 6,
    val posV: String = "bottom",
    val posH: String = "center",
    val vertical: Boolean = false,
    val backgrounds: List<Bg> = listOf(Bg()),
    val panelBgId: Int = 1,
    // launcher (L)
    val launcherApps: List<String> = emptyList(),
    val launcherIconSize: Int = 22,
    val launcherPadH: Int = 4,
    val launcherPadV: Int = 2,
    val launcherGap: Int = 4,
    val launcherBgId: Int = 0,
    // taskbar (T)
    val taskbarGap: Int = 4,
    val taskIcon: Boolean = true,
    val taskText: Boolean = true,
    val taskMaxW: Int = 150,
    val taskMaxH: Int = 28,
    val taskPadH: Int = 8,
    val taskPadV: Int = 3,
    val taskGap: Int = 6,
    val taskFontSize: Float = 11f,
    val taskColor: Int = Color.parseColor("#FF94A3B8"),
    val taskActiveColor: Int = Color.parseColor("#FFF8FAFC"),
    val taskBgId: Int = 0,
    val taskActiveBgId: Int = 0,
    // system tray (S)
    val trayIconSize: Int = 18,
    val trayPadH: Int = 6,
    val trayPadV: Int = 2,
    val trayGap: Int = 6,
    val trayBgId: Int = 0,
    // clock (C)
    val time1: String = "%H:%M",
    val time2: String = "",
    val clockColor: Int = Color.parseColor("#FFE2E8F0"),
    val clockPadH: Int = 8,
    val clockPadV: Int = 2,
    val clockBgId: Int = 0,
    // battery (B)
    val batteryColor: Int = Color.parseColor("#FF94A3B8"),
    val batteryPadH: Int = 6,
    val batteryPadV: Int = 2,
    val batteryBgId: Int = 0,
    // executor (E)
    val execCommand: String = "",
    val execIntervalSec: Int = 10,
    val execColor: Int = Color.parseColor("#FF94A3B8"),
    val execPadH: Int = 6,
    val execPadV: Int = 2,
    val execBgId: Int = 0,
) {
    fun bg(id: Int): Bg? = if (id <= 0) null else backgrounds.getOrNull(id - 1)

    companion object {
        private val BG_KEYS = setOf(
            "rounded", "border_width", "background_color", "border_color",
            "background_color_pressed", "border_color_pressed",
        )

        /** Maps the .desktop names Tint2Droid exports to real Android packages. */
        val DESKTOP_TO_PACKAGE = mapOf(
            "termux" to "com.termux",
            "files" to "com.android.documentsui",
            "browser" to "org.mozilla.fennec_fdroid",
            "notes" to "net.gsantner.markor",
            "music" to "ch.blinkenlights.android.vanilla",
            "settings" to "com.android.settings",
        )

        private fun words(v: String?): List<String> =
            v?.trim()?.split(Regex("\\s+"))?.filter { it.isNotEmpty() } ?: emptyList()

        /** "#11161f 92" -> ARGB int. */
        private fun colorAlpha(v: String?, fallback: Int): Int {
            val p = words(v)
            if (p.isEmpty()) return fallback
            val base = try {
                Color.parseColor(p[0])
            } catch (e: IllegalArgumentException) {
                return fallback
            }
            val alpha = (p.getOrNull(1)?.toIntOrNull() ?: 100).coerceIn(0, 100)
            return (base and 0x00FFFFFF) or ((alpha * 255 / 100) shl 24)
        }

        fun parse(text: String): Tint2Rc {
            val pairs = ArrayList<Pair<String, String>>()
            for (raw in text.lines()) {
                val line = raw.trim()
                if (line.isEmpty() || line.startsWith("#")) continue
                val eq = line.indexOf('=')
                if (eq < 0) continue
                pairs.add(line.substring(0, eq).trim() to line.substring(eq + 1).trim())
            }

            val blocks = ArrayList<HashMap<String, String>>()
            val values = HashMap<String, String>()
            val apps = ArrayList<String>()
            for ((k, v) in pairs) {
                if (k == "rounded") blocks.add(HashMap())
                if (k in BG_KEYS && blocks.isNotEmpty()) blocks.last()[k] = v
                if (k == "launcher_item_app") apps.add(v) else values[k] = v
            }

            val d = Tint2Rc()
            val defBg = Bg()
            val bgs = blocks.map { m ->
                val fill = colorAlpha(m["background_color"], defBg.fill)
                val border = colorAlpha(m["border_color"], defBg.border)
                Bg(
                    rounded = m["rounded"]?.toIntOrNull() ?: 0,
                    borderWidth = m["border_width"]?.toIntOrNull() ?: 0,
                    fill = fill,
                    border = border,
                    fillPressed = colorAlpha(m["background_color_pressed"], fill),
                    borderPressed = colorAlpha(m["border_color_pressed"], border),
                )
            }

            fun ints(key: String): List<Int> = words(values[key]).mapNotNull { it.toIntOrNull() }
            fun int(key: String, def: Int): Int = values[key]?.trim()?.toIntOrNull() ?: def
            fun flag(key: String, def: Boolean): Boolean = values[key]?.let { it.trim() != "0" } ?: def

            val pos = words(values["panel_position"])
            val size = words(values["panel_size"])
            val margin = ints("panel_margin")
            val pad = ints("panel_padding")
            val lp = ints("launcher_padding")
            val tbp = ints("taskbar_padding")
            val tp = ints("task_padding")
            val tmax = ints("task_maximum_size")
            val sp = ints("systray_padding")
            val cp = ints("clock_padding")
            val bp = ints("battery_padding")
            val ep = ints("execp_padding")

            return Tint2Rc(
                panelItems = values["panel_items"]?.replace(" ", "") ?: d.panelItems,
                sizeLength = size.getOrNull(0) ?: d.sizeLength,
                sizeThickness = size.getOrNull(1) ?: d.sizeThickness,
                marginX = margin.getOrNull(0) ?: 0,
                marginY = margin.getOrNull(1) ?: 0,
                padH = pad.getOrNull(0) ?: d.padH,
                padV = pad.getOrNull(1) ?: d.padV,
                gap = pad.getOrNull(2) ?: d.gap,
                posV = pos.getOrNull(0) ?: d.posV,
                posH = pos.getOrNull(1) ?: d.posH,
                vertical = pos.getOrNull(2) == "vertical",
                backgrounds = if (bgs.isEmpty()) d.backgrounds else bgs,
                panelBgId = int("panel_background_id", 1),
                launcherApps = apps,
                launcherIconSize = int("launcher_icon_size", d.launcherIconSize),
                launcherPadH = lp.getOrNull(0) ?: d.launcherPadH,
                launcherPadV = lp.getOrNull(1) ?: d.launcherPadV,
                launcherGap = lp.getOrNull(2) ?: d.launcherGap,
                launcherBgId = int("launcher_background_id", 0),
                taskbarGap = tbp.getOrNull(2) ?: d.taskbarGap,
                taskIcon = flag("task_icon", d.taskIcon),
                taskText = flag("task_text", d.taskText),
                taskMaxW = tmax.getOrNull(0) ?: d.taskMaxW,
                taskMaxH = tmax.getOrNull(1) ?: d.taskMaxH,
                taskPadH = tp.getOrNull(0) ?: d.taskPadH,
                taskPadV = tp.getOrNull(1) ?: d.taskPadV,
                taskGap = tp.getOrNull(2) ?: d.taskGap,
                taskFontSize = words(values["task_font"]).lastOrNull()?.toFloatOrNull() ?: d.taskFontSize,
                taskColor = colorAlpha(values["task_font_color"], d.taskColor),
                taskActiveColor = colorAlpha(values["task_active_font_color"], d.taskActiveColor),
                taskBgId = int("task_background_id", 0),
                taskActiveBgId = int("task_active_background_id", 0),
                trayIconSize = int("systray_icon_size", d.trayIconSize),
                trayPadH = sp.getOrNull(0) ?: d.trayPadH,
                trayPadV = sp.getOrNull(1) ?: d.trayPadV,
                trayGap = sp.getOrNull(2) ?: d.trayGap,
                trayBgId = int("systray_background_id", 0),
                time1 = values["time1_format"] ?: d.time1,
                time2 = values["time2_format"] ?: d.time2,
                clockColor = colorAlpha(values["clock_font_color"], d.clockColor),
                clockPadH = cp.getOrNull(0) ?: d.clockPadH,
                clockPadV = cp.getOrNull(1) ?: d.clockPadV,
                clockBgId = int("clock_background_id", 0),
                batteryColor = colorAlpha(values["battery_font_color"], d.batteryColor),
                batteryPadH = bp.getOrNull(0) ?: d.batteryPadH,
                batteryPadV = bp.getOrNull(1) ?: d.batteryPadV,
                batteryBgId = int("battery_background_id", 0),
                execCommand = values["execp_command"] ?: "",
                execIntervalSec = int("execp_interval", d.execIntervalSec),
                execColor = colorAlpha(values["execp_font_color"], d.execColor),
                execPadH = ep.getOrNull(0) ?: d.execPadH,
                execPadV = ep.getOrNull(1) ?: d.execPadV,
                execBgId = int("execp_background_id", 0),
            )
        }

        /** tint2 clock formats use strftime (%H:%M); Android's TextClock wants SimpleDateFormat. */
        fun strftimeToJava(f: String): String {
            val sb = StringBuilder()
            var i = 0
            while (i < f.length) {
                val c = f[i]
                if (c == '%' && i + 1 < f.length) {
                    val repl = when (f[i + 1]) {
                        'H' -> "HH"
                        'I' -> "hh"
                        'M' -> "mm"
                        'S' -> "ss"
                        'p' -> "a"
                        'd' -> "dd"
                        'e' -> "d"
                        'm' -> "MM"
                        'b' -> "MMM"
                        'B' -> "MMMM"
                        'a' -> "EEE"
                        'A' -> "EEEE"
                        'y' -> "yy"
                        'Y' -> "yyyy"
                        '%' -> "'%'"
                        else -> ""
                    }
                    sb.append(repl)
                    i += 2
                } else {
                    when {
                        c == '\'' -> sb.append("''")
                        c.isLetter() -> sb.append('\'').append(c).append('\'')
                        else -> sb.append(c)
                    }
                    i++
                }
            }
            return sb.toString()
        }
    }
}
