import { useEffect, useState } from "react";
import { Alert, AppState, NativeModules, Pressable, Text } from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { create } from "zustand";
import { THEME, type } from "@/src/styles/theme";
import { usePlacesStore } from "@/src/store/usePlacesStore";
import { calculateDepartureAt } from "@/src/utils/calculateDepartureAt";
import { DEPARTURE_CONSTANTS as limits } from "@/src/constants";

const bridge = NativeModules.GomLiveBridge;
const demo = "__demo__";
const useLive = create(() => ({ active: "", test: false, busy: false, available: false }));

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
    useLive.setState({ active: result.active, test: result.test, available: true });
  }).catch(error => {
    if (action) Alert.alert("실시간 현황", error.message);
    else console.warn("실시간 현황 동기화 실패", error.message);
  });
  return queue;
}

export function LiveSync() {
  const router = useRouter();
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
    const timer = setInterval(() => {
      if (AppState.currentState === "active" && useLive.getState().active) void refresh();
    }, 5000);
    return () => { mounted = false; hydrate(); listener.remove(); clearInterval(timer); };
  }, [appointments, router]);
  return null;
}

export function LiveButton({ id, seconds = 0 }: { id?: string; seconds?: number }) {
  const { active, test, available } = useLive();
  const [busy, setBusy] = useState(false);
  const canStart = !!id && seconds > 0 && seconds <= 7 * 3600;
  if (!available || (!active && !canStart && !test)) return null;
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
