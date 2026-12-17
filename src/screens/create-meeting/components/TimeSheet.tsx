import { useState } from "react";
import { Platform, Text, View, Pressable, ScrollView } from "react-native";
import DateTimePicker from "@react-native-community/datetimepicker";
import { Sheet } from "@/src/components/ui/Sheet";
import { Action } from "@/src/components/ui/Action";
import { THEME, type } from "@/src/styles/theme";
import { usePlacesStore } from "@/src/store/usePlacesStore";

export function TimeSheet({ close }: { close: () => void }) {
  const { draft, setDraftMeetingTime } = usePlacesStore();
  const [time, setTime] = useState(() => {
    const d = new Date();
    if (draft?.meetingTime) {
      const [h, m] = draft.meetingTime.split(":").map(Number);
      if (Number.isFinite(h) && Number.isFinite(m)) d.setHours(h, m);
    }
    d.setSeconds(0, 0);
    return d;
  });

  const [error, setError] = useState("");
  const value = [time.getHours(), time.getMinutes()].map((n) => String(n).padStart(2, "0")).join(":");
  const confirm = () => {
    if (!draft?.meetingDate) return setError("먼저 약속 날짜를 선택해주세요.");
    const at = new Date(draft.meetingDate + "T" + value + ":00");
    if (at.getTime() < Date.now()) return setError("이미 지난 시간이에요. 시간을 다시 선택해주세요.");
    if (at.getHours() >= 23 || at.getHours() <= 6)
      return setError(
        "심야에는 대중교통 운행이 제한돼요. 오전 7시부터 오후 10시 59분 사이를 선택해주세요.",
      );
    setDraftMeetingTime(value);
    close();
  };
  return (
    <Sheet title="약속 시간" close={close}>
      <Text style={[type.body, { color: THEME.muted }]}>{draft?.meetingDate}</Text>
      {Platform.OS === "android" ? (
        <View style={{ flexDirection: "row", gap: 12 }}>
          {["시", "분"].map((unit, column) => {
            const active = column ? time.getMinutes() : time.getHours();
            return (
              <ScrollView
                key={unit}
                nestedScrollEnabled
                style={{ height: 220, flex: 1 }}
                contentOffset={{ x: 0, y: Math.max(0, active - 2) * 44 }}
              >
                {Array.from({ length: column ? 60 : 24 }, (_, i) => (
                  <Pressable
                    key={i}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active === i }}
                    onPress={() => {
                      const d = new Date(time);
                      if (column) d.setMinutes(i);
                      else d.setHours(i);
                      setTime(d);
                      setError("");
                    }}
                    style={{
                      height: 44,
                      borderRadius: 12,
                      alignItems: "center",
                      justifyContent: "center",
                      backgroundColor: active === i ? THEME.action : THEME.card,
                    }}
                  >
                    <Text style={[type.button, { color: active === i ? THEME.onAction : THEME.text }]}>
                      {String(i).padStart(2, "0")}
                      {unit}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
            );
          })}
        </View>
      ) : (
        <View style={{ alignItems: "center" }}>
          <DateTimePicker
            mode="time"
            display="spinner"
            value={time}
            locale="ko-KR"
            themeVariant="light"
            onChange={(event, picked) => {
              if (event.type === "set" && picked) {
                setTime(picked);
                setError("");
              }
            }}
          />
        </View>
      )}
      {!!error && (
        <Text accessibilityLiveRegion="polite" style={[type.caption, { color: THEME.danger }]}>
          {error}
        </Text>
      )}
      <Action
        label={
          (time.getHours() < 12 ? "오전 " : "오후 ") +
          (time.getHours() % 12 || 12) +
          ":" +
          value.slice(3) +
          "으로 설정"
        }
        onPress={confirm}
      />
    </Sheet>
  );
}
