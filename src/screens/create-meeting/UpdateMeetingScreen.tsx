import { BottomBar } from "./components/BottomBar";
import { TimeSheet } from "./components/TimeSheet";
import { ProgressSection } from "./components/ProgressSection";
import { useEffect, useMemo, useState } from "react";
import { View, Text, ActivityIndicator, ScrollView, Alert } from "react-native";
import { Region } from "react-native-maps";
import * as Location from "expo-location";
import { useLocalSearchParams, useRouter } from "expo-router";

import { usePlacesStore } from "../../store/usePlacesStore";
import { styles } from "./styles";

import { HeaderBar } from "./components/HeaderBar";
import { InputCard } from "./components/InputCard";
import { CreateMeetingRouteSection } from "./components/CreateMeetingRouteSection";
import { DatePickerModal } from "@/src/components/ui/DatePickerModal";

import { API_BASE_URL } from "@/src/config/env";
import axios from "axios";

function getLocalYYYYMMDD(d = new Date()) {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

function ymdToDate(ymd: string) {
  const [y, m, d] = ymd.split("-").map(Number);
  return new Date(y, m - 1, d);
}

function formatDateLabel(yyyyMMdd: string) {
  const [y, m, d] = yyyyMMdd.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  const day = date.toLocaleDateString("ko-KR", { weekday: "short" as const });
  const mm = String(m).padStart(2, "0");
  const dd = String(d).padStart(2, "0");
  return `${y}.${mm}.${dd} (${day})`;
}

export default function UpdateMeetingScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string | string[] }>();
  const editId = Array.isArray(params.id) ? params.id[0] : params.id;

  const {
    myHouse,
    draft,
    loadDraftFromAppointment,
    updateAppointment,

    setDraftPlaceSilent,
    setDraftMeetingDate,
    setDraftSelectedRoute,
    setDraftMeetingTitle,
    scheduleDepartureAlarm,
  } = usePlacesStore();

  const originPlace = draft?.originPlace ?? null;
  const destPlace = draft?.destPlace ?? null;
  const meetingDate = draft?.meetingDate ?? null;
  const meetingTimeStr = draft?.meetingTime ?? null;
  const selectedRoute = draft?.selectedRoute ?? null;
  const meetingTime = meetingTimeStr ?? "";
  const meetingTitle = draft?.meetingTitle ?? "";
  const dbId = draft?.dbId ?? null;

  const [region, setRegion] = useState<Region | null>(null);
  const [showDateModal, setShowDateModal] = useState(false);

  const today = getLocalYYYYMMDD(new Date());
  const tomorrowDate = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return getLocalYYYYMMDD(d);
  }, []);

  useEffect(() => {
    if (!editId) {
      router.back();
      return;
    }
    loadDraftFromAppointment(editId);
  }, [editId, loadDraftFromAppointment, router]);

  useEffect(() => {
    if (!draft) return;
    if (!draft.meetingDate) setDraftMeetingDate(getLocalYYYYMMDD());
  }, [draft, setDraftMeetingDate]);

  useEffect(() => {
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        console.log("위치 권한 거부됨");
        return;
      }

      const location = await Location.getCurrentPositionAsync({});
      const r = {
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01,
      };
      setRegion(r);

      if (!originPlace) {
        setDraftPlaceSilent("origin", {
          name: "현재 위치",
          address: "내 위치",
          lat: r.latitude,
          lng: r.longitude,
        });
      }
    })();
  }, [originPlace, setDraftPlaceSilent]);

  const openSearch = (mode: "origin" | "dest") => {
    router.push({
      pathname: "/place-search",
      params: { mode, scope: "draft", type: "update", editId },
    });
  };

  const [showTime, setShowTime] = useState(false);
  const openTimer = () => setShowTime(true);

  const directionSearch = () => {
    if (!originPlace || !destPlace || !meetingDate || !meetingTimeStr) {
      Alert.alert(
        "입력이 필요해요",
        `${!originPlace ? "출발지" : !destPlace ? "도착지" : !meetingDate ? "약속 날짜" : "약속 시간"}를 먼저 설정해주세요.`,
        [{ text: "확인" }],
      );
      return;
    }
    router.push({ pathname: "/direction-search", params: { type: "update", editId } });
  };

  const readyInput = !!(originPlace && destPlace && meetingDate && meetingTimeStr && meetingTitle);
  const readyToSave = !!(readyInput && selectedRoute);

  const dateText = useMemo(() => {
    if (!meetingDate) return "";
    return formatDateLabel(meetingDate);
  }, [meetingDate]);

  const meetingDateLabel = useMemo(() => {
    if (!meetingDate) return "";
    if (meetingDate === today) return "오늘";
    if (meetingDate === tomorrowDate) return "내일";
    return dateText;
  }, [meetingDate, today, tomorrowDate, dateText]);

  const routeSummaryText = useMemo(() => {
    if (!selectedRoute) return "";
    const s = selectedRoute.summary;
    return `총 ${s.totalTimeText} · 도보 ${s.totalWalkTimeText} · 환승 ${s.transferCount}회 · ${s.totalFare.toLocaleString()}원`;
  }, [selectedRoute]);

  const onPressSave = async () => {
    if (!readyToSave) return;
    if (!editId) return;

    const alarmId = await updateAppointment(editId, {
      originPlace,
      destPlace,
      meetingDate,
      meetingTime,
      selectedRoute,
      meetingTitle,
    });

    if (!alarmId) {
      throw new Error("약속 저장 실패");
    }

    const issues: string[] = [];
    try {
      await scheduleDepartureAlarm(alarmId);
    } catch (err) {
      issues.push("알림 예약");
      console.error("알림 예약 실패:", err);
    }

    try {
      await axios.put(`${API_BASE_URL}/api/save/meeting/${dbId}`, {
        title: meetingTitle,
        meetingAt: `${meetingDate} ${meetingTime}`,
        originPlace,
        destPlace,
      });
    } catch (err) {
      issues.push("서버 동기화");
      console.error("미팅 업데이트 실패", err);
    }

    router.replace({
      pathname: "/appointments-list",
      params: {
        notice: issues.length
          ? "기기에 저장했지만 " + issues.join(", ") + "에 실패했어요."
          : "약속을 수정했어요",
      },
    });
  };

  const onPressMyHouse = () => {
    if (myHouse) {
      setDraftPlaceSilent("origin", myHouse);
    } else {
      router.push({
        pathname: "/place-search",
        params: { mode: "origin", scope: "house" },
      });
    }
  };

  if (!region) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" />
        <Text style={styles.loadingText}>내 위치 불러오는 중...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <HeaderBar title="약속 수정" />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <ProgressSection
          origin={!!originPlace}
          destination={!!destPlace}
          date={!!meetingDate}
          time={!!meetingTimeStr}
          title={!!meetingTitle}
          route={!!selectedRoute}
        />

        <InputCard
          originName={originPlace ? originPlace.name : ""}
          destName={destPlace ? destPlace.name : ""}
          onPressOrigin={() => openSearch("origin")}
          onPressDest={() => openSearch("dest")}
          onPressMyHouse={onPressMyHouse}
          myHouseEnabled={!!myHouse}
          meetingDateLabel={meetingDateLabel}
          isTodayActive={meetingDate === today}
          isTomorrowActive={meetingDate === tomorrowDate}
          onPressToday={() => setDraftMeetingDate(today)}
          onPressTomorrow={() => setDraftMeetingDate(tomorrowDate)}
          onPressCalendar={() => setShowDateModal(true)}
          meetingTime={meetingTime}
          meetingTitle={meetingTitle}
          onChangeMeetingTitle={setDraftMeetingTitle}
          onPressTime={openTimer}
        />

        {selectedRoute && (
          <CreateMeetingRouteSection
            selectedRoute={selectedRoute}
            readyInput={readyInput}
            routeSummaryText={routeSummaryText}
            onPressSearch={directionSearch}
            onPressClear={() => {
              setDraftSelectedRoute(null);
            }}
          />
        )}

        <View style={styles.bottomSpacer} />
      </ScrollView>

      <BottomBar
        label={selectedRoute ? "변경 사항 저장" : "대중교통 경로 찾기"}
        disabled={selectedRoute ? !readyToSave : !readyInput}
        save={selectedRoute ? onPressSave : undefined}
        search={directionSearch}
      />
      {showTime && <TimeSheet close={() => setShowTime(false)} />}
      <DatePickerModal
        visible={showDateModal}
        date={meetingDate ? ymdToDate(meetingDate) : new Date()}
        onConfirm={(picked) => {
          if (getLocalYYYYMMDD(picked) < getLocalYYYYMMDD()) {
            Alert.alert("이미 지난 날짜입니다", "날짜를 다시 설정해주세요", [{ text: "확인" }]);
            return;
          }
          setDraftMeetingDate(getLocalYYYYMMDD(picked));
          setShowDateModal(false);
        }}
        onCancel={() => setShowDateModal(false)}
      />
    </View>
  );
}
