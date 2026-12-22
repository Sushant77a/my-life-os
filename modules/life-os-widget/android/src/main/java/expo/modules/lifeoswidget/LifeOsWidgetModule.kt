package expo.modules.lifeoswidget

import android.content.Context
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class LifeOsWidgetModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("LifeOsWidget")

    Function("updateWidget") { score: String, delta: String, isPositive: Boolean, screenTime: String ->
      val context = appContext.reactContext ?: return@Function
      val prefs = context.getSharedPreferences(WidgetPrefs.NAME, Context.MODE_PRIVATE)
      prefs.edit()
        .putString(WidgetPrefs.KEY_SCORE, score)
        .putString(WidgetPrefs.KEY_DELTA, delta)
        .putBoolean(WidgetPrefs.KEY_IS_POSITIVE, isPositive)
        .putString(WidgetPrefs.KEY_SCREEN_TIME, screenTime)
        .apply()
      LifeOsWidgetProvider.refreshAll(context)
    }
  }
}
