import { clock } from "@/src/components/Trip";
import { View, Image, Text } from "react-native";
import { THEME, type } from "@/src/styles/theme";
type Props = {
  origin: boolean;
  destination: boolean;
  date: boolean;
  time: boolean;
  title: boolean;
  leave: Date | null;
  total?: string;
  editing: boolean;
};
export function ProgressSection(p: Props) {
  const title = !p.origin
    ? "어디서 출발하나요?"
    : !p.destination
      ? "어디로 가나요?"
      : !p.date
        ? "어느 날 만날까요?"
        : !p.time
          ? "몇 시에 만날까요?"
          : !p.title
            ? "어떤 약속인가요?"
            : !p.leave
              ? p.editing
                ? "경로를 다시 선택해주세요"
                : "어떻게 갈까요?"
              : "약속을 확인해주세요";
  return (
    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
      <View style={{ flex: 1, gap: 4 }}>
        <Text style={[p.leave ? type.hero : type.title, { color: THEME.text }]}>
          {p.leave ? clock(p.leave) + " 출발" : title}
        </Text>
        {p.leave && (
          <Text style={[type.caption, { color: THEME.muted }]}>이동 {p.total} · 여유 10분</Text>
        )}
      </View>
      <Image
        source={require("../../../../assets/bears/bear_setting.png")}
        resizeMode="contain"
        style={{ width: 72, height: 82 }}
      />
    </View>
  );
}
