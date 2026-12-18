package expo.modules.gomlive

import android.content.Intent
import android.net.Uri
import android.os.Build
import android.provider.Settings
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class GomLiveModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("GomLive")

    AsyncFunction("openExactAlarmSettings") {
      if (Build.VERSION.SDK_INT >= 31) {
        val context = requireNotNull(appContext.reactContext)
        context.startActivity(Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM,
          Uri.parse("package:${context.packageName}")).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
      }
    }

    AsyncFunction("sync") { departures: List<Double>, enabled: Boolean? ->
      val context = requireNotNull(appContext.reactContext).applicationContext
      DepartureSchedule.sync(context, departures.map { it.toLong() }, enabled)
    }
  }
}
