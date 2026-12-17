import { StyleSheet } from "react-native";
import { THEME } from "../../styles/theme";

export const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: 60,
    paddingHorizontal: 16,
    backgroundColor: "#fff",
  },

  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  header: { fontSize: 18, fontWeight: "800" },

  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },

  input: {
    height: 44,
    borderWidth: 1,
    borderColor: THEME.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    backgroundColor: "#F9FAFB",
    marginBottom: 10,
  },

  item: {
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: THEME.subtle,
  },
  itemTitle: { fontSize: 15, fontWeight: "700", color: THEME.text },
  itemSub: { marginTop: 4, fontSize: 12, color: THEME.muted },

  empty: { paddingVertical: 18, textAlign: "center", color: THEME.muted },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
});
