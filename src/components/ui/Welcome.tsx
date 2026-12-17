import { useEffect, useState, useRef } from "react";
import {
  Animated,
  Pressable,
  Text,
  View,
  ScrollView,
  StyleSheet,
  Linking,
} from "react-native";
import { Image } from "expo-image";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { THEME, radius, space, type } from "@/src/styles/theme";
import { Action } from "./Action";
import { Sheet } from "./Sheet";
import { initNotifications } from "@/src/lib/notifications";

const slides = [
  {
    title: "어디서 몇 시에 만나요?",
    copy: "약속 장소와 시간을 알려주세요.\n대중교통 경로에 맞춰 출발 시간을 계산해요.",
    bear: require("../../../assets/bears/bear_bag.png"),
  },
  {
    title: "이제 나갈 시간이에요",
    copy: "출발할 때가 되면 알려드려요.\n출발 인증을 할 때까지 알림이 반복돼요.",
    bear: require("../../../assets/bears/bear_hurry.png"),
  },
  {
    title: "신발을 찍으면 출발 완료",
    copy: "출발지 근처에서 신발을 신은 발을 찍어주세요.\n인증이 완료되면 반복 알림이 멈춰요.",
    bear: require("../../../assets/bears/bear_camera.png"),
  },
  {
    title: "출발 알림을 켜주세요",
    copy: "알림을 허용하면 앱을 닫아도\n약속에 맞춰 출발 시간을 알려드려요.",
    bear: require("../../../assets/bears/bear_good.png"),
  },
];
export function Welcome({ finish }: { finish: () => void }) {
  const [index, go] = useState(0);
  const [pending, setPending] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const x = useRef(new Animated.Value(0)).current;
  const item = slides[index];
  useEffect(() => {
    Animated.timing(x, { toValue: 24 * index, duration: 240, useNativeDriver: true }).start();
  }, [x, index]);
  const next = async () => {
    if (index < 3) return go(index + 1);
    setPending(true);
    try {
      await initNotifications();
      finish();
    } catch {
      setBlocked(true);
    } finally {
      setPending(false);
    }
  };
  return (
    <SafeAreaView style={s.page}>
      <View style={s.top}>
        {index > 0 ? (
          <Pressable
            hitSlop={12}
            disabled={pending}
            accessibilityLabel="뒤로"
            onPress={() => go(index - 1)}
          >
            <Ionicons name="chevron-back" size={23} color={THEME.text} />
          </Pressable>
        ) : (
          <View />
        )}
        {index < 2 && (
          <Pressable hitSlop={12} onPress={() => go(3)}>
            <Text style={s.link}>건너뛰기</Text>
          </Pressable>
        )}
      </View>
      <ScrollView contentContainerStyle={{ flexGrow: 1 }} style={{ backgroundColor: THEME.card }}>
        <View style={s.scene}>
          <Image
            source={
              index === 1
                ? require("../../../assets/scenes/river.png")
                : require("../../../assets/scenes/window.png")
            }
            contentFit="cover"
            recyclingKey={index === 1 ? "river" : "window"}
            style={StyleSheet.absoluteFill}
          />
          <Image
            source={item.bear}
            recyclingKey={String(item.bear)}
            contentFit="contain"
            style={{
              position: "absolute",
              right: index === 1 ? "26%" : "6%",
              bottom: "7%",
              height: "52%",
              width: "44%",
            }}
          />
        </View>
        <View style={s.copy}>
          <Text accessibilityRole="header" style={[type.hero, { color: THEME.text }]}>
            {item.title}
          </Text>
          <Text style={[type.body, { color: THEME.muted }]}>{item.copy}</Text>
        </View>
        <View style={{ paddingHorizontal: space.xl, paddingBottom: space.md }}>
          {index < 3 && (
            <View
              accessible
              accessibilityLabel={"온보딩 3단계 중 " + (index + 1) + "단계"}
              style={s.steps}
            >
              {[0, 1, 2].map((n) => (
                <View key={n} style={s.step} />
              ))}
              <Animated.View
                style={[
                  s.step,
                  {
                    position: "absolute",
                    backgroundColor: THEME.action,
                    transform: [{ translateX: x }],
                  },
                ]}
              />
            </View>
          )}
          <Action
            pending={pending}
            label={index < 2 ? "다음" : index === 2 ? "시작하기" : "알림 허용하기"}
            onPress={next}
          />
          <View style={{ height: 44, justifyContent: "center", alignItems: "center" }}>
            {index === 3 && (
              <Pressable disabled={pending} hitSlop={10} onPress={finish}>
                <Text style={s.link}>나중에</Text>
              </Pressable>
            )}
          </View>
        </View>
      </ScrollView>
      {blocked && (
        <Sheet title="알림 권한을 확인해주세요" close={finish}>
          <Text style={type.body}>기기 설정에서 출발했곰의 알림을 허용해주세요.</Text>
          <Action
            label="설정 열기"
            onPress={() => {
              finish();
              void Linking.openSettings();
            }}
          />
          <Action tone="secondary" label="나중에" onPress={finish} />
        </Sheet>
      )}
    </SafeAreaView>
  );
}
const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: THEME.room },
  scene: { aspectRatio: 1.12, width: "100%", maxHeight: 420, backgroundColor: THEME.room },
  top: {
    backgroundColor: THEME.room,
    height: 54,
    paddingHorizontal: space.xl,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  link: { ...type.caption, color: THEME.muted },
  copy: { flexGrow: 1, padding: space.xl, paddingTop: space.section, gap: space.md },
  steps: { flexDirection: "row", gap: 6, alignSelf: "center", marginBottom: space.xl },
  step: { height: 5, width: 18, borderRadius: radius.field, backgroundColor: THEME.disabled },
});
