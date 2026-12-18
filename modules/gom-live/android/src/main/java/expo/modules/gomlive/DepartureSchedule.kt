package expo.modules.gomlive

import android.Manifest
import android.app.AlarmManager
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import android.text.format.DateFormat
import androidx.core.app.NotificationCompat
import java.util.Date

internal object DepartureSchedule {
  private const val CHANNEL = "departure_live"
  private const val ID = 1001
  private const val WINDOW = 30 * 60_000L
  private const val FLAGS = PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT

  // 앱과 수신기가 같은 예약을 갱신하므로 한 번에 한 건만 처리한다.
  @Synchronized
  fun sync(context: Context, departures: List<Long>? = null, preference: Boolean? = null): Map<String, Boolean> {
    val prefs = context.getSharedPreferences(CHANNEL, Context.MODE_PRIVATE)
    val enabled = preference ?: prefs.getBoolean("enabled", true)
    val now = System.currentTimeMillis()
    val times = (departures ?: prefs.getStringSet("times", emptySet()).orEmpty().mapNotNull { it.toLongOrNull() })
      .filter { it > now }.distinct().sorted()
    prefs.edit().putBoolean("enabled", enabled)
      .putStringSet("times", times.map { it.toString() }.toSet()).apply()

    val notifications = requireNotNull(context.getSystemService(NotificationManager::class.java))
    val alarms = requireNotNull(context.getSystemService(AlarmManager::class.java))
    val wake = PendingIntent.getBroadcast(context, ID, Intent(context, DepartureReceiver::class.java), FLAGS)
    val supported = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
    if (supported) {
      notifications.createNotificationChannel(NotificationChannel(
        CHANNEL, "실시간 출발 현황", NotificationManager.IMPORTANCE_LOW
      ).apply {
        description = "출발까지 남은 시간을 실시간으로 표시합니다."
        setSound(null, null)
        enableVibration(false)
        setShowBadge(false)
      })
    }
    val allowed = notifications.areNotificationsEnabled() &&
      (!supported || notifications.getNotificationChannel(CHANNEL)?.importance != NotificationManager.IMPORTANCE_NONE) &&
      (Build.VERSION.SDK_INT < 33 || context.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED)
    val promoted = Build.VERSION.SDK_INT >= 36 && notifications.canPostPromotedNotifications()
    var exact = Build.VERSION.SDK_INT < 31 || alarms.canScheduleExactAlarms()
    val next = times.firstOrNull()?.takeIf { enabled && supported && allowed }
    val active = next != null && next - now <= WINDOW
    // 표시 중에는 종료 시각에 다음 약속을 확인한다. 표시 전에는 30분 전 한 번만 깨운다.
    val trigger = when {
      next == null -> null
      !active -> next - WINDOW
      times.size > 1 -> next
      else -> null
    }
    if (trigger == null) {
      alarms.cancel(wake)
    } else {
      if (exact) {
        try {
          alarms.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, trigger, wake)
        } catch (_: SecurityException) {
          exact = false
        }
      }
      if (!exact) alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, trigger, wake)
    }
    if (active) {
      show(context, notifications, next, promoted)
    } else {
      notifications.cancel(ID)
    }
    return mapOf("enabled" to enabled, "allowed" to allowed, "promoted" to promoted, "exact" to exact)
  }

  private fun show(context: Context, manager: NotificationManager, at: Long, promoted: Boolean) {
    val remaining = at - System.currentTimeMillis()
    if (remaining <= 0) {
      manager.cancel(ID)
      return
    }
    val time = DateFormat.getTimeFormat(context).format(Date(at))
    val builder = NotificationCompat.Builder(context, CHANNEL)
      .setSmallIcon(R.drawable.ic_gom_departure)
      .setContentTitle("출발 준비 중")
      .setContentText("${time}에 출발해요")
      .setOngoing(true)
      .setOnlyAlertOnce(true)
      .setWhen(at)
      .setShowWhen(true)
      .setUsesChronometer(true)
      .setChronometerCountDown(true)
      .setTimeoutAfter(remaining)
      .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
      .setRequestPromotedOngoing(promoted)
    context.packageManager.getLaunchIntentForPackage(context.packageName)?.let {
      builder.setContentIntent(PendingIntent.getActivity(context, ID, it, FLAGS))
    }
    if (Build.VERSION.SDK_INT >= 33 &&
      context.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) return
    manager.notify(ID, builder.build())
  }
}
