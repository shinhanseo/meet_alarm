import { View, Text } from "react-native";
import type { RouteSegment } from "@/src/types";
import { THEME, type, space } from "@/src/styles/theme";
import { transitLabel, transitColor, duration } from "@/src/styles/transit";

export function SegmentChip({ seg }: { seg: RouteSegment }) {
  if (duration(seg) <= 0) return null;
  const stop = (name: string) => (seg.type === "SUBWAY" && !name.endsWith("역") ? name + "역" : name);
  const distance =
    seg.distanceM >= 1000 ? (seg.distanceM / 1000).toFixed(1) + "km" : seg.distanceM + "m";
  return (
    <View style={{ flexDirection: "row", gap: space.md, paddingVertical: space.xs }}>
      <View style={{ width: 12, alignItems: "center", paddingTop: 6 }}>
        <View
          style={{
            width: 11,
            height: 11,
            borderRadius: 6,
            borderWidth: 3,
            borderColor: transitColor(seg),
          }}
        />
        <View style={{ backgroundColor: transitColor(seg), width: 3, flex: 1, marginBottom: -4 }} />
      </View>
      <View style={{ flex: 1, gap: 3 }}>
        <Text style={[type.button, { fontSize: 14, color: THEME.text }]}>{transitLabel(seg)}</Text>
        {seg.from && seg.to && (
          <Text style={[type.caption, { color: THEME.muted }]}>
            {stop(seg.from)} → {stop(seg.to)}
          </Text>
        )}
      </View>
      <View style={{ alignItems: "flex-end" }}>
        <Text style={[type.caption, { color: THEME.text }]}>{seg.timeText}</Text>
        {seg.type === "WALK" && seg.distanceM > 0 && (
          <Text style={[type.caption, { color: THEME.muted }]}>{distance}</Text>
        )}
      </View>
    </View>
  );
}
