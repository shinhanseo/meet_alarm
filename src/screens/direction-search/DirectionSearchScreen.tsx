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
        <Pressable
          accessibilityLabel="뒤로"
          onPress={() => router.back()}
          style={{ flexDirection: "row", gap: 8, alignItems: "center", marginBottom: 16 }}
        >
          <Ionicons name="chevron-back" size={22} />
          <Text style={{ fontSize: 19, fontWeight: "700" }}>경로 선택</Text>
        </Pressable>
        <Text style={styles.headerTitle}>
          {originPlace.name ?? "출발"} → {destPlace.name ?? "도착"}
        </Text>

        {selectedRoute ? (
          <>
            <View style={styles.headerRow}>
              <Text style={styles.bigTime}>{selectedRoute.summary.totalTimeText}</Text>
              <Text style={styles.meta}>
                · {formatWon(selectedRoute.summary.totalFare)} · 환승{" "}
                {selectedRoute.summary.transferCount}회
              </Text>
            </View>

            <View style={styles.badgeRow}>
              <View style={styles.badge}>
                <Text style={styles.badgeText}>도보 {selectedRoute.summary.totalWalkTimeText}</Text>
              </View>
              <View style={styles.badge}>
                <Text style={styles.badgeText}>경로 {routes.length}개</Text>
              </View>
            </View>
          </>
        ) : (
          <Text style={styles.meta}>경로가 없습니다.</Text>
        )}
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
                <Text style={[styles.cardTitle, active && styles.cardTitleActive]}>
                  {active ? "✓  " : ""}
                  {index + 1}번 경로
                </Text>
                <Text style={[styles.cardTime, active && styles.cardTimeActive]}>
                  {item.summary.totalTimeText}
                </Text>
              </View>

              <Text style={styles.cardMeta}>
                {formatWon(item.summary.totalFare)} · 환승 {item.summary.transferCount}회 · 도보{" "}
                {item.summary.totalWalkTimeText}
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
          <Text style={styles.primaryBtnText}>이 경로 선택</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}
