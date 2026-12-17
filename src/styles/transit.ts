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

// Keep the full line name alongside the short marker, including for unfamiliar routes.
const lineAliases: [RegExp, string][] = [
  [/수인분당|수인선/, "수인"],
  [/신분당/, "신분"],
  [/경의중앙|경의선/, "경의"],
  [/공항철도|공항선|AREX/, "공항"],
  [/부산김해|김해경전철/, "김해"],
  [/용인|에버라인/, "용인"],
  [/의정부/, "의정"],
  [/우이신설/, "우이"],
  [/신림/, "신림"],
  [/경강/, "경강"],
  [/경춘/, "경춘"],
  [/서해/, "서해"],
  [/동해/, "동해"],
  [/대경/, "대경"],
  [/김포/, "김포"],
  [/분당/, "분당"],
  [/자기부상/, "자기"],
];

export function subwayBadge(line: string) {
  const name = line.toUpperCase().replace(/[\s·._:/()-]/g, "");
  const number = name.match(/(\d+)호선/)?.[1];
  if (number) return number;
  const gtx = name.match(/(?:GTX|수도권광역급행철도)([A-F])/);
  if (gtx) return "G" + gtx[1];
  const alias = lineAliases.find(([pattern]) => pattern.test(name));
  if (alias) return alias[1];
  const local = name.replace(/^(수도권|서울|부산|대구|광주|인천|대전)(도시철도|지하철)?/, "");
  return Array.from(local || name).slice(0, 2).join("") || "지철";
}

export function badgeInk(color: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(color.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.18 ? "#101318" : "#FFFFFF";
}
