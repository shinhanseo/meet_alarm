package expo.modules.gomlive

import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import android.os.Build
import android.app.NotificationChannel
import android.app.NotificationManager

class GomLiveModule : Module() {

  companion object {
    private const val CHANNEL_ID = "departure_live"
    private const val CHANNEL_NAME = "실시간 출발 현황"
  }

  private fun createNotificationChannel() {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return

    val context = appContext.reactContext
      ?: throw IllegalStateException("ReactContext is unavailable")

    val channel = NotificationChannel(
      CHANNEL_ID,
      CHANNEL_NAME,
      NotificationManager.IMPORTANCE_LOW
    ).apply {
      description = "출발까지 남은 시간을 실시간으로 표시합니다."
      setSound(null, null)
      enableVibration(false)
      setShowBadge(false)
    }

    val manager = context.getSystemService(
      NotificationManager::class.java
    )

    manager.createNotificationChannel(channel)
  }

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

    Function("createNotificationChannel") {
      createNotificationChannel()
    }

    AsyncFunction("setValueAsync") { value: String ->
      sendEvent("onChange", mapOf(
        "value" to value
      ))
    }
  }
}
