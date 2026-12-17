import { View, Text, Pressable } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { THEME, type } from "@/src/styles/theme";

export default function HeaderBar() {
  const router = useRouter();
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        height: 50,
      }}
    >
      <Text style={[type.button, { color: THEME.text }]}>출발했곰</Text>
      <Pressable hitSlop={10} accessibilityLabel="설정" onPress={() => router.push("/setting")}>
        <Ionicons name="options-outline" size={22} color={THEME.text} />
      </Pressable>
    </View>
  );
}
