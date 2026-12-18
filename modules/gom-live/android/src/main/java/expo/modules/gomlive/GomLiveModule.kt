package expo.modules.gomlive

import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import android.os.Build

class GomLiveModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("GomLive")

    Events("onChange")

    Function("hello") {
      "Hello world! 👋"
    }

    Function("getAndroidVersion") {
      Build.VERSION.SDK_INT
    }

    Function("isLiveUpdateSupported") {
      Build.VERSION.SDK_INT >= Build.VERSION_CODES.BAKLAVA
    }

    Function("getRemainingSeconds") { departureAt: Long ->
      val remaining = departureAt - System.currentTimeMillis()
      maxOf(0L, remaining / 1000L)
    }

    AsyncFunction("setValueAsync") { value: String ->
      sendEvent("onChange", mapOf(
        "value" to value
      ))
    }
  }
}
