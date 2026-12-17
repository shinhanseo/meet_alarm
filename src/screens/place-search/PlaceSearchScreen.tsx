import { THEME } from "@/src/styles/theme";
import { useEffect, useState } from "react";
import { View, TextInput, FlatList, Pressable, Text, ActivityIndicator } from "react-native";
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

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={styles.container}>
        <View style={styles.headerRow}>
          <Pressable hitSlop={12} accessibilityLabel="뒤로" onPress={() => router.back()}>
            <Ionicons name="chevron-back" size={24} color={THEME.text} />
          </Pressable>
          <Text style={styles.header}>
            {isHouse ? "우리집 등록" : mode === "origin" ? "출발지 검색" : "목적지 검색"}
          </Text>

          <Pressable
            onPress={goMapPick}
            hitSlop={10}
            style={styles.iconBtn}
            accessibilityRole="button"
            accessibilityLabel="지도에서 위치 선택"
          >
            <Ionicons name="map-outline" size={22} color={THEME.text} />
          </Pressable>
        </View>

        <TextInput
          value={q}
          onChangeText={setQ}
          placeholder="장소명 또는 주소 검색"
          style={styles.input}
          autoFocus
        />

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
              <Pressable style={styles.item} onPress={() => selectPlace(item)}>
                <Text style={styles.itemTitle}>{item.name}</Text>
                <Text style={styles.itemSub}>{item.address}</Text>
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
