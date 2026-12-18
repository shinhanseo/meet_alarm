import GomLive from "@/modules/gom-live";
import { useEffect } from "react";

export function LiveSync() {
  useEffect(() => {
    GomLive.createNotificationChannel();

    const departureAt = Date.now() + 30 * 60 * 1000;

    console.log("Android Version:", GomLive.getAndroidVersion());
    console.log("Live Update 지원:", GomLive.isLiveUpdateSupported());
    console.log("남은 시간:", GomLive.getRemainingSeconds(departureAt));
  }, []);

  return null;
}

export function LiveButton(
  _props: { id?: string; seconds?: number }
) {
  return null;
}

export function LiveSetting() {
  return null;
}