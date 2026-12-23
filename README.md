<p align="center">
  <img src="./docs/redesign/cover.png" width="100%" alt="출발했곰 · 약속에 맞춰 출발 시각을 계산하고 신발 사진으로 출발을 인증하는 앱" />
</p>

<h1 align="center">출발했곰</h1>
<p align="center"><strong>약속에 맞춰 출발 시각을 계산하고 신발 사진으로 출발을 인증하는 앱</strong></p>

<p align="center">
  <a href="https://apps.apple.com/kr/app/id6759585246"><img src="https://img.shields.io/badge/App_Store-0D96F6?style=flat-square&logo=appstore&logoColor=white" alt="App Store" /></a>
  <a href="https://play.google.com/store/apps/details?id=com.imkara1.meetalarm"><img src="https://img.shields.io/badge/Google_Play-414141?style=flat-square&logo=googleplay&logoColor=white" alt="Google Play" /></a>
  <a href="https://github.com/shinhanseo/meet_alarm_backend"><img src="https://img.shields.io/badge/Backend_Repo-181717?style=flat-square&logo=github&logoColor=white" alt="Backend Repository" /></a>
  <a href="https://velog.io/@imkara/series/%EC%A7%80%EA%B8%88%EC%9D%B4%EB%8B%88"><img src="https://img.shields.io/badge/Velog_Series-20C997?style=flat-square&logo=velog&logoColor=white" alt="지금이니 Velog Series" /></a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React_Native-20232A?style=flat-square&logo=react&logoColor=61DAFB" alt="React Native" />
  <img src="https://img.shields.io/badge/Expo-000020?style=flat-square&logo=expo&logoColor=white" alt="Expo" />
  <img src="https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
</p>

---

> **개인 프로젝트** · 기획, UI/UX 디자인, React Native 앱, Node.js 백엔드, iOS·Android 심사와 배포 전 과정을 직접 담당했습니다.

