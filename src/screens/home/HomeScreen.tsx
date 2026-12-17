import { LiveButton } from "@/src/components/LiveDeparture";
import { EmptySchedule } from "@/src/components/ui/EmptySchedule";
import { useEffect, useMemo, useState } from "react";
import { View, ScrollView, Alert, Text, Pressable } from "react-native";
import { useRouter } from "expo-router";
import axios from "axios";

import { API_BASE_URL } from "@/src/config/env";
import { usePlacesStore } from "@/src/store/usePlacesStore";
import { calculateDepartureAt } from "@/src/utils/calculateDepartureAt";
import { DEPARTURE_CONSTANTS, API_CONSTANTS } from "@/src/constants";
import { Appointment } from "@/src/types";
import { THEME, type } from "@/src/styles/theme";
import { Trip, clock } from "@/src/components/Trip";
import { Ionicons } from "@expo/vector-icons";
import TimerSection from "./components/TimerSection";
type WeatherDto = {
  name: string;
  temp: number;
  feelsLike: number;
  humidity: number;
  windSpeed: number;
  main: string;
  description: string;
  icon: string;
  dt: number;
};

function buildMeetingAt(meetingDate: string, meetingTimeHHmm: string) {
  if (!meetingDate || !meetingTimeHHmm) return null;
  const [y, m, d] = meetingDate.split("-").map(Number);
  const [hh, mm] = meetingTimeHHmm.split(":").map(Number);
  if ([y, m, d, hh, mm].some((n) => Number.isNaN(n))) return null;
  return new Date(y, m - 1, d, hh, mm, 0, 0);
}

function pickNearestFuture(appointments: Appointment[], now = Date.now()) {
  const future = (appointments ?? [])
    .map((a) => {
      const meetingAt =
        a.meetingDate && a.meetingTime ? buildMeetingAt(a.meetingDate, a.meetingTime) : null;
      const ms = meetingAt ? meetingAt.getTime() : null;
      return { app: a, meetingAt, ms };
    })
    .filter((x) => x.ms != null && (x.ms as number) > now)
    .sort((a, b) => (a.ms as number) - (b.ms as number));

  return future[0] ?? null;
}

