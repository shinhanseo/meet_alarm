import { Ionicons } from "@expo/vector-icons";
import type { BottomTabBarProps } from "@react-navigation/bottom-tabs";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { THEME, radius, space, type } from "@/src/styles/theme";

const tabs = [
  ["index", "home-outline", "홈"],
  ["create-meeting", "add", "약속 만들기"],
  ["appointments-list", "calendar-outline", "약속 목록"],
] as const;

export function TabBar({ state, navigation, insets }: BottomTabBarProps) {
  return (
    <View
      style={[
        styles.shell,
        {
          paddingBottom: Math.max(space.sm, insets.bottom),
          paddingHorizontal: Math.max(space.lg, insets.left, insets.right),
        },
      ]}
    >
      <View style={styles.bar}>
        {tabs.map(([name, icon, label]) => {
          const route = state.routes.find((r) => r.name === name);
          if (!route) return null;
          const active = state.routes[state.index].key === route.key;
          const open = () => {
            const event = navigation.emit({
              type: "tabPress",
              target: route.key,
              canPreventDefault: true,
            });
            if (!active && !event.defaultPrevented) navigation.navigate(name, route.params);
          };
          return (
            <Pressable
              key={name}
              accessibilityRole="tab"
              accessibilityLabel={label}
              accessibilityState={{ selected: active }}
              onPress={open}
              onLongPress={() => navigation.emit({ type: "tabLongPress", target: route.key })}
              style={[styles.tab, active && styles.active]}
            >
              <Ionicons
                name={icon}
                size={icon === "add" ? 24 : 19}
                color={active ? THEME.onAction : THEME.muted}
              />
              {active && icon !== "add" && <Text style={[type.caption, styles.label]}>{label}</Text>}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  shell: { backgroundColor: THEME.card, paddingTop: space.sm },
  bar: {
    flexDirection: "row",
    padding: space.xs,
    borderRadius: radius.pill,
    backgroundColor: THEME.card,
    borderWidth: 1,
    borderColor: THEME.border,
    shadowColor: THEME.action,
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4,
  },
  tab: {
    flex: 1,
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: space.xs,
    borderRadius: radius.pill,
  },
  active: { backgroundColor: THEME.action, flexGrow: 1.4 },
  label: { color: THEME.onAction, flexShrink: 1 },
});
