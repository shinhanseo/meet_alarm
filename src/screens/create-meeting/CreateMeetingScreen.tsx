import { Sheet } from "@/src/components/ui/Sheet";
import { Action } from "@/src/components/ui/Action";
import { BottomBar } from "./components/BottomBar";
import { TimeSheet } from "./components/TimeSheet";
import { ProgressSection } from "./components/ProgressSection";
import { useEffect, useMemo, useState, useRef, useCallback } from "react";
import { View, Text, ScrollView, Alert } from "react-native";

import * as Location from "expo-location";
import { useLocalSearchParams, useRouter, useFocusEffect } from "expo-router";

import { usePlacesStore } from "../../store/usePlacesStore";
import { useNetworkStore } from "../../store/useNetworkStore";
import { styles } from "./styles";

import { HeaderBar } from "./components/HeaderBar";
import { InputCard } from "./components/InputCard";
import { Trip, departure } from "@/src/components/Trip";
import { DatePickerModal } from "@/src/components/ui/DatePickerModal";

import { API_BASE_URL } from "@/src/config/env";
import axios from "axios";
import { getOrCreateInstallId } from "@/src/lib/installId";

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

export default function CreateMeetingScreen() {
  const router = useRouter();
  const { initialDay } = useLocalSearchParams<{ initialDay?: string }>();

  const {
    myHouse,
    draft,
    startDraft,

    setDraftPlaceSilent,
    setDraftMeetingDate,
    setDraftSelectedRoute,
    setDraftMeetingTitle,
    saveDraft,
    scheduleDepartureAlarm,

    setDbId,
  } = usePlacesStore();

  const { offline } = useNetworkStore();

  const originPlace = draft?.originPlace ?? null;
  const destPlace = draft?.destPlace ?? null;
  const meetingDate = draft?.meetingDate ?? null;
  const meetingTimeStr = draft?.meetingTime ?? null;
  const selectedRoute = draft?.selectedRoute ?? null;
  const meetingTime = meetingTimeStr ?? "";
  const meetingTitle = draft?.meetingTitle ?? "";

  const [showDateModal, setShowDateModal] = useState(false);

  const today = getLocalYYYYMMDD(new Date());
  const tomorrowDate = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return getLocalYYYYMMDD(d);
  }, []);

  useFocusEffect(
    useCallback(() => {
      const d = usePlacesStore.getState().draft;
      if (!d || d.mode !== "create") {
        startDraft();
      }

      if (initialDay && /^\d{4}-\d{2}-\d{2}$/.test(initialDay)) {
        if (usePlacesStore.getState().draft?.meetingDate !== initialDay)
          setDraftMeetingDate(initialDay);
        router.setParams({ initialDay: "" });
      }
      didInitLocationRef.current = false;
    }, [startDraft, initialDay, router, setDraftMeetingDate]),
  );

  const shownRef = useRef(false);

  useEffect(() => {
    if (offline && !shownRef.current) {
      shownRef.current = true;

      Alert.alert("인터넷 연결 필요", "약속 설정은 인터넷 연결 후 이용할 수 있어요.", [
        {
          text: "확인",
          onPress: () => {
            shownRef.current = false;
          },
        },
      ]);
    }
  }, [offline]);

  useEffect(() => {
    if (!draft) return;
    if (!draft.meetingDate) setDraftMeetingDate(getLocalYYYYMMDD());
  }, [draft, setDraftMeetingDate]);

  const didInitLocationRef = useRef(false);

  useEffect(() => {
    if (didInitLocationRef.current) return;
    if (draft?.mode !== "create") return;

    didInitLocationRef.current = true;

    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") return;

      const last = await Location.getLastKnownPositionAsync();
      const pos = last ?? (await Location.getCurrentPositionAsync({}));

      const r = {
        latitude: pos.coords.latitude,
        longitude: pos.coords.longitude,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01,
      };

      const curDraft = usePlacesStore.getState().draft;
      if (curDraft?.mode === "create" && !curDraft.originPlace) {
        setDraftPlaceSilent("origin", {
          name: "현재 위치",
          address: "내 위치",
          lat: r.latitude,
          lng: r.longitude,
        });
      }
    })().catch(() => {
      /* 위치 조회 실패 시 출발지를 직접 입력 */
    });
  }, [draft?.mode, setDraftPlaceSilent]);

  const openSearch = (mode: "origin" | "dest") => {
    router.push({ pathname: "/place-search", params: { mode, scope: "draft", type: "create" } });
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
    router.push({ pathname: "/direction-search", params: { scope: "draft", type: "create" } });
  };

  const readyInput = !!(originPlace && destPlace && meetingDate && meetingTimeStr && meetingTitle);
  const readyToSave = !!(readyInput && selectedRoute);

  const dateText = useMemo(() => {
    if (!meetingDate) return "";
    return formatDateLabel(meetingDate);
  }, [meetingDate]);

  const leave = departure(meetingDate, meetingTimeStr, selectedRoute);
  const [house, showHouse] = useState(false);
  const registerHouse = () => {
    showHouse(false);
    router.push({ pathname: "/place-search", params: { mode: "origin", scope: "house" } });
  };
  const onPressSave = async () => {
    if (!readyToSave) return;

    const id = await saveDraft();
    if (!id) {
      throw new Error("약속 저장 실패");
    }

    const issues: string[] = [];
    try {
      await scheduleDepartureAlarm(id);
    } catch (err) {
      issues.push("알림 예약");
      console.error("알림 예약 실패:", err);
    }

    try {
      const installId = await getOrCreateInstallId();

      const res = await axios.post(`${API_BASE_URL}/api/save/meeting`, {
        installId,
        title: meetingTitle,
        meetingAt: `${meetingDate} ${meetingTime}`,
        originPlace,
        destPlace,
      });

      const dbId = res.data.id;

      setDbId(id, dbId);
    } catch (err) {
      issues.push("서버 동기화");
      console.error("DB 저장 실패 : ", err);
    }

    router.replace({
      pathname: "/appointments-list",
      params: {
        notice: issues.length
          ? "기기에 저장했지만 " + issues.join(", ") + "에 실패했어요."
          : "약속을 저장했어요",
      },
    });
  };

  const onPressMyHouse = () => (myHouse ? setDraftPlaceSilent("origin", myHouse) : showHouse(true));
  return (
    <View style={styles.container}>
      <HeaderBar title="약속 만들기" />

      <ScrollView
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <ProgressSection
          leave={leave}
          total={selectedRoute?.summary.totalTimeText}
          editing={false}
          origin={!!originPlace}
          destination={!!destPlace}
          date={!!meetingDate}
          time={!!meetingTimeStr}
          title={!!meetingTitle}
        />

        <InputCard
          originName={originPlace ? originPlace.name : ""}
          destName={destPlace ? destPlace.name : ""}
          onPressOrigin={() => openSearch("origin")}
          onPressDest={() => openSearch("dest")}
          onPressMyHouse={onPressMyHouse}
          myHouseEnabled={!!myHouse}
          meetingDateLabel={dateText
            .replace(/^\d{4}\./, "")
            .replace(".", "월 ")
            .replace(" (", "일 (")}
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
          <Trip
            route={selectedRoute}
            change={directionSearch}
            clear={() => setDraftSelectedRoute(null)}
          />
        )}
        {house && (
          <Sheet title="우리집 설정" close={() => showHouse(false)}>
            <Text>등록된 주소가 없어요.</Text>
            <Action label="우리집 등록" onPress={registerHouse} />
          </Sheet>
        )}
        <BottomBar
          editing={false}
          label={selectedRoute ? "약속 저장" : "대중교통 경로 찾기"}
          disabled={selectedRoute ? !readyToSave : !readyInput}
          save={selectedRoute ? onPressSave : undefined}
          search={directionSearch}
        />
      </ScrollView>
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
