import { StyleSheet } from "react-native";
import { THEME } from "../../styles/theme";

export const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: THEME.bg },

  header: {
    paddingTop: 54,
    paddingHorizontal: 20,
    paddingBottom: 10,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    flexShrink: 1,
  },

  headerTitle: { fontSize: 22, fontWeight: "900", color: THEME.text },

  content: {
    paddingHorizontal: 20,
    paddingBottom: 60,
    gap: 12,
  },
});
