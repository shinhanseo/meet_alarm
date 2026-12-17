import { View, Text, Pressable, StyleSheet } from "react-native";
import { useState } from "react";

import { THEME, type } from "@/src/styles/theme";
import { Route } from "@/src/types";
import { transitColor, transitLabel, duration } from "@/src/styles/transit";
import { Sheet } from "./ui/Sheet";
import { SegmentChip } from "./SegmentChip";
import { calculateDepartureAt } from "@/src/utils/calculateDepartureAt";
import { DEPARTURE_CONSTANTS } from "@/src/constants";

export const clock = (d: Date) =>
  [d.getHours(), d.getMinutes()].map((v) => String(v).padStart(2, "0")).join(":");
export function departure(date: string | null, time: string | null, route: Route | null) {
  return calculateDepartureAt(date, time, route, DEPARTURE_CONSTANTS.BUFFER_MINUTES);
}
export function RouteDetails({ route }: { route: Route }) {
  return (
    <View style={{ gap: 10 }}>
      {route.segments.map((seg, i) => (
        <SegmentChip key={i} seg={seg} />
      ))}
    </View>
  );
}
export function Trip({
  route,
  change,
  clear,
}: {
  route: Route;
  change?: () => void;
  clear?: () => void;
}) {
  const [open, show] = useState(false);
  const { summary: s, segments } = route;
  const rides = segments.filter((seg) => seg.type !== "WALK" && duration(seg) > 0);
  const meta = "환승 " + s.transferCount + "회 · 도보 " + s.totalWalkTimeText;
  const cost = s.totalFare.toLocaleString("ko-KR") + "원";
  const stop = (value: string) => (value.endsWith("역") ? value : value + "역");
  return (
    <View style={[styles.card, change && { borderWidth: 0 }]}>
      {change && (
        <View style={styles.row}>
          <Text style={[type.button, { flex: 1 }]}>선택한 경로</Text>
          <Pressable hitSlop={6} onPress={change}>
            <Text style={styles.control}>변경</Text>
          </Pressable>
          <Pressable hitSlop={6} onPress={clear}>
            <Text style={styles.control}>삭제</Text>
          </Pressable>
        </View>
      )}
      <Pressable accessibilityRole="button" onPress={() => show(true)} style={{ gap: 12 }}>
        {!change && (
          <View style={styles.row}>
            <Text style={{ fontWeight: "800", fontSize: 20 }}>{s.totalTimeText}</Text>
            <Text style={[styles.small, { flex: 1 }]}>{meta}</Text>
            <Text style={type.caption}>경로 상세 〉</Text>
          </View>
        )}
        {change ? (
          <>
            <View style={[styles.row, { flexWrap: "wrap" }]}>
              {rides.map((r, i) => (
                <Text key={i} style={type.button}>
                  <Text style={{ color: transitColor(r) }}>● </Text>
                  {transitLabel(r)}
                </Text>
              ))}
            </View>
            <Text style={styles.small}>
              {s.totalTimeText} · {meta} · {cost}
            </Text>
            <Text style={type.caption}>경로 상세 〉</Text>
          </>
        ) : rides.length > 0 ? (
          <View style={{ gap: 7 }}>
            <View style={{ flexDirection: "row" }}>
              {rides.map((r, i) => (
                <View key={i} style={{ flex: 1, alignItems: "center", gap: 6 }}>
                  <Text numberOfLines={1} style={[type.caption, { fontSize: 12 }]}>
                    <Text style={{ color: transitColor(r) }}>● </Text>
                    {transitLabel(r)} · {r.timeText}
                  </Text>
                  <View
                    style={{
                      height: 5,
                      backgroundColor: transitColor(r),
                      width: "100%",
                      justifyContent: "center",
                    }}
                  >
                    <View style={[styles.node, { left: 0, borderColor: transitColor(r) }]} />
                    {i === rides.length - 1 && (
                      <View style={[styles.node, { right: 0, borderColor: transitColor(r) }]} />
                    )}
                  </View>
                </View>
              ))}
            </View>
            <View style={{ flexDirection: "row" }}>
              {[...rides, rides[rides.length - 1]].map((r, i) => {
                const last = i === rides.length,
                  name = last ? r.to : r.from;
                const walk = segments[segments.indexOf(r) + (last ? 1 : -1)];
                return (
                  <View
                    key={i}
                    style={{
                      flex: 1,
                      alignItems: i === 0 ? "flex-start" : last ? "flex-end" : "center",
                    }}
                  >
                    <Text numberOfLines={1} style={type.caption}>
                      {r.type === "SUBWAY" && name ? stop(name) : name}
                    </Text>
                    <Text numberOfLines={1} style={styles.small}>
                      {walk?.type === "WALK" ? "도보 " + walk.timeText : i > 0 && !last ? "환승" : ""}
                    </Text>
                  </View>
                );
              })}
            </View>
          </View>
        ) : (
          <Text>도보 {s.totalWalkTimeText}</Text>
        )}
      </Pressable>
      {open && (
        <Sheet title="상세 경로" close={() => show(false)}>
          <Text style={type.body}>
            {s.totalTimeText} · {meta} · {cost}
          </Text>
          <RouteDetails route={route} />
        </Sheet>
      )}
    </View>
  );
}
const styles = StyleSheet.create({
  card: {
    gap: 12,
    padding: 17,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: THEME.border,
    backgroundColor: "white",
  },
  small: { fontSize: 12, color: THEME.muted },
  row: { flexDirection: "row", alignItems: "center", gap: 9 },
  control: {
    ...type.caption,
    backgroundColor: THEME.subtle,
    padding: 7,
    overflow: "hidden",
    borderRadius: 9,
  },
  node: {
    width: 13,
    height: 13,
    borderRadius: 7,
    backgroundColor: "white",
    position: "absolute",
    borderWidth: 3,
  },
});
