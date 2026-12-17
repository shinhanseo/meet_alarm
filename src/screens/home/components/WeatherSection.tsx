import { View, Text, ActivityIndicator, Image } from "react-native";
import { styles } from "../styles";
import { THEME } from "../../../styles/theme";

type WeatherDto = {
  name: string;
  temp: number;
  feelsLike: number;
  humidity: number;
  windSpeed: number;
  main: string;
  description: string;
  icon: string;
  dt: number;
};

type Props = {
  destPlaceName?: string | null;
  loading: boolean;
  error: string | null;
  weather: WeatherDto | null;
  isConfirmed: boolean;
  offline: boolean;
};

export default function WeatherSection({
  destPlaceName,
  loading,
  error,
  weather,
  isConfirmed,
  offline,
}: Props) {
  const isBadWeather =
    weather?.main === "Rain" || weather?.main === "Snow" || weather?.main === "Thunderstorm";

  // 0) 약속이 확정(=날씨 섹션을 보여줄 타이밍) 아닐 때 안내
  if (!isConfirmed) {
    return (
      <View style={styles.routeCard}>
        <Text style={styles.routeMeta}>목적지를 설정하면 날씨를 보여요.</Text>
      </View>
    );
  }

  // 1) 오프라인이면 최우선
  if (offline) {
    return (
      <View style={styles.routeCard}>
        <Text style={styles.routeMeta}>날씨 확인은 인터넷 연결이 필요해요.</Text>
      </View>
    );
  }

  // 2) 로딩
  if (loading) {
    return (
      <View style={styles.routeCard}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          <ActivityIndicator />
          <Text style={styles.routeMeta}>불러오는 중...</Text>
        </View>
      </View>
    );
  }

  // 3) 에러
  if (error) {
    return (
      <View style={styles.routeCard}>
        <Text style={styles.routeMeta}>{error}</Text>
      </View>
    );
  }

  // 4) 데이터가 없으면(서버가 null 주거나 아직 없음)
  if (!weather) {
    return (
      <View style={styles.routeCard}>
        <Text style={styles.routeMeta}>날씨 정보를 표시할 수 없어요.</Text>
      </View>
    );
  }

  // 5) 정상 렌더
  return (
    <View style={[styles.routeCard, { flexDirection: "row", alignItems: "center", gap: 12 }]}>
      <Image
        source={{ uri: "https://openweathermap.org/img/wn/" + weather.icon + "@2x.png" }}
        style={{ width: 48, height: 48 }}
      />
      <View style={{ flex: 1 }}>
        <Text style={styles.routeTitle}>
          {destPlaceName ?? "목적지"} · {weather.description} {Math.round(weather.temp)}°
        </Text>
        <Text style={styles.routeMeta}>
          체감 {Math.round(weather.feelsLike)}° · 습도 {weather.humidity}% · 바람 {weather.windSpeed}m/s
        </Text>
        {isBadWeather && (
          <Text style={{ marginTop: 8, color: THEME.text, fontWeight: "600" }}>우산을 챙겨주세요</Text>
        )}
      </View>
    </View>
  );
}
