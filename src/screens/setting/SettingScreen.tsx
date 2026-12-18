import { useState } from "react";
import { Sheet } from "@/src/components/ui/Sheet";
import { Action } from "@/src/components/ui/Action";
import { LiveSetting } from "@/src/components/LiveDeparture";
import { View, Text, Image, Pressable, ScrollView, Alert } from "react-native";
import { useRouter } from "expo-router";
import { MaterialIcons, Ionicons } from "@expo/vector-icons";
import { usePlacesStore } from "@/src/store/usePlacesStore";
import { THEME } from "@/src/styles/theme";
import { styles } from "./styles";

function SettingRow({
  title,
  desc,
  icon,
  onPress,
  badgeText,
}: {
  title: string;
  desc: string;
  icon: keyof typeof MaterialIcons.glyphMap;
  onPress: () => void;
  badgeText?: string;
}) {
  return (
    <Pressable style={({ pressed }) => [styles.card, pressed && styles.pressed]} onPress={onPress}>
      <View style={styles.left}>
        <View style={styles.iconWrap}>
          <MaterialIcons name={icon} size={20} color={THEME.text} />
        </View>

        <View style={styles.texts}>
          <View style={styles.titleRow}>
            <Text style={styles.cardTitle}>{title}</Text>
          </View>
          <Text style={styles.cardDesc} numberOfLines={2}>
            {desc}
          </Text>
        </View>
      </View>
      {!!badgeText && (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{badgeText}</Text>
        </View>
      )}
      <MaterialIcons name="chevron-right" size={24} color={THEME.muted} />
    </Pressable>
  );
}

function reminderLabel(minutes: number) {
  return minutes === 60 ? "1시간 전" : minutes + "분 전";
}

function ReminderSheet({ close }: { close: () => void }) {
  const { reminderMinutes, setReminderMinutes, isScheduling } = usePlacesStore();
  const [selected, setSelected] = useState(reminderMinutes);
  const confirm = async () => {
    try {
      await setReminderMinutes(selected);
      close();
    } catch {
      Alert.alert("알림을 변경하지 못했어요", "잠시 후 다시 시도해 주세요.");
    }
  };

  return (
    <Sheet title="출발 전 알림" close={() => { if (!isScheduling) close(); }}>
      <Text style={styles.cardDesc}>여러 시각을 선택할 수 있어요. 모든 약속에 적용돼요.</Text>
      <View>
        {[60, 30, 15, 10, 5].map((minutes) => {
          const checked = selected.includes(minutes);
          return (
            <Pressable
              key={minutes}
              accessibilityRole="checkbox"
              accessibilityLabel={reminderLabel(minutes)}
              accessibilityState={{ checked, disabled: isScheduling }}
              disabled={isScheduling}
              style={({ pressed }) => [styles.option, pressed && styles.pressed]}
              onPress={() => setSelected((prev) => prev.includes(minutes)
                ? prev.filter((value) => value !== minutes)
                : [...prev, minutes])}
            >
              <MaterialIcons
                name={checked ? "check-box" : "check-box-outline-blank"}
                size={24}
                color={checked ? THEME.action : THEME.muted}
              />
              <Text style={styles.label}>{reminderLabel(minutes)}</Text>
            </Pressable>
          );
        })}
      </View>
      <Text style={styles.cardDesc}>모두 해제해도 출발 시각 알림과 신발 인증 알림은 유지돼요.</Text>
      <Action label="확인" onPress={confirm} pending={isScheduling} />
    </Sheet>
  );
}

export default function SettingScreen() {
  const router = useRouter();
  const { myHouse, reminderMinutes } = usePlacesStore();
  const [showReminders, setShowReminders] = useState(false);

  const houseDesc = myHouse ? `${myHouse.address}` : "집 주소를 등록해주세요";

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 54 }}>
      {/* 헤더 */}
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <Pressable onPress={() => router.back()} style={styles.backBtn} hitSlop={10}>
            <Ionicons name="chevron-back" size={24} color={THEME.text} />
          </Pressable>

          <Text style={styles.title}>설정</Text>

          {/* 오른쪽 균형용 */}
          <View style={styles.rightSpacer} />
        </View>

        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            marginVertical: 20,
          }}
        >
          <View style={{ flex: 1 }}>
            <Text style={{ fontWeight: "700", lineHeight: 30, fontSize: 22, color: THEME.text }}>
              {myHouse
                ? "우리집을 출발지로\n바로 선택할 수 있어요"
                : "우리집을 등록하면\n출발지 선택이 빨라져요"}
            </Text>
          </View>
          <Image
            source={require("../../../assets/bears/bear_setting.png")}
            resizeMode="contain"
            style={{ width: 76, height: 100 }}
          />
        </View>
      </View>

      {/* 섹션 */}
      <Text style={styles.sectionTitle}>출발지</Text>

      <SettingRow
        title="우리집"
        desc={houseDesc}
        icon="home"
        badgeText={myHouse ? "등록됨" : "미등록"}
        onPress={() =>
          router.push({
            pathname: "/place-search",
            params: { mode: "origin", scope: "house" },
          })
        }
      />
      <Text style={styles.sectionTitle}>알림</Text>
      <SettingRow
        title="출발 전 알림"
        icon="notifications-none"
        desc={reminderMinutes.map(reminderLabel).join(", ") || "꺼짐"}
        onPress={() => setShowReminders(true)}
      />
      {showReminders && <ReminderSheet close={() => setShowReminders(false)} />}
      <LiveSetting />
    </ScrollView>
  );
}
