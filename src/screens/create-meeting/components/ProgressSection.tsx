import { View, Image, Text } from "react-native";
import { THEME, type } from "@/src/styles/theme";
type Props = {
  origin: boolean;
  destination: boolean;
  date: boolean;
  time: boolean;
  title: boolean;
  route: boolean;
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
            : !p.route
              ? "경로를 선택해주세요"
              : "약속을 확인해주세요";
  return (
    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
      <Text style={[type.title, { color: THEME.text, flex: 1 }]}>{title}</Text>
      <Image
        source={require("../../../../assets/bears/bear_setting.png")}
        resizeMode="contain"
        style={{ width: 72, height: 82 }}
      />
    </View>
  );
}
