import { Route } from "@/src/types";
import { clock, departure } from "@/src/components/Trip";
import { useState } from "react";
import { Sheet } from "@/src/components/ui/Sheet";
import { Action } from "@/src/components/ui/Action";
import { Ionicons } from "@expo/vector-icons";
import { THEME, type } from "@/src/styles/theme";
import { Pressable, Text, View } from "react-native";

import { RouteBar } from "@/src/components/RouteBar";
import { SegmentChip } from "@/src/components/SegmentChip";

import { API_BASE_URL } from "@/src/config/env";
import axios from "axios";

import { styles } from "../styles";
import { formatDateLabel, formatTimeHHmm, getDday } from "../utils";

export type AppointmentListItem = {
  key: string;
  id: string | null;
  dbId: number | null;
  meetingDate: string;
  meetingTime: string;
  originName: string;
  destName: string;
  meetingTitle: string;
  segments: Route["segments"];
  route: Route | null;
};

type Props = {
  item: AppointmentListItem;
  isOpen: boolean;
  onToggleOpen: () => void;
  onEdit: (id: string) => void;
  onDeleteLocal: (id: string) => void;
  onCloseIfOpen: () => void;
};

export default function AppointmentCard({
  item,
  isOpen,
  onToggleOpen,
  onEdit,
  onDeleteLocal,
  onCloseIfOpen,
}: Props) {
  const [ask, setAsk] = useState(false);
  const segments = item.segments ?? [];
  const canDelete = !!item.id;

  const at = departure(item.meetingDate, item.meetingTime, item.route);
  const hasTitle = !!item.meetingTitle;
  const displayTitle = hasTitle ? item.meetingTitle : `${item.originName} → ${item.destName}`;

  return (
    <View style={styles.cardShell}>
      <View style={styles.rowTop}>
        <View style={{ flex: 1 }}>
          <Text style={[type.caption, { color: THEME.muted, marginBottom: 4 }]}>
            {getDday(item.meetingDate, item.meetingTime)}
          </Text>
          <Text style={styles.titleText} numberOfLines={1}>
            {formatTimeHHmm(item.meetingTime)}　{displayTitle}
          </Text>
          {hasTitle && (
            <Text style={styles.subRouteText} numberOfLines={1}>
              {item.originName} → {item.destName}
            </Text>
          )}
        </View>

        <Pressable
          accessibilityLabel="약속 수정"
          style={({ pressed }) => [{ padding: 10 }, pressed && { opacity: 0.75 }]}
          onPress={() => {
            if (!item.id) return;
            onEdit(item.id);
          }}
        >
          <Ionicons name="pencil-outline" size={18} color={THEME.muted} />
        </Pressable>
        <Pressable
          disabled={!canDelete}
          hitSlop={2}
          style={({ pressed }) => [
            { padding: 10 },
            !canDelete && { opacity: 0.4 },
            pressed && { opacity: 0.75 },
          ]}
          accessibilityLabel="약속 삭제"
          onPress={() => setAsk(true)}
        >
          <Ionicons name="trash-outline" size={18} color={THEME.muted} />
        </Pressable>
        {ask && (
          <Sheet title="약속을 삭제할까요?" close={() => setAsk(false)}>
            <Text style={type.button}>
              {displayTitle} · {formatDateLabel(item.meetingDate)} {formatTimeHHmm(item.meetingTime)}
            </Text>
            <Text style={type.body}>이 약속의 출발 알림도 함께 취소돼요.</Text>
            <View style={{ flexDirection: "row", gap: 10 }}>
              <View style={{ flex: 1 }}>
                <Action tone="secondary" label="취소" onPress={() => setAsk(false)} />
              </View>
              <View style={{ flex: 1 }}>
                <Action
                  tone="danger"
                  label="삭제"
                  onPress={async () => {
                    setAsk(false);
                    if (!item.id) return;
                    onDeleteLocal(item.id!);
                    onCloseIfOpen();

                    try {
                      await axios.delete(`${API_BASE_URL}/api/save/meeting/${item.dbId}`);
                    } catch (err) {
                      console.error("db 삭제 실패", err);
                    }
                  }}
                />
              </View>
            </View>
          </Sheet>
        )}
      </View>

      {!!segments.length && (
        <Pressable
          style={({ pressed }) => [styles.routeBarTap, pressed && { opacity: 0.75 }]}
          onPress={onToggleOpen}
        >
          <RouteBar segments={segments} />
          <View style={{ flexDirection: "row", alignItems: "center", marginTop: 10, gap: 8 }}>
            {at && <Text style={type.caption}>{clock(at)} 출발</Text>}
            <Text style={[type.caption, { flex: 1, color: THEME.muted }]}>
              {item.route?.summary.totalTimeText} · 환승 {item.route?.summary.transferCount}회
            </Text>
            <Text style={type.caption}>{isOpen ? "접기  ⌃" : "자세히  ⌄"}</Text>
          </View>
          {isOpen && item.route && (
            <Text style={styles.toggleHint}>
              도보 {item.route.summary.totalWalkTimeText} ·{" "}
              {item.route.summary.totalFare.toLocaleString()}원
            </Text>
          )}
        </Pressable>
      )}

      {isOpen && !!segments.length && (
        <View style={styles.expandArea}>
          <View style={{ gap: 10 }}>
            {segments.map((seg, i) => (
              <SegmentChip key={`seg-${item.key}-${i}`} seg={seg} />
            ))}
          </View>
        </View>
      )}
    </View>
  );
}
