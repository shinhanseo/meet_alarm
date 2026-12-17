import { View, Text } from "react-native";
import type { RouteSegment } from "@/src/types";
import { THEME, type, space } from "@/src/styles/theme";
import { transitLabel, transitColor, duration } from "@/src/styles/transit";

export function RouteBar({ segments }: { segments: RouteSegment[] }) {
  const parts = segments.filter((seg) => duration(seg) > 0);
  const transit = parts.filter((seg) => seg.type !== "WALK");
  if (!parts.length) return null;
  return (
    <View style={{ gap: space.sm, flexShrink: 1 }}>
      <View style={{ flexDirection: "row", gap: space.md, flexWrap: "wrap" }}>
        {(transit.length ? transit : parts.slice(0, 1)).map((seg, i) => (
          <View key={i} style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
            <View
              style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: transitColor(seg) }}
            />
            <Text style={[type.caption, { color: THEME.text }]}>{transitLabel(seg)}</Text>
          </View>
        ))}
      </View>
      <View style={{ flexDirection: "row", gap: 2 }}>
        {parts.map((seg, i) => (
          <View
            key={i}
            accessible
            accessibilityLabel={transitLabel(seg) + " " + seg.timeText}
            style={{
              flex: duration(seg),
              minWidth: 5,
              height: 6,
              borderRadius: 3,
              backgroundColor: transitColor(seg),
            }}
          />
        ))}
      </View>
    </View>
  );
}
