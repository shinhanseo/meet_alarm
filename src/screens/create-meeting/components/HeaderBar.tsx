import { useSafeAreaInsets } from "react-native-safe-area-context";
import { View, Text, Pressable } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { styles } from "../styles";
import { THEME } from "@/src/styles/theme";
import { useRouter } from "expo-router";
export function HeaderBar({ title }: { title: string }) {
  const router = useRouter();
  const { top } = useSafeAreaInsets();

  return (
    <View style={[styles.header, { paddingTop: top + 10 }]}>
      {title === "약속 수정" && (
        <Pressable hitSlop={10} accessibilityLabel="뒤로" onPress={() => router.back()}>
          <MaterialIcons name="chevron-left" size={28} />
        </Pressable>
      )}
      <View style={styles.headerRow}>
        <Text style={[styles.headerTitle, { fontSize: 19 }]} numberOfLines={1}>
          {title}
        </Text>
      </View>

      <Pressable
        accessibilityLabel="설정"
        style={{ padding: 6 }}
        onPress={() => router.push("/setting")}
      >
        <MaterialIcons name="tune" size={26} color={THEME.action} />
      </Pressable>
    </View>
  );
}
