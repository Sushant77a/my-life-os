package expo.modules.screentime

import android.app.AppOpsManager
import android.app.usage.UsageStatsManager
import android.content.Context
import android.content.Intent
import android.os.Build
import android.os.Process
import android.provider.Settings
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Locale

class ScreenTimeModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("ScreenTime")

    Function("hasUsageAccess") {
      hasUsageStatsPermission()
    }

    Function("openUsageAccessSettings") {
      val context = appContext.reactContext
      if (context != null) {
        val intent = Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS).apply {
          addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        context.startActivity(intent)
      }
    }

    AsyncFunction("getScreenTimeSummary") { days: Int ->
      val safeDays = days.coerceIn(1, 14)
      readScreenTimeSummary(safeDays)
    }
  }

  private fun hasUsageStatsPermission(): Boolean {
    val context = appContext.reactContext ?: return false
    val appOps = context.getSystemService(Context.APP_OPS_SERVICE) as? AppOpsManager
      ?: return false
    val mode = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
      appOps.unsafeCheckOpNoThrow(
        AppOpsManager.OPSTR_GET_USAGE_STATS,
        Process.myUid(),
        context.packageName
      )
    } else {
      @Suppress("DEPRECATION")
      appOps.checkOpNoThrow(
        AppOpsManager.OPSTR_GET_USAGE_STATS,
        Process.myUid(),
        context.packageName
      )
    }
    return mode == AppOpsManager.MODE_ALLOWED
  }

  private fun readScreenTimeSummary(days: Int): Map<String, Any> {
    val context = appContext.reactContext
      ?: return emptySummary(days)
    val usageManager =
      context.getSystemService(Context.USAGE_STATS_SERVICE) as? UsageStatsManager
        ?: return emptySummary(days)

    val dateFormat = SimpleDateFormat("yyyy-MM-dd", Locale.US)
    val dayLabelFormat = SimpleDateFormat("EEE", Locale.US)

    val daily = mutableListOf<Map<String, Any>>()

    for (offset in (days - 1) downTo 0) {
      val startCal = Calendar.getInstance().apply {
        add(Calendar.DAY_OF_YEAR, -offset)
        set(Calendar.HOUR_OF_DAY, 0)
        set(Calendar.MINUTE, 0)
        set(Calendar.SECOND, 0)
        set(Calendar.MILLISECOND, 0)
      }
      val endCal = if (offset == 0) {
        Calendar.getInstance()
      } else {
        (startCal.clone() as Calendar).apply {
          add(Calendar.DAY_OF_YEAR, 1)
          add(Calendar.MILLISECOND, -1)
        }
      }

      val stats = usageManager.queryUsageStats(
        UsageStatsManager.INTERVAL_DAILY,
        startCal.timeInMillis,
        endCal.timeInMillis
      ) ?: emptyList()

      // Sum foreground time across non-launcher packages for the day bucket
      var totalMillis = 0L
      val seenByPackage = mutableMapOf<String, Long>()
      for (entry in stats) {
        val pkg = entry.packageName ?: continue
        if (pkg == "android" || pkg == "com.android.systemui") continue
        val ms = entry.totalTimeInForeground
        if (ms <= 0L) continue
        val prev = seenByPackage[pkg] ?: 0L
        if (ms > prev) {
          seenByPackage[pkg] = ms
        }
      }
      for (ms in seenByPackage.values) {
        totalMillis += ms
      }

      val minutes = (totalMillis / 60_000L).toInt()
      daily.add(
        mapOf(
          "date" to dateFormat.format(startCal.time),
          "label" to dayLabelFormat.format(startCal.time).take(1),
          "minutes" to minutes
        )
      )
    }

    val totalToday = (daily.lastOrNull()?.get("minutes") as? Int) ?: 0
    val yesterday = if (daily.size >= 2) {
      (daily[daily.size - 2]["minutes"] as? Int) ?: 0
    } else {
      0
    }

    return mapOf(
      "totalMinutesToday" to totalToday,
      "yesterdayMinutes" to yesterday,
      "daily" to daily
    )
  }

  private fun emptySummary(days: Int): Map<String, Any> {
    return mapOf(
      "totalMinutesToday" to 0,
      "yesterdayMinutes" to 0,
      "daily" to emptyList<Map<String, Any>>()
    )
  }
}
