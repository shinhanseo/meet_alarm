import { useState } from "react";
import { View, Text, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import type { RouteSegment } from "@/src/types";
import { THEME, type } from "@/src/styles/theme";
import { transitLabel, transitColor, duration } from "@/src/styles/transit";

function WalkLine() {
  const [height, setHeight] = useState(0);
  return (
    <View style={s.line} onLayout={e => setHeight(e.nativeEvent.layout.height)}>
      {Array.from({ length: Math.floor(height / 4) }, (_, i) => (
        <View key={i} style={{ width: 2, height: 2, marginBottom: 2, borderRadius: 1, backgroundColor: "#A7B5C6" }} />
      ))}
    </View>
  );
}

export function SegmentTimeline({ segments }: { segments: RouteSegment[] }) {
  const rows = segments.filter((seg) => duration(seg) > 0);
  return (
    <View>
      {rows.map((seg, i) => {
        const walk = seg.type === "WALK";
        const bus = seg.type === "BUS";
        const last = i === rows.length - 1;
        const transfer = walk && i > 0 && !last;
        const color = walk ? "#8999AD" : transitColor(seg);
        const name = transitLabel(seg);
        const number = seg.type === "SUBWAY" && name.match(/(\d+)호선/)?.[1];
        const label = transfer ? "환승 도보" : bus ? name.replace(/^버스\s+/, "") : name;
        const path = transfer && seg.from && seg.from === seg.to
          ? seg.from + " 환승"
          : [seg.from, seg.to].filter(Boolean).join(" → ");
        const distance = seg.distanceM > 0 ? seg.distanceM.toLocaleString("ko-KR") + "m" : "";
        const detail = [path, distance].filter(Boolean).join(" · ");
        return (
          <View key={i} style={[s.row, !last && { paddingBottom: 16 }]}>
            {!last && (walk ? <WalkLine /> : <View style={[s.line, { backgroundColor: color }]} />)}
            <View style={[s.dot, { borderColor: color }]} />
            <View style={{ flex: 1 }}>
              <View style={s.header}>
                {!walk && (
                  <View style={[s.badge, { backgroundColor: color, borderRadius: bus ? 5 : 10 }]}>
                    {number ? <Text style={s.number}>{number}</Text> : (
                      <Ionicons name={bus ? "bus-outline" : seg.type === "SUBWAY" ? "subway-outline" : "navigate-outline"} size={14} color="white" />
                    )}
                  </View>
                )}
                <Text style={[s.title, { flex: 1 }]} accessibilityLabel={transfer ? label : name}>{label}</Text>
                <Text style={s.title}>{seg.timeText}</Text>
              </View>
              {!!detail && <Text style={s.detail}>{detail}</Text>}
            </View>
          </View>
        );
      })}
    </View>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: "row", paddingLeft: 23 },
  line: { position: "absolute", top: 10, bottom: -10, left: 4, width: 2 },
  dot: { position: "absolute", top: 5, left: 0, width: 10, height: 10, borderRadius: 5, borderWidth: 2, backgroundColor: THEME.card },
  header: { flexDirection: "row", alignItems: "center", gap: 6 },
  badge: { width: 19, height: 19, alignItems: "center", justifyContent: "center" },
  number: { color: "white", fontSize: 12, fontWeight: "800" },
  title: { ...type.button, fontSize: 14, lineHeight: 20, color: THEME.text },
  detail: { ...type.caption, marginTop: 4, fontWeight: "500", color: THEME.muted },
});
