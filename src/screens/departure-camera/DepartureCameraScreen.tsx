import { Action } from "@/src/components/ui/Action";
import { Sheet } from "@/src/components/ui/Sheet";
import { clock } from "@/src/components/Trip";
import { THEME, type } from "@/src/styles/theme";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { Image, View, ScrollView, Text, Pressable, ActivityIndicator, Linking } from "react-native";
import React, { useMemo, useRef, useState } from "react";
import { useLocalSearchParams, useRouter } from "expo-router";
import { CameraView, useCameraPermissions, CameraType } from "expo-camera";
import * as Location from "expo-location";
import { styles } from "./styles";

import { usePlacesStore } from "../../store/usePlacesStore";
import { evaluateShoeProof, deleteCapturedPhotoSafely } from "@/src/lib/camera";
import { calculateDepartureAt } from "@/src/utils/calculateDepartureAt";
import { sendPhotoForVerdict } from "@/src/lib/photoApi";
import { DEPARTURE_CONSTANTS, LOCATION_CONSTANTS, PHOTO_CONSTANTS } from "@/src/constants";
import { Appointment } from "@/src/types";

export default function DepartureCameraScreen() {
  const router = useRouter();
  const { appId } = useLocalSearchParams<{ appId: string }>();

  const [permission, requestPermission] = useCameraPermissions();

  const insets = useSafeAreaInsets();
  const [notice, show] = useState<{
    title: string;
    message: string;
    ok?: boolean;
    settings?: boolean;
  } | null>(null);
  const [info, setInfo] = useState(false);
  const cameraRef = useRef<CameraView>(null);

  const [isTaking, setIsTaking] = useState(false);
  const [facing, setFacing] = useState<CameraType>("back");

  const { setCameraVerified, cancelDepartureAlarm, cancelVerifyNag } = usePlacesStore();
  const appt = usePlacesStore((s) => s.appointments?.find((a: Appointment) => a.id === appId));

  const departureAt = useMemo(() => {
    if (!appt?.meetingDate || !appt?.meetingTime || !appt?.selectedRoute) return null;
    return calculateDepartureAt(
      appt.meetingDate,
      appt.meetingTime,
      appt.selectedRoute,
      DEPARTURE_CONSTANTS.BUFFER_MINUTES,
    );
  }, [appt?.meetingDate, appt?.meetingTime, appt?.selectedRoute]);

  if (!appId || !appt) {
    return (
      <View style={styles.center}>
        <Text style={styles.centerText}>약속 정보를 찾을 수 없어요.</Text>
        <Pressable style={styles.primaryBtn} onPress={() => router.back()}>
          <Text style={styles.btnText}>뒤로가기</Text>
        </Pressable>
      </View>
    );
  }

  const origin = appt.originPlace ?? null;

  if (!origin || origin.lat == null || origin.lng == null) {
    return (
      <View style={styles.center}>
        <Text style={styles.centerText}>출발지가 없어서 인증을 할 수 없어요.</Text>
        <Pressable style={styles.primaryBtn} onPress={() => router.back()}>
          <Text style={styles.btnText}>뒤로가기</Text>
        </Pressable>
      </View>
    );
  }

  if (!departureAt) {
    return (
      <View style={styles.center}>
        <Text style={styles.centerText}>출발 시간을 계산할 수 없어요. (경로/시간 설정 필요)</Text>
        <Pressable style={styles.primaryBtn} onPress={() => router.back()}>
          <Text style={styles.btnText}>뒤로가기</Text>
        </Pressable>
      </View>
    );
  }

  if (!permission) return <View />;

  const radius = LOCATION_CONSTANTS.ALLOWED_RADIUS_METERS;
  const range =
    clock(new Date(+departureAt - DEPARTURE_CONSTANTS.CAMERA_WINDOW_EARLY_MINUTES * 60000)) +
    " – " +
    clock(new Date(+departureAt + DEPARTURE_CONSTANTS.CAMERA_WINDOW_LATE_MINUTES * 60000));
  const back = () => (router.canGoBack() ? router.back() : router.replace("/"));
  const explain = (title: string, message: string) => show({ title, message });
  if (!permission.granted) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: "white" }}>
        <View style={{ flexDirection: "row", paddingHorizontal: 20, height: 54, alignItems: "center" }}>
          <Pressable hitSlop={14} accessibilityLabel="뒤로" onPress={back}>
            <Ionicons name="chevron-back" size={22} />
          </Pressable>
          <Text style={[type.button, { flex: 1, textAlign: "center", paddingRight: 22 }]}>
            출발 인증
          </Text>
        </View>
        <ScrollView contentContainerStyle={{ padding: 24, gap: 18, flexGrow: 1 }}>
          <Image
            source={require("../../../assets/bears/bear_camera.png")}
            style={{ width: 106, height: 125, marginTop: 30 }}
            resizeMode="contain"
          />
          <Text style={type.hero}>신발 사진으로{"\n"}출발을 인증해요</Text>
          <Text style={[type.body, { color: THEME.muted }]}>
            신발을 신은 발을 찍으면 사진과 출발 위치를 확인한 뒤 반복 알림을 멈춰요.
          </Text>
          {["카메라", "위치"].map((title, i) => (
            <View
              key={title}
              style={{
                flexDirection: "row",
                gap: 14,
                paddingTop: 18,
                borderTopWidth: 1,
                borderColor: THEME.border,
              }}
            >
              <Ionicons name={i ? "location-outline" : "camera-outline"} size={22} />
              <View style={{ flex: 1, gap: 6 }}>
                <Text style={type.button}>{title}</Text>
                <Text style={[type.caption, { color: THEME.muted }]}>
                  {i
                    ? "출발지 반경 " + radius + "m 안에 있는지 확인해요."
                    : "신발 확인을 위해 촬영한 사진을 서버로 보내요."}
                </Text>
              </View>
            </View>
          ))}
          <View style={{ flexGrow: 1 }} />
          <Action
            label={permission.canAskAgain ? "카메라 허용하기" : "카메라 설정 열기"}
            onPress={() => (permission.canAskAgain ? requestPermission() : Linking.openSettings())}
          />
          <Pressable hitSlop={10} onPress={back}>
            <Text style={[type.caption, { textAlign: "center", color: THEME.muted }]}>
              다음에 할래요
            </Text>
          </Pressable>
        </ScrollView>
      </SafeAreaView>
    );
  }

  const onPressTake = async () => {
    if (isTaking) return;
    setIsTaking(true);

    let capturedUri: string | null = null;

    try {
      const photo = await cameraRef.current?.takePictureAsync?.({
        quality: 0.7,
        skipProcessing: false,
      });

      if (!photo?.uri) {
        explain("촬영 실패", "사진을 찍지 못했어요. 다시 시도해주세요");
        return;
      }

      capturedUri = photo.uri;
      if (!capturedUri) return;

      const p = await sendPhotoForVerdict(capturedUri);

      if (!p.isShoe || p.confidence < PHOTO_CONSTANTS.MIN_CONFIDENCE) {
        explain(
          "신발이 잘 안 보여요",
          p.confidence < PHOTO_CONSTANTS.MIN_CONFIDENCE
            ? "판정이 애매해요. 신발이 프레임 중앙에 오게 다시 찍어주세요."
            : "신발이 보이도록 다시 찍어주세요!",
        );
        return;
      }

      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        await deleteCapturedPhotoSafely(photo.uri);
        show({
          title: "위치 권한이 필요해요",
          message: "출발지 근처인지 확인하려면 위치 권한을 허용해주세요.",
          settings: true,
        });
        return;
      }

      const loc = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      const verdict = evaluateShoeProof({
        departureAtMs: departureAt.getTime(),
        homeLat: origin.lat,
        homeLng: origin.lng,
        currentLat: loc.coords.latitude,
        currentLng: loc.coords.longitude,
        allowedRadiusM: LOCATION_CONSTANTS.ALLOWED_RADIUS_METERS,
        allowEarlyMs: DEPARTURE_CONSTANTS.CAMERA_WINDOW_EARLY_MINUTES * 60 * 1000,
        allowLateMs: DEPARTURE_CONSTANTS.CAMERA_WINDOW_LATE_MINUTES * 60 * 1000,
      });

      if (verdict.ok) {
        setCameraVerified(appId, true);
        await Promise.all([cancelDepartureAlarm(appId), cancelVerifyNag(appId)]);

        show({ title: "출발 인증 완료", message: "이 약속의 출발 알림이 멈췄어요.", ok: true });
      } else {
        const msg =
          verdict.reason === "too_far"
            ? `출발지 근처에서 찍어주세요!\n(현재 약 ${Math.round(verdict.distanceMFromHome ?? 0)}m)`
            : verdict.reason === "too_early"
              ? "아직 너무 일러요! 출발 시간에 가까워지면 다시 찍어주세요."
              : verdict.reason === "too_late"
                ? "조금 늦었어요.. 그래도 다음엔 더 빨리 출발해보세요!"
                : "인증에 실패했어요. 다시 시도해주세요.";

        explain("인증 실패", msg);
      }
    } catch (e) {
      console.error(e);
      explain("오류", "처리 중 문제가 생겼어요");
    } finally {
      setIsTaking(false);
      if (capturedUri) await deleteCapturedPhotoSafely(capturedUri);
    }
  };

  return (
    <View style={styles.container}>
      <CameraView ref={cameraRef} style={styles.camera} facing={facing} animateShutter />

      <View
        pointerEvents="none"
        style={{ position: "absolute", inset: 0, backgroundColor: "#00000025" }}
      />
      <SafeAreaView
        edges={["top"]}
        pointerEvents="box-none"
        style={{ position: "absolute", inset: 0, alignItems: "center" }}
      >
        <View style={{ width: "100%", padding: 16, flexDirection: "row", alignItems: "center" }}>
          <Pressable accessibilityLabel="닫기" disabled={isTaking} onPress={back} style={styles.circle}>
            <Ionicons name="close" size={24} color="white" />
          </Pressable>
          <Text
            style={[styles.btnText, { flex: 1, textAlign: "center", paddingRight: 44, fontSize: 18 }]}
          >
            출발 인증
          </Text>
        </View>
        <Text style={styles.btnText}>
          {origin.name}　·　{clock(departureAt)} 출발
        </Text>
        <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
          <View style={styles.shoeFrame} />
          <Text style={styles.overlayText}>
            {isTaking ? "사진과 위치를 확인하고 있어요" : "신발을 신은 발을 프레임 안에 맞춰주세요"}
          </Text>
        </View>
        <Text style={styles.btnText}>인증 가능 시간　{range}</Text>
        <View
          style={{
            marginTop: 20,
            width: "100%",
            padding: 22,
            backgroundColor: "#101113",
            paddingBottom: Math.max(insets.bottom, 18),
            alignItems: "center",
          }}
        >
          <View style={{ flexDirection: "row", gap: 48, alignItems: "center" }}>
            <Pressable
              style={styles.circle}
              disabled={isTaking}
              accessibilityLabel="인증 안내"
              onPress={() => setInfo(true)}
            >
              <Ionicons name="information-circle-outline" size={24} color="white" />
            </Pressable>
            <Pressable
              style={styles.shutter}
              accessibilityLabel="촬영"
              disabled={isTaking}
              onPress={onPressTake}
            >
              {isTaking ? (
                <ActivityIndicator color="white" />
              ) : (
                <View style={{ width: 60, height: 60, borderRadius: 30, backgroundColor: "white" }} />
              )}
            </Pressable>
            <Pressable
              style={styles.circle}
              disabled={isTaking}
              accessibilityLabel="카메라 전환"
              onPress={() => setFacing((c) => (c === "back" ? "front" : "back"))}
            >
              <Ionicons name="camera-reverse-outline" size={24} color="white" />
            </Pressable>
          </View>
          <Text style={[styles.btnText, { marginTop: 12 }]}>
            {facing === "back" ? "후면" : "전면"} 카메라
          </Text>
        </View>
      </SafeAreaView>
      {info && (
        <Sheet title="출발 인증 안내" close={() => setInfo(false)}>
          <Text style={type.body}>
            {origin.name} 반경 {radius}m 안에서 {range} 사이에 신발을 촬영해주세요. 신발 확인을 위해
            촬영한 사진을 서버로 보내요.
          </Text>
          <Action label="확인" onPress={() => setInfo(false)} />
        </Sheet>
      )}
      {notice && (
        <Sheet title={notice.title} close={() => (notice.ok ? back() : show(null))}>
          {notice.ok && (
            <Image
              source={require("../../../assets/bears/bear_good.png")}
              style={{ width: 72, height: 90 }}
              resizeMode="contain"
            />
          )}
          <Text style={type.body}>{notice.message}</Text>
          <Action
            label={notice.ok ? "홈으로" : notice.settings ? "설정 열기" : "다시 촬영"}
            onPress={() => {
              if (notice.ok) {
                router.replace("/");
                return;
              }
              show(null);
              if (notice.settings) void Linking.openSettings();
            }}
          />
        </Sheet>
      )}
    </View>
  );
}
