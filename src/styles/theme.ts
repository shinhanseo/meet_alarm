export const THEME = {
  bg: "#F7F8FA",
  card: "#FFFFFF",
  room: "#FCF8F1",
  text: "#191F28",
  muted: "#596577",
  placeholder: "#75808B",
  border: "#E6E9EE",
  inputBg: "#FFFFFF",
  action: "#202124",
  onAction: "#FFFFFF",
  subtle: "#F2F4F7",
  disabled: "#E4E8ED",
  danger: "#C93636",
  dangerSoft: "#FEF2F2",
} as const;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, page: 20, xl: 24, section: 32 } as const;
export const radius = { field: 12, button: 15, card: 20, sheet: 26, pill: 999 } as const;
export const type = {
  hero: { fontSize: 28, lineHeight: 37, fontWeight: "800", letterSpacing: -1.2 },
  title: { fontSize: 23, lineHeight: 31, fontWeight: "700", letterSpacing: -0.8 },
  body: { fontSize: 16, lineHeight: 25, fontWeight: "500", letterSpacing: -0.45 },
  button: { fontSize: 16, fontWeight: "700", letterSpacing: -0.4 },
  caption: { fontSize: 13, lineHeight: 19, fontWeight: "600", letterSpacing: -0.3 },
} as const;
