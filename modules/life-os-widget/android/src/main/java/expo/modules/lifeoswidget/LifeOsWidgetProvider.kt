package expo.modules.lifeoswidget

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.net.Uri
import android.widget.RemoteViews

object WidgetPrefs {
  const val NAME = "my_life_os_widget_prefs"
  const val KEY_SCORE = "score"
  const val KEY_DELTA = "delta"
  const val KEY_IS_POSITIVE = "is_positive"
  const val KEY_SCREEN_TIME = "screen_time"
}

class LifeOsWidgetProvider : AppWidgetProvider() {
  override fun onUpdate(
    context: Context,
    appWidgetManager: AppWidgetManager,
    appWidgetIds: IntArray
  ) {
    for (widgetId in appWidgetIds) {
      updateAppWidget(context, appWidgetManager, widgetId)
    }
  }

  companion object {
    fun refreshAll(context: Context) {
      val manager = AppWidgetManager.getInstance(context)
      val component = ComponentName(context, LifeOsWidgetProvider::class.java)
      val ids = manager.getAppWidgetIds(component)
      for (id in ids) {
        updateAppWidget(context, manager, id)
      }
    }

    private fun updateAppWidget(
      context: Context,
      appWidgetManager: AppWidgetManager,
      appWidgetId: Int
    ) {
      val prefs = context.getSharedPreferences(WidgetPrefs.NAME, Context.MODE_PRIVATE)
      val score = prefs.getString(WidgetPrefs.KEY_SCORE, "7.8") ?: "7.8"
      val delta = prefs.getString(WidgetPrefs.KEY_DELTA, "+0.4") ?: "+0.4"
      val isPositive = prefs.getBoolean(WidgetPrefs.KEY_IS_POSITIVE, true)
      val screenTime = prefs.getString(WidgetPrefs.KEY_SCREEN_TIME, "—") ?: "—"

      val views = RemoteViews(context.packageName, R.layout.life_os_widget)
      views.setTextViewText(R.id.widget_score, score)
      views.setTextViewText(R.id.widget_delta, delta)
      views.setTextColor(
        R.id.widget_delta,
        Color.parseColor(if (isPositive) "#4ADE80" else "#FB923C")
      )
      views.setTextViewText(R.id.widget_screen_time, screenTime)

      // Tap anywhere on the widget to open My Life OS
      val openIntent = Intent(Intent.ACTION_VIEW, Uri.parse("mylifeos://")).apply {
        flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
      }
      val pendingIntent = PendingIntent.getActivity(
        context,
        appWidgetId,
        openIntent,
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
      )
      views.setOnClickPendingIntent(R.id.widget_root, pendingIntent)

      appWidgetManager.updateAppWidget(appWidgetId, views)
    }
  }
}
