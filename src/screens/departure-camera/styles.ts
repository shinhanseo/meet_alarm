import { THEME } from "@/src/styles/theme";
import { StyleSheet } from "react-native";

export const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000" },
  camera: { flex: 1 },

  center: {
    backgroundColor: THEME.card,
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 16,
  },
  centerText: { color: THEME.text, fontWeight: "600", fontSize: 17, marginBottom: 24 },

  primaryBtn: {
    height: 44,
    borderRadius: 12,
    backgroundColor: THEME.action,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 14,
    minWidth: 180,
  },
  secondaryBtn: { backgroundColor: THEME.subtle, marginTop: 10, opacity: 0.7 },

  btnText: { color: "white", fontWeight: "700" },
  btnTextBlack: { color: "black", fontWeight: "700" },

  overlayWrap: {
    position: "absolute",
    top: "20%",
    left: 0,
    right: 0,
    alignItems: "center",
  },
  shoeFrame: {
    width: 260,
    height: 260,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.7)",
  },
  overlayText: {
    marginTop: 12,
    color: "white",
    textShadowColor: "#000",
    textShadowRadius: 5,
    textShadowOffset: { width: 0, height: 1 },
  },

  bottomBar: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 28,
    paddingHorizontal: 18,
  },
  actionsRow: { flexDirection: "row", gap: 10, alignItems: "center", marginBottom: 40 },

  circle: {
    height: 44,
    width: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#ffffff33",
  },
  shutter: {
    width: 76,
    height: 76,
    borderWidth: 3,
    borderColor: "white",
    borderRadius: 38,
    alignItems: "center",
    justifyContent: "center",
  },
  actionBtn: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    backgroundColor: "rgba(255,255,255,0.15)",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 14,
  },
  actionBtnDim: { opacity: 0.8 },
});
