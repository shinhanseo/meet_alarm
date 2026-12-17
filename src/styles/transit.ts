import type { RouteSegment } from "@/src/types";
import { THEME } from "./theme";

export function transitColor(seg: RouteSegment) {
  if (seg.type === "WALK") return "#D9E0E7";
  const hex = seg.color?.trim().replace(/^#/, "");
  return hex && /^[0-9a-f]{6}$/i.test(hex) ? "#" + hex : THEME.muted;
}

export function transitLabel(seg: RouteSegment) {
  switch (seg.type) {
    case "SUBWAY":
      return seg.line?.replace(/^수도권\s*/, "") || "지하철";
    case "BUS": {
      const route = seg.route?.split(":").pop() ?? "";
      const kind = /직행|광역/.test(seg.route ?? "") ? "광역버스" : "버스";
      return (kind + " " + route).trim();
    }
    case "WALK":
      return "도보";
    case "AIRPLANE":
      return "비행기";
    case "EXPRESSBUS":
      return "고속·시외버스";
    default:
      return seg.type;
  }
}

export function duration(seg: RouteSegment) {
  if (Number.isFinite(seg.timeMin)) return seg.timeMin;
  const hours = Number(seg.timeText.match(/(\d+)\s*시간/)?.[1] ?? 0);
  const minutes = Number(seg.timeText.match(/(\d+)\s*분/)?.[1] ?? 0);
  return hours * 60 + minutes;
}
