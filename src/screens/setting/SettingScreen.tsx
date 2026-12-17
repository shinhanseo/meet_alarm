import { LiveSetting } from "@/src/components/LiveDeparture";
import { View, Text, Image, Pressable } from "react-native";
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

export default function SettingScreen() {
  const router = useRouter();
  const { myHouse } = usePlacesStore();

  const houseDesc = myHouse ? `${myHouse.address}` : "집 주소를 등록해주세요";

  return (
    <View style={styles.container}>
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
      <LiveSetting />
    </View>
  );
}
