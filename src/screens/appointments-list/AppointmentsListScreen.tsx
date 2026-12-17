import { Ionicons } from "@expo/vector-icons";
import { THEME } from "@/src/styles/theme";
import { EmptySchedule } from "@/src/components/ui/EmptySchedule";
import { useEffect, useMemo, useState } from "react";
import { FlatList, Text, View, ScrollView, Pressable } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";

import { usePlacesStore } from "@/src/store/usePlacesStore";

import AppointmentCard, { type AppointmentListItem } from "./components/AppointmentCard";
import { styles } from "./styles";
import { buildMeetingAt } from "./utils";

type RawAppointmentItem = AppointmentListItem & {
  meetingDate: string | null;
  meetingTime: string | null;
  ms: number | null;
};

function groupLabel(day: string) {
  const d = new Date(day + "T00:00:00"),
    today = new Date();
  today.setHours(0, 0, 0, 0);
  const diff = Math.round((+d - +today) / 86400000);
  const label = diff === 0 ? "오늘" : diff === 1 ? "내일" : "";
  return (
    label +
    "  " +
    (d.getMonth() + 1) +
    "월 " +
    d.getDate() +
    "일 (" +
    "일월화수목금토"[d.getDay()] +
    ")"
  );
}
export default function AppointmentsListScreen() {
  const { appointments, deleteAppointment } = usePlacesStore();
  const router = useRouter();
  const { notice } = useLocalSearchParams<{ notice?: string }>();
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => router.setParams({ notice: "" }), 4000);
    return () => clearTimeout(timer);
  }, [notice, router]);
  const [openKey, setOpenKey] = useState<string | null>(null);
  const [now, refreshTime] = useState(Date.now);
  useEffect(() => {
    const t = setInterval(() => refreshTime(Date.now()), 30000);
    return () => clearInterval(t);
  }, []);
  const items = useMemo<AppointmentListItem[]>(() => {
    return (appointments ?? [])
      .map((a: any, idx: number): RawAppointmentItem => {
        const meetingAt =
          a?.meetingDate && a?.meetingTime ? buildMeetingAt(a.meetingDate, a.meetingTime) : null;

        const ms = meetingAt ? meetingAt.getTime() : null;

        const selectedRoute = a?.selectedRoute ?? null;
        const segments = selectedRoute?.segments ?? [];

        const title = (a?.meetingTitle ?? "").trim();

        return {
          key: a?.id ?? String(idx),
          id: a?.id ?? null,
          dbId: a?.dbId ?? null,
          meetingDate: a?.meetingDate ?? null,
          meetingTime: a?.meetingTime ?? null,
          originName: a?.originPlace?.name ?? "출발지",
          destName: a?.destPlace?.name ?? "목적지",
          meetingTitle: title,
          segments,
          route: selectedRoute,
          ms,
        };
      })
      .filter((x): x is RawAppointmentItem & { meetingDate: string; meetingTime: string; ms: number } =>
        Boolean(x.meetingDate && x.meetingTime && x.ms != null),
      )
      .filter((x) => x.ms > now)
      .sort((a, b) => a.ms - b.ms)
      .map(({ ms, ...item }) => item);
  }, [appointments, now]);

  if (!items.length)
    return (
      <ScrollView style={{ backgroundColor: "white" }}>
        <EmptySchedule list />
      </ScrollView>
    );

  return (
    <SafeAreaView style={styles.container} edges={["top", "left", "right"]}>
      <View
        style={[
          styles.header,
          { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
        ]}
      >
        <Text style={styles.headerTitle}>약속 목록</Text>
        <Pressable
          accessibilityLabel="약속 만들기"
          hitSlop={12}
          onPress={() => router.push("/create-meeting")}
        >
          <Ionicons name="add" size={24} color={THEME.text} />
        </Pressable>
      </View>

      <FlatList
        data={items}
        keyExtractor={(item) => item.key}
        contentContainerStyle={styles.listContent}
        ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
        renderItem={({ item, index }) => (
          <View>
            {(index === 0 || items[index - 1].meetingDate !== item.meetingDate) && (
              <Text
                style={{
                  fontSize: 16,
                  color: THEME.text,
                  fontWeight: "700",
                  marginTop: index ? 14 : 0,
                  marginBottom: 12,
                }}
              >
                {groupLabel(item.meetingDate)}
              </Text>
            )}
            <AppointmentCard
              item={item}
              isOpen={openKey === item.key}
              onToggleOpen={() => setOpenKey(openKey === item.key ? null : item.key)}
              onEdit={(id) => {
                router.push({ pathname: "/update-meeting", params: { id } });
              }}
              onDeleteLocal={(id) => deleteAppointment(id)}
              onCloseIfOpen={() => setOpenKey((prev) => (prev === item.key ? null : prev))}
            />
          </View>
        )}
      />
      {!!notice && (
        <View
          pointerEvents="none"
          style={{
            position: "absolute",
            bottom: 16,
            left: 20,
            right: 20,
            padding: 16,
            backgroundColor: THEME.action,
            borderRadius: 15,
          }}
        >
          <Text accessibilityLiveRegion="polite" style={{ color: THEME.onAction, textAlign: "center" }}>
            {notice}
          </Text>
        </View>
      )}
    </SafeAreaView>
  );
}
