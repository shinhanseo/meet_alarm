import { View, Text, ImageBackground, Pressable, StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { THEME, type } from "@/src/styles/theme";
import { clock } from "@/src/components/Trip";
import { Appointment } from "@/src/types";

const art = [
  require("../../../../assets/home/0.jpg"),
  require("../../../../assets/home/1.jpg"),
  require("../../../../assets/home/2.jpg"),
  require("../../../../assets/home/3.jpg"),
  require("../../../../assets/home/4.jpg"),
  require("../../../../assets/home/5.jpg"),
  require("../../../../assets/home/6.jpg"),
  require("../../../../assets/home/7.jpg"),
  require("../../../../assets/home/8.jpg"),
  require("../../../../assets/home/9.jpg"),
  require("../../../../assets/home/11.jpg"),
  require("../../../../assets/home/12.jpg"),
  require("../../../../assets/home/13.jpg"),
];
const stages = [90, 30, 20, 15, 12, 10, 5, 3, 2, 0];
type Props = {
  app: Appointment;
  departure: Date;
  seconds: number;
  weather: {
    main: string;
    description: string;
    temp: number;
    feelsLike: number;
    humidity: number;
    windSpeed: number;
  } | null;
};
export default function TimerSection({ app, departure, seconds, weather }: Props) {
  const inset = useSafeAreaInsets();
  const router = useRouter();
  const verified = app.isCameraVerified;
  const m = Math.ceil(seconds / 60);
  const index = verified
    ? seconds > 0
      ? 11
      : 12
    : m === 0
      ? 10
      : stages.findIndex((limit) => m > limit);
  const hours = Math.floor(m / 60);
  const wet = weather && ["Rain", "Snow", "Thunderstorm"].includes(weather.main);
  const arrival = new Date(+departure + 60000 * (app.selectedRoute?.summary.totalTimeMin ?? 0));
  const date =
    departure.toDateString() === new Date().toDateString()
      ? ""
      : departure.getMonth() + 1 + "/" + departure.getDate() + " ";
  const place = app.destPlace?.name.split(" ")[0];
  return (
    <View
      style={{
        backgroundColor: index === 2 || index === 3 ? "#f9fcfd" : index >= 8 ? "#eef1f2" : "#fcfaf6",
        paddingTop: inset.top,
      }}
    >
      <ImageBackground
        source={art[index]}
        style={{ width: "100%", aspectRatio: 390 / 300, minHeight: 280 }}
        resizeMode="stretch"
      >
        <View style={s.top}>
          <Text style={[type.button, { fontSize: 18, fontWeight: "900", flex: 1 }]}>출발했곰</Text>
          {weather && (
            <View
              accessible
              accessibilityLabel={
                place +
                " " +
                weather.description +
                " " +
                Math.round(weather.temp) +
                "도, 체감 " +
                Math.round(weather.feelsLike) +
                "도, 습도 " +
                weather.humidity +
                "퍼센트, 바람 초속 " +
                weather.windSpeed +
                "미터"
              }
              style={{ flexDirection: "row", alignItems: "center", gap: 6, maxWidth: "57%" }}
            >
              <Ionicons
                name={
                  wet
                    ? weather.main === "Snow"
                      ? "snow"
                      : "rainy"
                    : weather.main === "Clear"
                      ? "sunny"
                      : "cloud"
                }
                size={19}
                color={weather.main === "Clear" ? "#e39132" : "#7892ad"}
              />
              <Text numberOfLines={1} style={{ flexShrink: 1, fontSize: 12, fontWeight: "600" }}>
                {place}　{Math.round(weather.temp)}° · {weather.description}
              </Text>
            </View>
          )}
          <Pressable hitSlop={10} accessibilityLabel="설정" onPress={() => router.push("/setting")}>
            <Ionicons name="options-outline" size={21} />
          </Pressable>
        </View>
        <View style={{ paddingHorizontal: 24, paddingTop: 12, alignItems: "flex-start", gap: 6 }}>
          <Text style={type.caption}>
            {verified ? "출발 인증 완료" : m ? "출발까지" : "출발할 시간이에요"}
          </Text>
          <Text adjustsFontSizeToFit numberOfLines={1} style={s.big}>
            {verified ? (
              clock(arrival)
            ) : !m ? (
              "지금 출발"
            ) : (
              <>
                {hours > 0 && (
                  <>
                    {hours}
                    <Text style={s.unit}> 시간 </Text>
                  </>
                )}
                {(m % 60 > 0 || !hours) && (
                  <>
                    {m % 60}
                    <Text style={s.unit}> 분</Text>
                  </>
                )}
              </>
            )}
          </Text>
          <Text style={[type.caption, { maxWidth: "65%" }]} numberOfLines={1}>
            {verified
              ? place + " 도착 예정"
              : date + clock(departure) + " 출발  ·  " + app.originPlace?.name}
          </Text>
          {wet && !verified && m > 5 && (
            <Text style={[type.caption, { color: THEME.muted, marginTop: 8 }]}>
              {weather.main === "Snow" ? "눈이" : "비가"} 와요. 우산을 챙겨요
            </Text>
          )}
        </View>
      </ImageBackground>
    </View>
  );
}
const s = StyleSheet.create({
  top: { flexDirection: "row", alignItems: "center", height: 64, gap: 14, paddingHorizontal: 24 },
  big: { fontSize: 50, fontWeight: "800", letterSpacing: -2, color: THEME.text, maxWidth: "63%" },
  unit: { fontSize: 21, letterSpacing: -1 },
});
