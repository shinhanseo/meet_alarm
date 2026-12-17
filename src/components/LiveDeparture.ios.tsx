import { useEffect, useState } from "react";
import { Alert, AppState, Linking, Switch, View, NativeModules, Pressable, Text } from "react-native";
import { useRouter } from "expo-router";
import { styles } from "@/src/screens/setting/styles";
import { Ionicons, MaterialIcons } from "@expo/vector-icons";
import { create } from "zustand";
import { THEME, type } from "@/src/styles/theme";
import { usePlacesStore } from "@/src/store/usePlacesStore";
import { calculateDepartureAt } from "@/src/utils/calculateDepartureAt";
import { DEPARTURE_CONSTANTS as limits } from "@/src/constants";

const bridge = NativeModules.GomLiveBridge;
const demo = "__demo__";
const useLive = create(() => ({ active: "", test: false, available: false, automatic: false, enabled: true, allowed: true, failed: 0, count: 0, deadline: 0 }));

function plans() {
  return usePlacesStore.getState().appointments.flatMap(a => {
    if (a.isCameraVerified || !a.isConfirmed) return [];
    const date = calculateDepartureAt(a.meetingDate, a.meetingTime, a.selectedRoute, limits.BUFFER_MINUTES);
    return date ? [{ id: a.id, date: date.getTime(), name: a.destPlace?.name || "약속 장소" }] : [];
  });
}

let queue = Promise.resolve();
let tapped = "";
function sync(action = "") {
  queue = queue.then(async () => {
    if (!bridge || !usePlacesStore.persist.hasHydrated()) return;
    const result = await bridge.sync(plans(), action);
    if (!result) return;
    if (result.tapped) tapped = result.tapped;
    useLive.setState({ ...result, available: true });
  }).catch(error => {
    if (action) Alert.alert("실시간 현황", error.message);
    else console.warn("실시간 현황 동기화 실패", error.message);
  });
  return queue;
}

export function LiveSync() {
  const router = useRouter();
  const deadline = useLive(s => s.deadline);
  const appointments = usePlacesStore(s => s.appointments);
  useEffect(() => {
    if (!bridge) return;
    let mounted = true;
    async function refresh() {
      await sync();
      if (!mounted || !tapped || AppState.currentState !== "active") return;
      const id = tapped;
      tapped = "";
      const plan = plans().find(p => p.id === id);
      const delta = plan ? plan.date - Date.now() : Infinity;
      if (delta <= limits.CAMERA_WINDOW_EARLY_MINUTES * 60000 &&
          delta >= -limits.CAMERA_WINDOW_LATE_MINUTES * 60000) {
        router.push({ pathname: "/departure-camera", params: { appId: id } });
      } else router.navigate("/");
    }
    void refresh();
    const hydrate = usePlacesStore.persist.onFinishHydration(refresh);
    const listener = AppState.addEventListener("change", state => {
      if (state === "active") void refresh();
    });
    const timer = deadline ? setTimeout(() => {
      if (AppState.currentState === "active") void refresh();
    }, Math.min(2147483647, Math.max(5000, deadline - Date.now() + 1000))) : undefined;
    return () => { mounted = false; hydrate(); listener.remove(); clearTimeout(timer); };
  }, [appointments, router, deadline]);
  return null;
}

export function LiveButton({ id, seconds = 0 }: { id?: string; seconds?: number }) {
  const { active, test, available, automatic } = useLive();
  const [busy, setBusy] = useState(false);
  const canStart = !!id && seconds > 0 && seconds <= 7 * 3600;
  if (automatic || !available || (!active && !canStart && !test)) return null;
  const action = active ? "stop" : canStart ? id : demo;
  return (
    <Pressable accessibilityRole="button" disabled={busy}
      onPress={async () => {
        setBusy(true);
        try { await sync(action); } finally { setBusy(false); }
      }}
      style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7, minHeight: 44 }}>
      <Ionicons name={active ? "stop-circle-outline" : "timer-outline"} size={18} color={THEME.muted} />
      <Text style={[type.caption, { color: THEME.muted }]}>
        {active ? "실시간 현황 종료" : canStart ? "잠금 화면에서 출발 시간 보기" : "실시간 현황 체험 · 2분"}
      </Text>
    </Pressable>
  );
}

export function LiveSetting() {
  const { automatic, enabled, allowed, failed, count } = useLive();
  const [busy, setBusy] = useState(false);
  if (!automatic) return null;
  return (
    <>
      <Text style={styles.sectionTitle}>잠금 화면</Text>
      <View style={styles.card}>
        <View style={[styles.left, { marginRight: 10 }]}>
          <View style={styles.iconWrap}>
            <MaterialIcons name="timer" size={20} color={THEME.text} />
          </View>
          <View style={styles.texts}>
            <Text style={styles.cardTitle}>실시간 현황 자동 시작</Text>
            <Text style={styles.cardDesc}>출발 30분 전부터 남은 시간을 표시해요.</Text>
          </View>
        </View>
        <Switch accessibilityLabel="실시간 현황 자동 시작" value={enabled} disabled={busy}
          trackColor={{ true: THEME.action }}
          onValueChange={async value => {
            setBusy(true);
            try { await sync(value ? "enable" : "disable"); } finally { setBusy(false); }
          }} />
      </View>
      {enabled && !allowed ? (
        <Pressable onPress={() => void Linking.openSettings()} hitSlop={8}>
          <Text style={type.caption}>iPhone 설정에서 실시간 현황을 허용해주세요 〉</Text>
        </Pressable>
      ) : (
        <Text style={[type.caption, { color: THEME.muted, paddingHorizontal: 4 }]}>
          {!enabled ? "기존 출발 알림은 그대로 울려요."
            : failed ? "약속 " + failed + "건을 예약하지 못했어요. 앱을 다시 열면 재시도해요."
            : count ? "약속 " + count + "건에 적용 중이에요." : "약속을 저장하면 자동으로 예약해요."}
        </Text>
      )}
    </>
  );
}