export default function HomeScreen() {
  const router = useRouter();
  const { appointments } = usePlacesStore();

  const bufferMin = DEPARTURE_CONSTANTS.BUFFER_MINUTES;

  // 1) 가장 가까운 "미래" 약속 1개만 뽑기
  const [nowMs, tick] = useState(Date.now);
  useEffect(() => {
    const handle = setInterval(() => tick(Date.now()), 1000);
    return () => clearInterval(handle);
  }, []);
  const minute = Math.floor(nowMs / 60000);
  const nearest = useMemo(() => {
    const apps = Array.isArray(appointments) ? appointments : [];
    return pickNearestFuture(apps, minute * 60000);
  }, [appointments, minute]);

  const app = nearest?.app ?? null;
  const meetingAt = nearest?.meetingAt ?? null;

  const originPlace = app?.originPlace ?? null;
  const destPlace = app?.destPlace ?? null;
  const meetingDate = app?.meetingDate ?? null;
  const meetingTimeStr = app?.meetingTime ?? null;
  const selectedRoute = app?.selectedRoute ?? null;
  const isConfirmed = app?.isConfirmed ?? false;

  const isCameraVerified = app?.isCameraVerified ?? false;

  // 2) departureAt은 유틸 함수로 계산
  const departureAt = useMemo(() => {
    return calculateDepartureAt(meetingDate, meetingTimeStr, selectedRoute, bufferMin);
  }, [meetingDate, meetingTimeStr, selectedRoute, bufferMin]);

  // 3) 타이머
  const seconds = departureAt ? Math.max(0, Math.ceil((+departureAt - nowMs) / 1000)) : 0;

  const readyToShowResult = !!(
    app &&
    originPlace &&
    destPlace &&
    meetingDate &&
    meetingTimeStr &&
    selectedRoute &&
    meetingAt &&
    departureAt
  );

  // 4) 날씨 (destPlace 바뀔 때만 호출)
  const [destWeather, setDestWeather] = useState<WeatherDto | null>(null);
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [weatherError, setWeatherError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    const fetchDestWeather = async () => {
      setDestWeather(null);
      if (!destPlace) {
        setWeatherError(null);
        setWeatherLoading(false);
        return;
      }

      try {
        setWeatherLoading(true);
        setWeatherError(null);

        const res = await axios.get(`${API_BASE_URL}/api/weather`, {
          params: { lat: destPlace.lat, lon: destPlace.lng },
          timeout: API_CONSTANTS.WEATHER_TIMEOUT,
        });

        if (cancelled) return;
        setDestWeather(res.data.weather ?? null);
      } catch {
        if (cancelled) return;
        setWeatherError("날씨 정보를 불러오지 못했어요.");
      } finally {
        if (!cancelled) setWeatherLoading(false);
      }
    };

    fetchDestWeather();
    return () => {
      cancelled = true;
    };
  }, [destPlace]);

  const goDepartureCamera = () => {
    if (!app?.id) return;

    if (!departureAt) {
      Alert.alert("아직 준비가 안 됐어요", "경로/시간 설정을 먼저 완료해줘.");
      return;
    }

    router.push({
      pathname: "/departure-camera",
      params: { appId: app.id },
    });
  };

  const departureMs = departureAt?.getTime() ?? null;

  // 출발 전 10분 ~ 출발 후 5분
  const inCameraWindow =
    !!departureMs &&
    nowMs >= departureMs - DEPARTURE_CONSTANTS.CAMERA_WINDOW_EARLY_MINUTES * 60 * 1000 &&
    nowMs <= departureMs + DEPARTURE_CONSTANTS.CAMERA_WINDOW_LATE_MINUTES * 60 * 1000;

  // 5) 약속 없음 화면
  if (!app) {
    return (
      <ScrollView style={{ backgroundColor: "white" }}>
        <EmptySchedule />
      </ScrollView>
    );
  }

  const next = pickNearestFuture(
    appointments.filter((a) => a.id !== app.id),
    nowMs,
  )?.app;
  const tomorrow = new Date(nowMs);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowDate = [tomorrow.getFullYear(), tomorrow.getMonth() + 1, tomorrow.getDate()]
    .map((n) => String(n).padStart(2, "0"))
    .join("-");
  const enabled = isConfirmed && readyToShowResult && inCameraWindow && !isCameraVerified;
  const starts = departureAt
    ? clock(new Date(+departureAt - DEPARTURE_CONSTANTS.CAMERA_WINDOW_EARLY_MINUTES * 60000))
    : "";
  const subtitle = isCameraVerified
    ? "이 약속의 알림이 멈췄어요"
    : enabled
      ? "신발을 찍으면 알림이 멈춰요"
      : seconds > 0
        ? starts + "부터 인증할 수 있어요"
        : "인증 시간이 지났어요";
  return (
    <ScrollView style={{ backgroundColor: THEME.card }} contentContainerStyle={{ paddingBottom: 24 }}>
      {departureAt && (
        <TimerSection app={app} departure={departureAt} seconds={seconds} weather={destWeather} />
      )}
      <View style={{ paddingHorizontal: 22, gap: 18, paddingTop: 16 }}>
        {!destWeather && (weatherError || weatherLoading) && (
          <Text style={type.caption}>{weatherError || "날씨를 확인하고 있어요"}</Text>
        )}
        <Pressable
          accessibilityRole="button"
          disabled={!enabled}
          onPress={goDepartureCamera}
          style={{
            padding: 14,
            borderRadius: 15,
            flexDirection: "row",
            alignItems: "center",
            gap: 12,
            backgroundColor: enabled ? THEME.action : isCameraVerified ? "#F1F6F5" : THEME.bg,
          }}
        >
          <Ionicons
            name={isCameraVerified ? "checkmark" : "camera-outline"}
            size={22}
            color={enabled ? "white" : isCameraVerified ? "#24766A" : THEME.text}
          />
          <View style={{ flex: 1, gap: 3 }}>
            <Text style={[type.button, { color: enabled ? "white" : THEME.text }]}>
              {isCameraVerified
                ? "출발 인증 완료"
                : enabled
                  ? "사진으로 출발 인증하기"
                  : seconds > 0
                    ? "사진 인증 대기"
                    : "인증 시간 종료"}
            </Text>
            <Text style={[type.caption, { color: enabled ? "white" : THEME.muted }]}>{subtitle}</Text>
          </View>
          {enabled && <Ionicons name="chevron-forward" size={18} color="white" />}
        </Pressable>
        <View style={{ gap: 6 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
            <Text numberOfLines={1} style={[type.title, { flex: 1 }]}>
              {app.meetingTitle || destPlace?.name}
            </Text>
            <Text style={{ fontSize: 19, fontWeight: "700" }}>{meetingTimeStr}</Text>
          </View>
          <Text style={[type.caption, { color: THEME.muted }]}>
            {meetingAt?.toDateString() !== new Date().toDateString() ? meetingDate + " · " : ""}
            {destPlace?.name}
            {departureAt && selectedRoute
              ? " · " +
                clock(new Date(+departureAt + selectedRoute.summary.totalTimeMin * 60000)) +
                " 도착 예정"
              : ""}
          </Text>
        </View>
        <LiveButton id={isCameraVerified ? undefined : app.id} seconds={seconds} />
        {selectedRoute && <Trip route={selectedRoute} />}
        {next && (
          <Pressable
            onPress={() => router.push("/appointments-list")}
            style={{ flexDirection: "row", alignItems: "center", gap: 10, minHeight: 44 }}
          >
            <Text style={type.caption}>
              {next.meetingDate === tomorrowDate
                ? "내일"
                : next.meetingDate === meetingDate
                  ? "다음"
                  : next.meetingDate?.slice(5).replace("-", "/")}
            </Text>
            <Text style={[type.button, { flex: 1 }]} numberOfLines={1}>
              {next.meetingTitle}
            </Text>
            <Text>{next.meetingTime}</Text>
            <Ionicons name="chevron-forward" size={15} />
          </Pressable>
        )}
      </View>
    </ScrollView>
  );
}
