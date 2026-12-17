import { clock, departure } from "@/src/components/Trip";
import { Ionicons } from "@expo/vector-icons";
import { Action } from "@/src/components/ui/Action";
import { useEffect, useMemo, useState } from "react";
import { View, FlatList, Pressable, Text, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import axios, { isAxiosError } from "axios";
import { usePlacesStore } from "@/src/store/usePlacesStore";
import { API_BASE_URL } from "@/src/config/env";
import { Route } from "@/src/types";
import { useLocalSearchParams, useRouter } from "expo-router";

import { SegmentChip } from "@/src/components/SegmentChip";

import { getOrCreateInstallId } from "@/src/lib/installId";

import { styles } from "./styles";

type RouteItem = Route;

const formatWon = (n: number) => `${Number(n || 0).toLocaleString("ko-KR")}원`;

export default function DirectionSearchScreen() {
  const router = useRouter();
  const { type } = useLocalSearchParams<{
    type: "create" | "update";
    editId?: string;
  }>();
  const { draft, setDraftSelectedRoute } = usePlacesStore();
  const originPlace = draft?.originPlace ?? null;
  const destPlace = draft?.destPlace ?? null;

  const [loading, setLoading] = useState(true);
  const [routes, setRoutes] = useState<RouteItem[]>([]);
  const [selectedIndex, setSelectedIndex] = useState(0);

  const [retry, setRetry] = useState(0);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    setFailed(false);
    setLoading(true);
    const directionSearch = async () => {
      try {
        const installId = await getOrCreateInstallId();
        const res = await axios.post(
          `${API_BASE_URL}/api/direction/find`,
          {
            startX: originPlace!.lng,
            startY: originPlace!.lat,
            endX: destPlace!.lng,
            endY: destPlace!.lat,
          },
          {
            headers: {
              "x-install-id": installId,
            },
          },
        );

        setRoutes(res.data.routes ?? []);
        setSelectedIndex(0);
      } catch (e) {
        setFailed(!(isAxiosError(e) && e.response?.status === 404));
        setRoutes([]);
        setSelectedIndex(0);
      } finally {
        setLoading(false);
      }
    };

    if (originPlace && destPlace) directionSearch();
    else setLoading(false);
  }, [originPlace, destPlace, retry]);

  const selectedRoute = useMemo(() => routes[selectedIndex], [routes, selectedIndex]);

  const leave = (route: Route) => {
    const d = departure(draft?.meetingDate ?? null, draft?.meetingTime ?? null, route);
    return d ? clock(d) : "";
  };
  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator />
        <Text style={{ marginTop: 10, backgroundColor: "#fff" }}>경로 탐색 중...</Text>
      </View>
    );
  }

  if (!originPlace || !destPlace || !routes.length) {
    return (
      <View style={[styles.center, { padding: 24, gap: 16 }]}>
        <Text style={styles.centerTitle}>
          {failed ? "경로를 불러오지 못했어요" : "이 구간의 경로가 없어요"}
        </Text>
        <Text>{failed ? "인터넷 연결을 확인해주세요." : "출발지와 목적지를 다시 확인해주세요."}</Text>
        {failed && <Action label="다시 시도" onPress={() => setRetry((n) => n + 1)} />}
        <Action tone="secondary" label="약속 정보 변경" onPress={() => router.back()} />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View style={{ alignItems: "center", justifyContent: "center", height: 44, marginBottom: 14 }}>
          <Pressable
            accessibilityLabel="뒤로"
            hitSlop={10}
            onPress={() => router.back()}
            style={{ position: "absolute", left: 0 }}
          >
            <Ionicons name="chevron-back" size={22} />
          </Pressable>
          <Text style={{ fontWeight: "700", fontSize: 18 }}>경로 선택</Text>
        </View>
        <Text style={{ fontSize: 21, fontWeight: "700", marginBottom: 6 }}>
          {originPlace.name} → {destPlace.name}
        </Text>
        <Text style={styles.cardMeta}>
          {draft?.meetingDate}　{draft?.meetingTime} 약속
        </Text>
        <View style={[styles.cardTop, { marginTop: 18 }]}>
          <Text style={styles.cardTitle}>대중교통 {routes.length}개</Text>
          <Text style={styles.meta}>출발 시각에 여유 10분 반영</Text>
        </View>
      </View>
      <FlatList
        data={routes}
        keyExtractor={(_, idx) => String(idx)}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.center}>
            <Text>경로가 없습니다.</Text>
          </View>
        }
        renderItem={({ item, index }) => {
          const active = index === selectedIndex;

          return (
            <Pressable
              accessibilityRole="radio"
              accessibilityState={{ checked: active }}
              onPress={() => setSelectedIndex(index)}
              style={[styles.card, active && styles.cardActive]}
            >
              <View style={styles.cardTop}>
                <Text style={styles.bigTime}>
                  {item.summary.totalTimeText} <Text style={styles.cardTime}> {leave(item)} 출발</Text>
                </Text>
                <Ionicons
                  name={active ? "checkmark-circle" : "ellipse-outline"}
                  size={24}
                  color={active ? "#202124" : "#d8dee6"}
                />
              </View>
              <Text style={styles.cardMeta}>
                환승 {item.summary.transferCount}회 · 도보 {item.summary.totalWalkTimeText} ·{" "}
                {formatWon(item.summary.totalFare)}
              </Text>
              <View style={styles.chipsWrap}>
                {item.segments?.map((seg, i) => (
                  <SegmentChip key={`${index}-${i}`} seg={seg} />
                ))}
              </View>
            </Pressable>
          );
        }}
      />

      <View style={styles.bottomBar}>
        <Pressable
          style={[styles.primaryBtn, !selectedRoute && { opacity: 0.5 }]}
          disabled={!selectedRoute}
          onPress={() => {
            if (!selectedRoute) return;
            setDraftSelectedRoute(selectedRoute);
            if (type === "update") {
              router.back();
              return;
            }

            router.replace("/create-meeting");
          }}
        >
          <Text style={styles.primaryBtnText}>
            {selectedRoute && leave(selectedRoute)} 출발 경로 선택
          </Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}
