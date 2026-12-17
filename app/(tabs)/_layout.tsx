import AsyncStorage from "@react-native-async-storage/async-storage";
import { Welcome } from "@/src/components/ui/Welcome";
import { Image, View } from "react-native";
import { THEME } from "@/src/styles/theme";
import { Tabs, useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import { TabBar } from "@/src/components/ui/TabBar";
import * as Notifications from "expo-notifications";
import { initNotifications, configureNotificationHandler } from "@/src/lib/notifications";

export default function TabLayout() {
  const router = useRouter();

  const [showWelcome, setWelcome] = useState<boolean | null>(null);
  const key = "gom-welcome-v1";
  function finish() {
    setWelcome(false);
    AsyncStorage.setItem(key, "done").catch(() => console.warn("온보딩 상태 저장 실패"));
  }
  useEffect(() => {
    configureNotificationHandler();
    Promise.all([AsyncStorage.getItem(key), Notifications.getPermissionsAsync()])
      .then(([seen, permission]) => {
        if (permission.granted)
          void initNotifications().catch(() => console.warn("알림 채널 초기화 실패"));
        setWelcome(!seen && permission.status === "undetermined");
      })
      .catch(() => setWelcome(false));
  }, []);
  useEffect(() => {
    // 알림 클릭했을 때 화면으로 이동
    const sub = Notifications.addNotificationResponseReceivedListener((res) => {
      const data = res.notification.request.content.data as any;
      if (data?.type === "ALARM") {
        router.push("/");
      }
    });

    return () => sub.remove();
  }, [router]);

  if (showWelcome === null)
    return (
      <View style={{ flex: 1, backgroundColor: THEME.room }}>
        <Image
          source={require("../../assets/scenes/splash.png")}
          resizeMode="contain"
          style={{ width: "100%", height: "100%" }}
        />
      </View>
    );
  if (showWelcome) return <Welcome finish={finish} />;
  return (
    <Tabs screenOptions={{ headerShown: false }} tabBar={(props) => <TabBar {...props} />}>
      <Tabs.Screen name="index" options={{ title: "홈" }} />
      <Tabs.Screen name="create-meeting" options={{ title: "약속 만들기" }} />
      <Tabs.Screen name="appointments-list" options={{ title: "약속 목록" }} />
    </Tabs>
  );
}
