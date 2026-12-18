import { LiveSync } from "@/src/components/LiveDeparture";
import { DarkTheme, DefaultTheme, ThemeProvider } from "@react-navigation/native";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import "react-native-reanimated";
import { useEffect } from "react";
import axios from "axios";

import { useColorScheme } from "react-native";
import NetInfo from "@react-native-community/netinfo";
import { useNetworkStore } from "@/src/store/useNetworkStore";

import { API_BASE_URL } from "@/src/config/env";
import { getOrCreateInstallId } from "@/src/lib/installId";
import { getInstallMeta } from "@/src/lib/installMeta";

async function pingInstallOnce() {
  const installId = await getOrCreateInstallId();
  const meta = getInstallMeta();

  await axios.post(`${API_BASE_URL}/api/save/install`, {
    installId,
    platform: meta.platform,
    osVersion: meta.osVersion,
    deviceModel: meta.deviceModel,
  });
}

export default function RootLayout() {
  const colorScheme = useColorScheme();

  const setStatus = useNetworkStore((s) => s.setStatus);
  useEffect(() => {
    const unsub = NetInfo.addEventListener((state) => {
      const ok =
        state.isConnected &&
        (state.isInternetReachable === null || state.isInternetReachable === true);

      setStatus(!ok, state.type);
    });

    return () => unsub();
  }, [setStatus]);

  useEffect(() => {
    void pingInstallOnce().catch(() => {
      if (__DEV__) console.warn("설치 정보 전송 실패");
    });
  }, []);

  return (
    <ThemeProvider value={colorScheme === "dark" ? DarkTheme : DefaultTheme}>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      </Stack>
      <LiveSync />
      <StatusBar style="auto" />
    </ThemeProvider>
  );
}
