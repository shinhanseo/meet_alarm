import { View, Text, TextInput, Pressable, StyleSheet } from "react-native";
import { THEME } from "@/src/styles/theme";
import { Ionicons } from "@expo/vector-icons";

type Props = {
  originName: string;
  destName: string;

  onPressOrigin: () => void;
  onPressDest: () => void;

  onPressMyHouse: () => void;
  myHouseEnabled: boolean;

  meetingDateLabel: string;
  isTodayActive: boolean;
  isTomorrowActive: boolean;
  onPressToday: () => void;
  onPressTomorrow: () => void;
  onPressCalendar: () => void;

  meetingTime: string;
  meetingTitle: string;
  onChangeMeetingTitle: (v: string) => void;
  onPressTime: () => void;
};

export function InputCard(p: Props) {
  const [h, m] = p.meetingTime.split(":");
  const time = p.meetingTime
    ? (Number(h) < 12 ? "오전 " : "오후 ") + (Number(h) % 12 || 12) + ":" + m
    : "약속 시간 선택";
  const arrow = <Ionicons name="chevron-forward" size={16} color={THEME.placeholder} />;
  return (
    <>
      <View style={s.box}>
        <View style={s.line}>
          <Pressable style={s.place} onPress={p.onPressOrigin}>
            <Ionicons name="ellipse-outline" size={14} color={THEME.text} />
            <Text numberOfLines={1} style={s.value}>
              {p.originName || "출발지 선택"}
            </Text>
          </Pressable>
          <Pressable hitSlop={6} style={s.home} onPress={p.onPressMyHouse}>
            <Ionicons name="home-outline" size={14} />
            <Text style={s.small}>우리집</Text>
          </Pressable>
        </View>
        <Pressable onPress={p.onPressDest} style={s.line}>
          <Ionicons name="square" size={13} />
          <Text numberOfLines={1} style={[s.value, !p.destName && s.hint]}>
            {p.destName || "도착지를 입력하세요"}
          </Text>
          {arrow}
        </Pressable>
      </View>
      <View style={s.box}>
        <View style={s.line}>
          <Text style={s.label}>날짜</Text>
          <Pressable
            onPress={p.onPressCalendar}
            style={{ flex: 1, justifyContent: "center", minHeight: 44 }}
            hitSlop={6}
          >
            <Text adjustsFontSizeToFit numberOfLines={1} style={[s.value, { flex: 0 }]}>
              {p.meetingDateLabel || "약속 날짜"}
            </Text>
          </Pressable>
          <View style={s.tabs}>
            {["오늘", "내일"].map((v, i) => {
              const active = i ? p.isTomorrowActive : p.isTodayActive;
              return (
                <Pressable
                  key={v}
                  hitSlop={{ top: 5, bottom: 5 }}
                  style={[s.tab, active && { backgroundColor: THEME.action }]}
                  onPress={i ? p.onPressTomorrow : p.onPressToday}
                >
                  <Text style={[s.small, active && { color: "white" }]}>{v}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>
        <Pressable onPress={p.onPressTime} style={s.line}>
          <Text style={s.label}>시간</Text>
          <Text style={[s.value, !p.meetingTime && s.hint]}>{time}</Text>
          {arrow}
        </Pressable>
        <View style={[s.line, { borderTopWidth: StyleSheet.hairlineWidth, borderColor: THEME.border }]}>
          <Text style={s.label}>제목</Text>
          <TextInput
            value={p.meetingTitle}
            onChangeText={p.onChangeMeetingTitle}
            style={[s.value, { minHeight: 46 }]}
            placeholder="무슨 약속인가요?"
            placeholderTextColor={THEME.placeholder}
            returnKeyType="done"
          />
        </View>
      </View>
    </>
  );
}
const s = StyleSheet.create({
  box: { backgroundColor: "white", borderRadius: 20, paddingHorizontal: 17, paddingVertical: 4 },
  line: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 53 },
  place: { flex: 1, flexDirection: "row", gap: 10, alignItems: "center", minHeight: 48 },
  value: { fontSize: 15, fontWeight: "600", flex: 1, color: THEME.text },
  label: { width: 44, fontSize: 14, color: THEME.muted, fontWeight: "500" },
  hint: { color: THEME.placeholder },
  home: {
    flexDirection: "row",
    gap: 5,
    alignItems: "center",
    padding: 9,
    borderRadius: 10,
    backgroundColor: THEME.subtle,
  },
  small: { fontSize: 13, fontWeight: "600", color: THEME.text },
  tabs: { padding: 3, backgroundColor: THEME.subtle, borderRadius: 11, flexDirection: "row" },
  tab: { paddingVertical: 7, paddingHorizontal: 9, borderRadius: 9 },
});
