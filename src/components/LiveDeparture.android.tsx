import { MaterialIcons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import { AppState, Linking, Platform, Pressable, Switch, Text, View } from "react-native";
import { create } from "zustand";
import GomLive, { type LiveStatus } from "@/modules/gom-live";
import { DEPARTURE_CONSTANTS } from "@/src/constants";
import { styles } from "@/src/screens/setting/styles";
import { usePlacesStore } from "@/src/store/usePlacesStore";
import { THEME, type } from "@/src/styles/theme";
import { calculateDepartureAt } from "@/src/utils/calculateDepartureAt";

const useLive = create<{ status?: LiveStatus; failed: boolean }>(() => ({ failed: false }));

// 저장·수정·인증이 연이어 일어나도 마지막 상태가 예약에 반영되도록 직렬화한다.
let pending = Promise.resolve();
function sync(enabled: boolean | null = null) {
  pending = pending.then(async () => {
    if (!usePlacesStore.persist.hasHydrated() || Number(Platform.Version) < 26) return;
    const departures = usePlacesStore.getState().appointments.flatMap((app) => {
      if (!app.isConfirmed || app.isCameraVerified) return [];
      const at = calculateDepartureAt(
        app.meetingDate, app.meetingTime, app.selectedRoute, DEPARTURE_CONSTANTS.BUFFER_MINUTES,
      );
      return at && +at > Date.now() ? [+at] : [];
    });
    const status = await GomLive.sync(departures, enabled);
    useLive.setState({ status, failed: false });
  }).catch(() => useLive.setState({ failed: true }));
  return pending;
}

export function LiveSync() {
  useEffect(() => {
    const refresh = () => { void sync(); };
    const hydrated = usePlacesStore.persist.onFinishHydration(refresh);
    const unsubscribe = usePlacesStore.subscribe((state, prev) => {
      if (state.appointments !== prev.appointments) refresh();
    });
    const listener = AppState.addEventListener("change", (state) => {
      if (state === "active") refresh();
    });
    refresh();
    return () => {
      hydrated();
      unsubscribe();
      listener.remove();
    };
  }, []);
  return null;
}

export function LiveButton(_props: { id?: string; seconds?: number }) {
  return null;
}

export function LiveSetting() {
  const { status, failed } = useLive();
  const [busy, setBusy] = useState(false);
  if (!status && !failed) return null;
  const enabled = status?.enabled ?? false;
  const openSettings = () => Linking.openSettings();
  const hint = failed
    ? { label: "예약 상태를 확인하지 못했어요. 다시 시도", onPress: () => sync() }
    : !enabled
      ? { label: "기존 출발 알림은 그대로 울려요." }
      : !status?.allowed
        ? { label: "알림을 허용하려면 앱 설정을 열어주세요 〉", onPress: openSettings }
        : !status.exact
          ? { label: "시작이 늦어질 수 있어요. 알람 및 리마인더 허용하기 〉",
              onPress: () => GomLive.openExactAlarmSettings().catch(openSettings) }
          : !status.promoted
            ? { label: "일반 알림으로 남은 시간을 표시해요." }
            : { label: "출발 시각이 되거나 인증하면 자동으로 종료돼요." };

  return (
    <>
      <Text style={styles.sectionTitle}>잠금 화면</Text>
      <View style={styles.card}>
        <View style={[styles.left, { marginRight: 10 }]}>
          <View style={styles.iconWrap}>
            <MaterialIcons name="timer" size={20} color={THEME.text} />
          </View>
          <View style={styles.texts}>
            <Text style={styles.cardTitle}>실시간 알림 자동 시작</Text>
            <Text style={styles.cardDesc}>출발 30분 전부터 남은 시간을 표시해요.</Text>
          </View>
        </View>
        <Switch
          accessibilityLabel="실시간 알림 자동 시작"
          value={enabled}
          disabled={busy || !status}
          trackColor={{ true: THEME.action }}
          onValueChange={async (value) => {
            setBusy(true);
            try { await sync(value); } finally { setBusy(false); }
          }}
        />
      </View>
      <Pressable disabled={!hint.onPress} onPress={hint.onPress} hitSlop={8}>
        <Text style={[type.caption, { color: THEME.muted, paddingHorizontal: 4 }]}>{hint.label}</Text>
      </Pressable>
    </>
  );
}
