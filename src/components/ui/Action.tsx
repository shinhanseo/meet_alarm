import { Pressable, StyleSheet, Text, ActivityIndicator } from "react-native";
import { THEME, radius, space, type } from "@/src/styles/theme";

type Props = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  pending?: boolean;
  tone?: "primary" | "secondary" | "danger";
};

export function Action({ label, onPress, disabled, pending, tone = "primary" }: Props) {
  const ink = disabled ? THEME.muted : tone === "secondary" ? THEME.text : THEME.onAction;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled || !!pending, busy: !!pending }}
      disabled={disabled || pending}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        styles[tone],
        disabled && styles.disabled,
        pressed && { opacity: 0.76 },
      ]}
    >
      {pending ? (
        <ActivityIndicator color={ink} />
      ) : (
        <Text style={[type.button, { color: ink, textAlign: "center" }]}>{label}</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 52,
    padding: space.md,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.button,
  },
  primary: { backgroundColor: THEME.action },
  secondary: { backgroundColor: THEME.subtle },
  danger: { backgroundColor: THEME.danger },
  disabled: { backgroundColor: THEME.disabled },
});
