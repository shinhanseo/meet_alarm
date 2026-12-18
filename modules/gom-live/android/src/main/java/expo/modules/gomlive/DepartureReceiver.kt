package expo.modules.gomlive

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

class DepartureReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    DepartureSchedule.sync(context)
  }
}