**이전 이름 · 지금이니**　 ·　 [알람 구현](#departure)　 [인증 조건](#verify)　 [로컬 실행](#start)

## 저녁 7시 반 약속, 몇 시에 나가야 할까?

약속 장소까지 대중교통으로 **19분**이 걸린다면 여유 시간 10분을 더해 **7시 1분**에 출발합니다. 경로를 바꾸면 출발 시각도 다시 계산합니다.

<p align="center">
  <img src="./docs/redesign/home.png" width="32%" alt="홈의 출발 시각과 남은 시간" />
  <img src="./docs/redesign/routes.png" width="32%" alt="노선 색과 환승 구간으로 구분한 경로" />
  <img src="./docs/redesign/schedule.png" width="32%" alt="날짜별 약속 목록" />
</p>

홈에서는 출발 시각과 남은 시간을 함께 보여 줍니다. 준비할 시간이 줄어들면 곰의 행동이 바뀌고, 비나 눈이 예상될 때는 우산을 챙기라는 안내가 나타납니다. 경로를 고를 때는 노선 색과 번호·약칭을 따라 도보와 환승 구간을 바로 비교할 수 있습니다.

## 잠금 화면에서 현관까지

<p align="center">
  <img src="./docs/redesign/live-activity.png" width="32%" alt="iOS 잠금 화면의 Live Activity" />
  <img src="./docs/redesign/live-update.png" width="32%" alt="Android 출발 카운트다운 알림" />
  <img src="./docs/redesign/camera.png" width="32%" alt="신발 촬영과 인증 가능 시간 안내" />
</p>

| 시점 | 사용자가 할 수 있는 일 |
| --- | --- |
| 출발 준비 | 설정에서 **60분 · 30분 · 15분 · 10분 · 5분 전** 중 여러 시점을 선택합니다. 기본값은 10분 전이며 모두 해제할 수도 있습니다. |
| 출발 30분 전 | 자동 시작을 켜면 지원 기기의 잠금 화면에서 남은 시간을 확인합니다. |
| 출발 시각 | 기기에 맞는 알람이 울립니다. 바로 나가기 어려우면 **이번 알람 끄기**로 해당 알람만 멈출 수 있습니다. |
| 출발 10분 전부터 5분 후까지 | 신발을 촬영해 출발을 인증합니다. 알람만 끈 경우에는 인증 완료로 기록하지 않습니다. |

<details>
<summary>리디자인 전 화면 보기</summary>

<p align="center">
  <img src="./docs/screens/appointment.png" width="22%" alt="지금이니 약속 설정 화면" />
  <img src="./docs/screens/routes.png" width="22%" alt="지금이니 대중교통 경로 선택 화면" />
  <img src="./docs/screens/home.png" width="22%" alt="지금이니 출발 카운트다운 홈 화면" />
  <img src="./docs/screens/departure-camera.png" width="22%" alt="지금이니 신발 사진 출발 인증 화면" />
</p>

</details>

> 미리보기와 기능 설명은 스토어에 제출한 앱 기준입니다. 현재 main에는 네이티브 출발 알람과 일부 화면 변경이 아직 포함되지 않았습니다.

## ✨ 핵심 기능

### 1) 약속 생성/수정
- 출발지, 도착지, 날짜, 시간, 약속 제목을 입력해 약속을 생성할 수 있습니다.
- 약속 수정 시 기존 데이터를 draft로 불러와 다시 저장할 수 있습니다.

### 2) 경로 탐색 + 추천 출발 시각 계산
- 서버에서 대중교통 경로 후보를 받아 선택할 수 있습니다.
- 선택된 경로의 총 이동 시간 + 버퍼(기본 10분)를 바탕으로 출발 시각을 계산합니다.

### 3) 홈 타이머 & 상황별 안내
- 가장 가까운 미래 약속 기준으로 카운트다운을 표시합니다.
- 남은 시간 구간에 따라 메시지와 캐릭터(곰) 상태가 바뀝니다.

### 4) 사전 알림과 출발 알람
- 사전 알림 시점을 바꾸면 앞으로 남은 약속의 예약도 갱신합니다.
- 약속을 수정하거나 삭제하면 이전 예약을 정리합니다. [플랫폼별 동작 보기](#departure)

### 5) 신발 사진 출발 인증
- 카메라 촬영 → 서버 신발 판정 API 호출
- 위치/시간 조건까지 통과해야 인증 완료 처리
- 인증 성공 시 리마인드 알림 취소
- 촬영 사진은 처리 후 즉시 삭제

### 6) 우리집(출발지) 저장
- 설정 화면에서 우리집을 등록해 약속 생성 시 원클릭 출발지 지정이 가능합니다.

### 7) 목적지 날씨 조회
- 홈 화면에서 목적지 기준 날씨를 보여줘 출발 준비를 돕습니다.

---

## 📱 화면 구성

- **홈**: 가장 가까운 약속 요약, 출발 추천 시간, 카운트다운, 날씨, 인증 진입
- **약속 만들기**: 약속 입력 + 경로 선택 + 저장
- **약속 목록**: 미래 약속 리스트, 수정/삭제, 경로 상세 펼침
- **장소 검색**: 텍스트 검색 기반 장소 선택
- **지도 선택**: 지도 핀 고정 방식 장소 선택
- **시간 설정**: iOS/Android 네이티브 시간 picker
- **출발 인증 카메라**: 신발 촬영 및 인증 검증
- **설정**: 우리집 등록

---

## 출발 시각 계산

**출발 시각 = 약속 시각 − 선택한 경로의 총 이동 시간 − 여유 시간(기본 10분)**

여유 시간은 언제 출발할지에 영향을 줍니다. 사전 알림 설정은 언제 알려 줄지만 바꿉니다. 위 예시에서 30분 전과 5분 전을 선택하면 18:31과 18:56에 알림을 받고, 출발 알람은 19:01에 울립니다.

## 🏗️ 기술 스택

- **Framework**: Expo 54, React Native 0.81, React 19
- **Routing**: expo-router (file-based)
- **State**: Zustand + persist(AsyncStorage)
- **Network**: axios
- **Maps/Location**: react-native-maps, expo-location
- **Camera**: expo-camera
- **Notifications**: expo-notifications, ActivityKit, AlarmKit, AlarmManager, Android Live Updates
- **Storage/Device**:
  - AsyncStorage (로컬 상태)
  - SecureStore (install id)
  - expo-device / expo-application (디바이스 메타)
- **Image handling**: expo-image-manipulator

---

## 📁 프로젝트 구조

```text
app/
  _layout.tsx                # 루트 레이아웃, 네트워크 감시, install ping
  (tabs)/
    _layout.tsx              # 탭 라우팅 + 알림 클릭 처리
    index.tsx                # 홈
    create-meeting.tsx       # 약속 생성
    appointments-list.tsx    # 약속 목록
  departure-camera.tsx       # 출발 인증 카메라
  direction-search.tsx       # 경로 탐색
  place-search.tsx           # 장소 검색
  map-pick.tsx               # 지도 선택
  set-time.tsx               # 시간 설정
  setting.tsx                # 설정
  update-meeting.tsx         # 약속 수정

src/
  screens/                   # 각 화면 UI/로직
  store/usePlacesStore.ts    # 핵심 도메인 상태 + 알림 스케줄링
  store/useNetworkStore.ts   # 오프라인 상태
  lib/                       # 알림/카메라/사진 API/설치ID 등
  utils/calculateDepartureAt.ts # 출발시간 계산 함수
  constants/index.ts         # 시간/위치/알림/사진 상수
  types/index.ts             # Place/Route/Appointment 타입
```

---

<a id="departure"></a>
## 플랫폼별 알림과 알람 구현

React Native에서 약속과 경로를 관리하고, 출발 시각을 기준으로 **사전 알림**, **실시간 현황**, **출발 알람**을 따로 예약합니다. 실시간 현황을 꺼도 출발 알람은 유지됩니다.

| 기능 | iOS | Android |
| --- | --- | --- |
| 남은 시간 | ActivityKit의 Live Activities와 지원 기기의 Dynamic Island에 표시합니다. iOS 26부터 30분 전 자동 시작을 예약하고, iOS 16.2 이상에서 수동 시작을 지원합니다. | Android 16 이상에서 Live Updates를 요청합니다. 실시간 알림을 쓸 수 없으면 일반 알림으로 남은 시간을 표시합니다. |
| 정시 알람 | iOS 26 이상에서 **iPhone 알람 사용**을 켜면 AlarmKit으로 예약합니다. 권한이 없거나 예약에 실패한 약속에는 기존 로컬 알림을 사용합니다. | Android 8 이상에서 AlarmManager로 예약합니다. 일반 알림, 진동만, 소리와 진동 중 선택할 수 있습니다. 정확한 알람 권한이 없으면 일반 알림으로 전환되며 늦어질 수 있습니다. |

**갤럭시 Now Bar** 표시 여부는 삼성의 지원 앱 목록과 기기 설정에 따라 달라집니다. 목록에 없는 기기에서는 알림창에서 확인할 수 있습니다.

### 인증 시간이 지나도 알림이 울리던 문제

앱 리뷰에서 인증 알림은 계속 오는데 이미 사진을 찍을 수 없다는 피드백을 받았습니다. 반복 횟수를 고정하면 인증 가능 시간이 끝난 뒤에도 예약이 남았습니다. 이제 로컬 알림은 출발 30초 후부터 1분 간격으로 예약하되, **출발 5분 후인 인증 마감 시각 이전**에만 보내도록 제한합니다. 인증에 성공하면 남은 예약을 취소합니다.

<a id="verify"></a>

## 👟 출발 인증(신발 사진) 정책

인증 성공 조건은 아래를 모두 만족해야 합니다.

1. 서버 신발 판정 API에서 `isShoe=true`
2. 신뢰도(confidence) 임계값 이상 (`MIN_CONFIDENCE = 0.55`)
3. 약속 출발지 반경 이내 (`ALLOWED_RADIUS_METERS = 200`)
4. 출발 시각 허용 창 안
   - 너무 이른 촬영: 실패 (기본 -10분 이전)
   - 너무 늦은 촬영: 실패 (기본 +5분 이후)

> 프라이버시 측면에서 촬영 이미지는 판정 후 즉시 삭제합니다.

---

## 🌐 서버 API 연동 포인트

앱은 다음 엔드포인트를 사용합니다.

- `POST /api/save/install` : 설치 식별자 + 디바이스 메타 저장
- `POST /api/save/meeting` : 약속 생성 저장
- `PUT /api/save/meeting/:id` : 약속 수정 저장
- `DELETE /api/save/meeting/:id` : 약속 삭제
- `GET /api/places/search` : 장소 검색
- `GET /api/places/map-pick` : 좌표 reverse geocode
- `POST /api/direction/find` : 경로 탐색
- `GET /api/weather` : 목적지 날씨
- `POST /api/photoVerdict` : 신발 판정

요청 일부에는 `x-install-id` 헤더를 함께 전송합니다.

---

## ⚙️ 환경 변수 / 설정

기본 API 주소는 앱 설정(`app.json`)의 `expo.extra.API_BASE_URL`를 사용합니다.

```json
{
  "expo": {
    "extra": {
      "API_BASE_URL": "http://192.168.0.30:4000"
    }
  }
}
```

또는 `src/config/env.ts`의 fallback 값이 사용됩니다.

> 실제 기기 테스트 시, **모바일 기기에서 접근 가능한 서버 주소**를 넣어야 합니다.

---

<a id="start"></a>

## 🚀 로컬 실행 방법

### 1) 의존성 설치

```bash
npm install
```

### 2) 앱 실행

```bash
npm run start
```

네이티브 모듈을 사용하려면 해당 플랫폼용 앱을 직접 빌드합니다.

```bash
npm run android
npm run ios
```

---

## 🔐 권한 안내

기능 사용을 위해 아래 권한이 필요합니다.

- **알림 권한**: 출발/리마인드 알림
- **위치 권한**: 현재 위치 기반 출발 인증 및 지도 초기 위치
- **카메라 권한**: 신발 인증 사진 촬영

권한 거부 시 해당 기능은 제한됩니다.

---

## 🧾 상태 관리 개요

`usePlacesStore`가 핵심 도메인을 관리합니다.

- appointments 배열 (약속 데이터)
- draft (생성/수정 중 임시 상태)
- myHouse (저장된 우리집)
- 알림 예약/취소 유틸 연동
- 로컬 영속화 (`places-store-v7`)

`partialize`를 통해 `appointments`, `myHouse`, `reminderMinutes`를 저장합니다.

---

## 🛠️ 트러블슈팅

### Q1. 경로 탐색이 안 돼요
- 출발지/도착지가 너무 가까우면 경로 API가 404를 줄 수 있습니다.
- 도보 이동 안내 문구가 표시되도록 처리되어 있습니다.

### Q2. 날씨가 안 보여요
- 오프라인 상태거나 서버 응답 실패 시 안내 메시지로 대체됩니다.

### Q3. 알림이 안 와요
- OS 알림 권한/방해금지 설정 확인
- Android 채널 설정 확인
- 예약 시각이 현재보다 과거가 아닌지 확인

### Q4. 인증이 계속 실패해요
- 프레임 중앙에 신발이 오게 촬영
- 출발지 반경(200m) 안에서 촬영
- 출발 시각 근처(-10분 ~ +5분)에 촬영

---

## 📌 참고

- 이 앱은 `expo-router` 기반 file-based routing 구조를 사용합니다.
- 타입스크립트 strict 모드로 작성되어 있습니다.
