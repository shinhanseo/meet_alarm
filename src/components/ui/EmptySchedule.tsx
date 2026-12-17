import { useState } from "react";
import { Image, ImageBackground, Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { THEME, radius, space, type } from "@/src/styles/theme";
import { Action } from "./Action";
import { DatePickerModal } from "./DatePickerModal";

const week = "일월화수목금토";
function localDay(d: Date) {
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()]
    .map((n) => String(n).padStart(2, "0"))
    .join("-");
}

export function EmptySchedule({ list = false }: { list?: boolean }) {
  const router = useRouter();
  const [picked, pick] = useState(() => new Date());
  const [calendar, show] = useState(false);
  const today = new Date();
  const days = Array.from(
    { length: 7 },
    (_, i) => new Date(today.getFullYear(), today.getMonth(), today.getDate() + i),
  );
  const selected = days.findIndex((day) => localDay(day) === localDay(picked));
  const dateLabel = picked.getMonth() + 1 + "월 " + picked.getDate() + "일";
  return (
    <View style={{ backgroundColor: THEME.card }}>
      <SafeAreaView edges={["top"]} style={{ backgroundColor: THEME.room }}>
        <View style={s.row}>
          <Text style={[list ? type.title : type.button, s.ink]}>
            {list ? "약속 목록" : "출발했곰"}
          </Text>
          {!list && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="설정"
              hitSlop={10}
              onPress={() => router.push("/setting")}
            >
              <Ionicons name="options-outline" size={22} color={THEME.text} />
            </Pressable>
          )}
        </View>
      </SafeAreaView>
      {list ? (
        <View style={s.scene}>
          <Image
            source={require("../../../assets/scenes/calendar.png")}
            style={{ width: "100%", height: "100%" }}
            resizeMode="stretch"
          />
        </View>
      ) : (
        <ImageBackground
          source={require("../../../assets/scenes/window.png")}
          resizeMode="stretch"
          style={[s.scene, { transform: [{ scaleX: -1 }] }]}
        >
          <View style={s.flip}>
            <Text style={[type.caption, { color: THEME.muted }]}>오늘의 일정</Text>
            <Text style={[type.hero, s.ink, { marginTop: space.sm }]}>아직 약속이{"\n"}없어요</Text>
            <Image
              resizeMode="contain"
              source={require("../../../assets/bears/bear_setting.png")}
              style={s.bear}
            />
          </View>
        </ImageBackground>
      )}
      <View style={s.copy}>
        <Text style={[type.title, s.ink]}>
          {list ? "예정된 약속이 없어요" : "첫 약속을 잡아볼까요?"}
        </Text>
        <Text style={[type.body, s.body]}>
          약속 장소와 시간을 알려주면{"\n"}이동 시간을 계산해 출발할 때 알려드려요.
        </Text>
        {list && (
          <>
            <View style={s.between}>
              <Text style={[type.button, s.ink]}>
                {dateLabel} {week[picked.getDay()]}요일
              </Text>
              <Pressable accessibilityRole="button" onPress={() => show(true)} hitSlop={10}>
                <Text style={[type.caption, { color: THEME.muted }]}>다른 날짜 〉</Text>
              </Pressable>
            </View>
            <View style={s.between}>
              {days.map((day, i) => {
                const active = selected === i;
                const color = active ? THEME.onAction : THEME.text;
                return (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    accessibilityLabel={localDay(day)}
                    key={localDay(day)}
                    onPress={() => pick(day)}
                    style={[s.day, active && { backgroundColor: THEME.action }]}
                  >
                    <Text style={[type.caption, { color }]}>{week[day.getDay()]}</Text>
                    <Text style={[type.button, { color }]}>{day.getDate()}</Text>
                  </Pressable>
                );
              })}
            </View>
            <DatePickerModal
              visible={calendar}
              date={picked}
              onCancel={() => show(false)}
              onConfirm={(day) => {
                pick(day);
                show(false);
              }}
            />
          </>
        )}
        <Action
          label={
            list
              ? (selected === 0 ? "오늘" : selected === 1 ? "내일" : dateLabel) + " 약속 만들기"
              : "약속 만들기"
          }
          onPress={() =>
            router.push(
              list
                ? { pathname: "/create-meeting", params: { initialDay: localDay(picked) } }
                : "/create-meeting",
            )
          }
        />
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  ink: { color: THEME.text },
  row: {
    paddingHorizontal: space.xl,
    height: 60,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  scene: { width: "100%", aspectRatio: 1.58 },
  flip: { flex: 1, transform: [{ scaleX: -1 }], padding: space.xl },
  bear: { position: "absolute", width: "25%", height: "51%", right: "10%", bottom: "5%" },
  copy: { padding: space.xl, paddingTop: space.section },
  body: { marginTop: space.md, marginBottom: space.xl, color: THEME.muted },
  between: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: space.lg,
  },
  day: {
    width: "13%",
    alignItems: "center",
    gap: space.sm,
    paddingVertical: space.md,
    borderRadius: radius.pill,
  },
});
