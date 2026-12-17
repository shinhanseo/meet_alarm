import * as Location from "expo-location";
import { THEME } from "@/src/styles/theme";
import { useEffect, useState } from "react";
import { View, Alert, TextInput, FlatList, Pressable, Text, ActivityIndicator } from "react-native";
import { useLocalSearchParams, useRouter, Stack } from "expo-router";
import axios from "axios";
import { Ionicons } from "@expo/vector-icons";

import { usePlacesStore } from "@/src/store/usePlacesStore";
import { API_BASE_URL } from "@/src/config/env";
import { API_CONSTANTS } from "@/src/constants";
import { Place } from "@/src/types";
import { getOrCreateInstallId } from "@/src/lib/installId";

import { styles } from "./styles";

export default function PlaceSearchScreen() {
  const router = useRouter();
  const { mode, scope, type, editId } = useLocalSearchParams<{
    mode: "origin" | "dest";
    scope: "draft" | "house";
    type: "create" | "update";
    editId?: string;
  }>();

  const { setDraftPlace, setMyHouse } = usePlacesStore();

  const isHouse = scope === "house";
  const [q, setQ] = useState("");
  const [items, setItems] = useState<Place[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => {
      const query = q.trim();
      if (!query) {
        setItems([]);
        return;
      }
      search(query);
    }, API_CONSTANTS.SEARCH_DEBOUNCE_MS);

    return () => clearTimeout(t);
  }, [q]);

  const [failed, setFailed] = useState(false);
  const search = async (query: string) => {
    try {
      setFailed(false);
      setLoading(true);
      const installId = await getOrCreateInstallId();

      const res = await axios.get(`${API_BASE_URL}/api/places/search`, {
        params: { q: query },
        timeout: API_CONSTANTS.SEARCH_TIMEOUT,
        headers: {
          "x-install-id": installId,
        },
      });

      setItems(res.data?.places ?? []);
    } catch {
      setFailed(true);
      setItems([]);
    } finally {
      setLoading(false);
    }
  };

  const selectPlace = (place: Place) => {
    if (!mode) {
      router.back();
      return;
    }

    if (isHouse) {
      setMyHouse(place);
      router.back();
      return;
    }

    setDraftPlace(mode, place);

    if (type === "update") {
      router.back();
      return;
    }

    router.replace("/create-meeting");
  };

  const goMapPick = () => {
    if (!mode) return;
    router.replace({
      pathname: "/map-pick",
      params: { mode, scope, type, editId },
    });
  };

  const locate = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        Alert.alert("위치 권한이 필요해요", "지도에서 직접 선택할 수도 있어요.");
        return;
      }
      if (isHouse) {
        goMapPick();
        return;
      }
      const location = await Location.getCurrentPositionAsync({});
      selectPlace({
        name: "현재 위치",
        address: "내 위치",
        lat: location.coords.latitude,
        lng: location.coords.longitude,
      });
    } catch {
      Alert.alert("위치를 찾지 못했어요", "지도에서 직접 선택해주세요.");
    }
  };
  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={styles.container}>
        <View style={styles.headerRow}>
          <Pressable hitSlop={12} accessibilityLabel="뒤로" onPress={() => router.back()}>
            <Ionicons name="chevron-back" size={24} color={THEME.text} />
          </Pressable>
          <Text style={styles.header}>
            {isHouse ? "우리집 등록" : mode === "origin" ? "출발지 검색" : "도착지 검색"}
          </Text>

          <View style={{ width: 24 }} />
        </View>
        <View
          style={{
            backgroundColor: THEME.subtle,
            paddingHorizontal: 14,
            flexDirection: "row",
            alignItems: "center",
            gap: 9,
            borderRadius: 14,
          }}
        >
          <Ionicons name="search-outline" size={20} />
          <TextInput
            style={{ flex: 1, height: 48, fontSize: 16 }}
            value={q}
            onChangeText={setQ}
            placeholder="장소명 또는 주소 검색"
            autoFocus
          />
          {!!q && (
            <Pressable accessibilityLabel="검색어 지우기" hitSlop={10} onPress={() => setQ("")}>
              <Ionicons name="close" size={20} />
            </Pressable>
          )}
        </View>
        <View style={{ flexDirection: "row", gap: 8, marginVertical: 16 }}>
          {["지도에서 선택", "현재 위치"].map((label, i) => (
            <Pressable
              key={label}
              onPress={i ? locate : goMapPick}
              style={{
                height: 38,
                flexDirection: "row",
                alignItems: "center",
                borderColor: THEME.border,
                borderWidth: 1,
                borderRadius: 20,
                paddingHorizontal: 12,
                gap: 5,
              }}
            >
              <Ionicons name={i ? "locate-outline" : "map-outline"} size={17} />
              <Text style={{ fontSize: 13, fontWeight: "600" }}>{label}</Text>
            </Pressable>
          ))}
        </View>
        {!!items.length && !loading && (
          <Text style={{ fontSize: 13, color: THEME.muted, marginVertical: 8 }}>
            검색 결과 {items.length}개
          </Text>
        )}
        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator />
            <Text style={{ marginTop: 8 }}>검색 중...</Text>
          </View>
        ) : (
          <FlatList
            data={items}
            keyExtractor={(item, idx) => item.name + idx}
            keyboardShouldPersistTaps="handled"
            renderItem={({ item }) => (
              <Pressable
                style={[
                  styles.item,
                  { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 17 },
                ]}
                onPress={() => selectPlace(item)}
              >
                <Ionicons name="location-outline" color={THEME.muted} size={21} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.itemTitle}>{item.name}</Text>
                  <Text style={styles.itemSub}>{item.address}</Text>
                </View>
                <Ionicons name="chevron-forward" color={THEME.muted} size={16} />
              </Pressable>
            )}
            ListEmptyComponent={
              failed && q.trim() ? (
                <Pressable onPress={() => search(q.trim())}>
                  <Text style={styles.empty}>검색에 실패했어요. 다시 시도하기</Text>
                </Pressable>
              ) : q.trim() ? (
                <Text style={styles.empty}>검색 결과가 없어요.</Text>
              ) : (
                <Text style={styles.empty}>장소명 또는 주소 검색</Text>
              )
            }
          />
        )}
      </View>
    </>
  );
}
