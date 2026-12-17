import { useIsFocused } from "@react-navigation/native";
import { type ReactNode } from "react";
import { Modal, Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { THEME, radius, space, type } from "@/src/styles/theme";

export function Sheet({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  return (
    <Modal visible={focused} transparent animationType="slide" onRequestClose={close}>
      <View style={{ flex: 1, justifyContent: "flex-end" }}>
        <Pressable
          accessibilityLabel="닫기"
          onPress={close}
          style={{ position: "absolute", inset: 0, backgroundColor: "rgba(20,27,38,0.39)" }}
        />
        <ScrollView
          style={{
            flexGrow: 0,
            maxHeight: "90%",
            backgroundColor: THEME.card,
            borderTopLeftRadius: radius.sheet,
            borderTopRightRadius: radius.sheet,
          }}
          contentContainerStyle={{
            padding: space.page,
            paddingTop: 10,
            paddingBottom: Math.max(insets.bottom, space.page),
            gap: space.lg,
          }}
        >
          <View
            style={{
              alignSelf: "center",
              height: 4,
              width: 40,
              backgroundColor: THEME.disabled,
              borderRadius: 4,
            }}
          />
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
            <Text style={[type.title, { color: THEME.text, flex: 1 }]}>{title}</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="닫기"
              onPress={close}
              hitSlop={12}
            >
              <Ionicons name="close" size={23} color={THEME.muted} />
            </Pressable>
          </View>
          {children}
        </ScrollView>
      </View>
    </Modal>
  );
}
