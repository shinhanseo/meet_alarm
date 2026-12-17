import { SafeAreaView } from "react-native-safe-area-context";
import { THEME } from "@/src/styles/theme";
import { View, Pressable, Text, ActivityIndicator } from "react-native";
import MapView, { Region } from "react-native-maps";
import * as Location from "expo-location";
import { useState, useEffect, useRef, useCallback } from "react";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { API_BASE_URL } from "@/src/config/env";
import axios from "axios";
import { usePlacesStore } from "@/src/store/usePlacesStore";
import { getOrCreateInstallId } from "@/src/lib/installId";
import { styles } from "./styles";

type Place = {
  name: string;
  address: string;
  lat: number;
  lng: number;
};

export default function MapPickScreen() {
  const router = useRouter();
  const { mode, scope, type, editId } = useLocalSearchParams<{
    mode: "origin" | "dest";
    scope: "draft" | "house";
    type: "create" | "update";
    editId?: string;
  }>();

  const isHouse = scope === "house";

  const [region, setRegion] = useState<Region | null>(null);

  const [address, setAddress] = useState<string>("");
  const [name, setName] = useState<string>("");
  const [buildingName, setBuildingName] = useState<string>("");

  const [addrLoading, setAddrLoading] = useState(false);
  const [addrError, setAddrError] = useState<string>("");

  const { setDraftPlace, setMyHouse } = usePlacesStore();

  const requestSeq = useRef(0);

  const actionText = isHouse ? "우리집 등록" : mode === "origin" ? "출발지로 설정" : "목적지로 설정";

  const hasResolvedText = !!(buildingName || name || address);

  const displayLocationText = hasResolvedText
    ? buildingName || name || address
    : addrLoading
      ? "주소 불러오는 중..."
      : addrError
        ? "주소를 불러오지 못했어요"
        : "주소 불러오는 중...";

  const reverseGeocode = async (lat: number, lng: number) => {
    const seq = ++requestSeq.current;

    try {
      setAddrLoading(true);
      setAddrError("");
      const installId = await getOrCreateInstallId();

      const res = await axios.get(`${API_BASE_URL}/api/places/map-pick`, {
        params: { lat, lng },
        timeout: 10_000,
        headers: {
          "x-install-id": installId,
        },
      });

      if (seq !== requestSeq.current) return;

      const addr = res.data?.place?.address ?? "";
      const placeName = res.data?.place?.name ?? "";
      const bname = res.data?.place?.buildingName ?? "";

      setAddress(addr);
      setName(placeName);
      setBuildingName(bname);
    } catch {
      if (seq !== requestSeq.current) return;
      setAddrError("주소를 불러오지 못했어요");
      setAddress("");
      setName("");
      setBuildingName("");
    } finally {
      if (seq === requestSeq.current) setAddrLoading(false);
    }
  };

  const selectPlace = (place: Place) => {
    if (isHouse) {
      setMyHouse(place);
      router.replace("/setting");
      return;
    }

    if (!mode) {
      router.back();
      return;
    }

    setDraftPlace(mode, place);
    if (type === "update") {
      if (!editId) {
        router.replace("/appointments-list");
        return;
      }

      router.back();
      return;
    }

    router.replace("/create-meeting");
  };

  const map = useRef<MapView>(null);
  const [located, setLocated] = useState(false);
  const locate = useCallback(async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") return;
      const location = await Location.getCurrentPositionAsync({});
      setLocated(true);
      const r = {
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01,
      };
      if (map.current) map.current.animateToRegion(r);
      else setRegion(r);
    } catch {
      setLocated(false);
    }
  }, []);
  useEffect(() => {
    void locate().finally(() =>
      setRegion(
        (prev) =>
          prev ?? { latitude: 37.5665, longitude: 126.978, latitudeDelta: 0.04, longitudeDelta: 0.04 },
      ),
    );
  }, [locate]);

  if (!region) {
    return (
      <View style={styles.loadingWrap}>
        <ActivityIndicator />
        <Text style={{ marginTop: 10 }}>내 위치 불러오는 중...</Text>

        <Pressable style={styles.backBtn} onPress={() => router.back()}>
          <Text style={styles.backText}>뒤로</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={{ flex: 1 }}>
      <SafeAreaView edges={["top"]} style={{ backgroundColor: THEME.card }}>
        <View style={{ height: 54, alignItems: "center", justifyContent: "center" }}>
          <Text style={{ fontSize: 18, fontWeight: "700" }}>지도에서 선택</Text>
          <Pressable
            accessibilityLabel="뒤로"
            hitSlop={12}
            style={{ position: "absolute", left: 20 }}
            onPress={() => router.back()}
          >
            <Ionicons name="chevron-back" size={24} />
          </Pressable>
        </View>
      </SafeAreaView>
      <View style={{ flex: 1 }}>
        <MapView
          ref={map}
          onMapReady={() => reverseGeocode(region.latitude, region.longitude)}
          style={{ flex: 1 }}
          initialRegion={region}
          showsUserLocation={located}
          userInterfaceStyle="light"
          onRegionChangeComplete={(r) => {
            setRegion(r);
            reverseGeocode(r.latitude, r.longitude);
          }}
        />

        <View style={styles.centerPin} pointerEvents="none">
          <Ionicons name="location-sharp" size={36} color={THEME.action} />
        </View>

        <View style={{ position: "absolute", top: 16, right: 16, gap: 8 }}>
          {(["add", "remove", "locate-outline"] as const).map((icon, i) => (
            <Pressable
              key={icon}
              accessibilityLabel={["확대", "축소", "현재 위치"][i]}
              style={{
                backgroundColor: "white",
                width: 44,
                height: 44,
                borderRadius: 22,
                justifyContent: "center",
                alignItems: "center",
              }}
              onPress={() => {
                if (i === 2) {
                  void locate();
                  return;
                }
                const factor = i === 0 ? 0.5 : 2;
                map.current?.animateToRegion(
                  {
                    ...region,
                    latitudeDelta: region.latitudeDelta * factor,
                    longitudeDelta: region.longitudeDelta * factor,
                  },
                  250,
                );
              }}
            >
              <Ionicons name={icon} size={20} />
            </Pressable>
          ))}
        </View>
      </View>
      <View style={styles.bottomContainer} pointerEvents="box-none">
        <View style={styles.coordBox} pointerEvents="none">
          <Text style={{ color: THEME.muted, marginBottom: 8 }}>선택한 위치</Text>
          <Text style={{ fontSize: 19, fontWeight: "700", color: THEME.text }}>
            {displayLocationText}
          </Text>
          {!!address && address !== displayLocationText && (
            <Text style={{ color: THEME.muted, marginTop: 8 }}>{address}</Text>
          )}
          {!!addrError && <Text style={{ marginTop: 6 }}>{addrError}</Text>}
        </View>

        <Pressable
          style={[styles.confirmBtn, addrLoading && { opacity: 0.6 }]}
          disabled={addrLoading}
          onPress={() =>
            selectPlace({
              name: buildingName || name || address || "선택한 위치",
              address: address || "주소 정보 없음",
              lat: region.latitude,
              lng: region.longitude,
            })
          }
        >
          <Text style={styles.confirmText}>{actionText}</Text>
        </Pressable>
      </View>
    </View>
  );
}
