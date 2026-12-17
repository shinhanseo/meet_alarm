import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { THEME, radius, space, type } from "@/src/styles/theme";
import { Sheet } from "./Sheet";
import { Action } from "./Action";

type Props = { visible: boolean; date: Date; onConfirm: (day: Date) => void; onCancel: () => void };
export function DatePickerModal(props: Props) {
  return props.visible ? <Calendar {...props} /> : null;
}

function Calendar({ date, onConfirm, onCancel }: Props) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const [picked, setPicked] = useState(date < today ? today : date);
  const [month, setMonth] = useState(new Date(picked.getFullYear(), picked.getMonth(), 1));
  const y = month.getFullYear(),
    m = month.getMonth();
  const offset = month.getDay();
  const count = new Date(y, m + 1, 0).getDate();
  const choose = (day: Date) => {
    setMonth(new Date(day.getFullYear(), day.getMonth(), 1));
    setPicked(day);
  };
  return (
    <Sheet title="약속 날짜" close={onCancel}>
      <View style={{ flexDirection: "row", gap: space.sm }}>
        {["오늘", "내일"].map((label, i) => {
          const day = new Date(today);
          day.setDate(day.getDate() + i);
          return (
            <View key={label} style={{ flex: 1 }}>
              <Action
                label={label}
                tone={day.toDateString() === picked.toDateString() ? "primary" : "secondary"}
                onPress={() => choose(day)}
              />
            </View>
          );
        })}
      </View>
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <Pressable
          hitSlop={10}
          accessibilityLabel="이전 달"
          onPress={() => setMonth(new Date(y, m - 1, 1))}
        >
          <Text style={type.title}>〈</Text>
        </Pressable>
        <Text style={type.button}>
          {y}년 {m + 1}월
        </Text>
        <Pressable
          hitSlop={10}
          accessibilityLabel="다음 달"
          onPress={() => setMonth(new Date(y, m + 1, 1))}
        >
          <Text style={type.title}>〉</Text>
        </Pressable>
      </View>
      <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
        {Array.from("일월화수목금토", (day) => (
          <Text
            key={day}
            style={[
              type.caption,
              { width: "14.28%", textAlign: "center", color: THEME.muted, marginBottom: space.sm },
            ]}
          >
            {day}
          </Text>
        ))}
        {Array.from({ length: offset + count }, (_, i) => {
          const d = new Date(y, m, i - offset + 1);
          const selected = d.toDateString() === picked.toDateString();
          if (i < offset) return <View key={i} style={{ width: "14.28%" }} />;
          return (
            <Pressable
              key={i}
              disabled={d < today}
              accessibilityRole="button"
              accessibilityState={{ selected, disabled: d < today }}
              onPress={() => choose(d)}
              style={{
                width: "14.28%",
                minHeight: 44,
                alignItems: "center",
                justifyContent: "center",
                borderRadius: radius.pill,
                backgroundColor: selected ? THEME.action : THEME.card,
              }}
            >
              <Text
                style={[
                  type.body,
                  { color: selected ? THEME.onAction : d < today ? THEME.disabled : THEME.text },
                ]}
              >
                {d.getDate()}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <Action
        label={picked.getMonth() + 1 + "월 " + picked.getDate() + "일로 설정"}
        onPress={() => onConfirm(picked)}
      />
    </Sheet>
  );
}
