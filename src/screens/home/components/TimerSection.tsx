import { ImageBackground, View, Text, Image as RNImage, ImageSourcePropType } from "react-native";
import { useEffect, useState } from "react";
import { TIMER_STAGES } from "@/src/constants";
import { type, THEME } from "@/src/styles/theme";

type Props = {
  readyToShowResult: boolean;
  departureAtISO: string | null;
  departTimeText: string;
  seconds: number;
  timerText: string;
  isConfirmed: boolean;
  isCameraVerified: boolean;
};

// "오늘/내일/날짜" 라벨 만들기 (출발 시각 기준)
function departDayLabel(departureAtISO: string) {
  const depart = new Date(departureAtISO);
  if (Number.isNaN(depart.getTime())) return "";

  const now = new Date();
  const today0 = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
  const depart0 = new Date(depart.getFullYear(), depart.getMonth(), depart.getDate(), 0, 0, 0, 0);

  const diffDays = Math.round((depart0.getTime() - today0.getTime()) / (24 * 60 * 60 * 1000));

  if (diffDays === 0) return "오늘";
  if (diffDays === 1) return "내일";

  // 그 외는 날짜로 표시
  const day = depart.toLocaleDateString("ko-KR", { weekday: "short" as const });
  const y = depart.getFullYear();
  const m = String(depart.getMonth() + 1).padStart(2, "0");
  const d = String(depart.getDate()).padStart(2, "0");
  return `${y}.${m}.${d} (${day})`;
}

function getStage(seconds: number) {
  if (seconds <= 0) return 0;
  if (seconds <= TIMER_STAGES.URGENT) return 1;
  if (seconds <= TIMER_STAGES.VERY_URGENT) return 2;
  if (seconds <= TIMER_STAGES.PREPARE) return 3;
  if (seconds <= TIMER_STAGES.DRESS) return 4;
  if (seconds <= TIMER_STAGES.SHOWER) return 5;
  return 6;
}

export default function TimerSection({
  readyToShowResult,
  departureAtISO,
  departTimeText,
  seconds,
  timerText,
  isConfirmed,
  isCameraVerified,
}: Props) {
  const stage = getStage(seconds);

  const dayPrefix = readyToShowResult && departureAtISO ? `${departDayLabel(departureAtISO)} ` : "";

  const [bearSource, setBearSource] = useState<ImageSourcePropType>(
    require("../../../../assets/bears/bear_sleep.png"),
  );

  useEffect(() => {
    let pool: ImageSourcePropType[] = [];

    if (stage === 0) {
      pool = isCameraVerified
        ? [
            require("../../../../assets/bears/bear_busback.png"),
            require("../../../../assets/bears/bear_bus.png"),
          ]
        : [require("../../../../assets/bears/bear_camera.png")];
    } else if (stage === 1) {
      pool = [require("../../../../assets/bears/bear_go3.png")];
    } else if (stage === 2) {
      pool = [
        require("../../../../assets/bears/bear_hurry.png"),
        require("../../../../assets/bears/bear_hurry2.png"),
      ];
    } else if (stage === 3) {
      pool = [require("../../../../assets/bears/bear_bag.png")];
    } else if (stage === 4) {
      pool = [
        require("../../../../assets/bears/bear_wearing.png"),
        require("../../../../assets/bears/bear_wearing2.png"),
      ];
    } else if (stage === 5) {
      pool = [
        require("../../../../assets/bears/bear_shower.png"),
        require("../../../../assets/bears/bear_shower2.png"),
      ];
    } else {
      pool = [
        require("../../../../assets/bears/bear_sleep.png"),
        require("../../../../assets/bears/bear_bed.png"),
      ];
    }

    setBearSource(pool[Math.floor(Math.random() * pool.length)]);
  }, [stage, isCameraVerified]);

  if (!readyToShowResult || !isConfirmed) return null;
  return (
    <View style={{ backgroundColor: THEME.room, borderRadius: 20, overflow: "hidden" }}>
      <View style={{ paddingHorizontal: 20, paddingTop: 18 }}>
        <Text style={[type.button, { color: THEME.text }]}>
          {dayPrefix}
          {departTimeText} 출발
        </Text>
        <Text
          style={[
            type.hero,
            {
              fontSize: 34,
              lineHeight: 46,
              fontVariant: ["tabular-nums"],
              color: seconds <= TIMER_STAGES.VERY_URGENT ? THEME.danger : THEME.text,
            },
          ]}
        >
          {seconds > 0 ? timerText : "지금 출발하세요"}
        </Text>
        <Text style={[type.caption, { color: THEME.muted }]}>
          {seconds > 0 ? "출발까지 남은 시간 · " : ""}도착 10분 전 기준
        </Text>
      </View>
      <ImageBackground
        source={
          stage <= 2
            ? require("../../../../assets/scenes/river.png")
            : require("../../../../assets/scenes/window.png")
        }
        resizeMode="stretch"
        style={{ width: "100%", aspectRatio: 1.85 }}
      >
        <RNImage
          source={bearSource}
          resizeMode="contain"
          style={{ position: "absolute", right: "5%", bottom: "6%", height: "78%", width: "47%" }}
        />
      </ImageBackground>
    </View>
  );
}
