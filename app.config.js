// app.config.js
export default {
  expo: {
    name: "출발했곰",
    slug: "meet-alarm",
    version: "1.0.0",
    orientation: "portrait",
    icon: "./assets/bears/right_now_icon.png",
    scheme: "meetalarm",
    userInterfaceStyle: "automatic",
    newArchEnabled: true,

    ios: {
      bundleIdentifier: "com.imkara1.meetalarm",
      bundleName: "출발했곰",
      supportsTablet: false,
      buildNumber: "3",
      icon: "./assets/bears/right_now_icon.png",
      infoPlist: {
        NSSupportsLiveActivities: true,
        UIApplicationSceneManifest: {
          UIApplicationSupportsMultipleScenes: false,
          UISceneConfigurations: {
            UIWindowSceneSessionRoleApplication: [
              { UISceneConfigurationName: "Default", UISceneDelegateClassName: "GomSceneDelegate" },
            ],
          },
        },
        NSCameraUsageDescription: "출발 인증 사진을 위해 카메라 접근이 필요해요.",
        NSLocationWhenInUseUsageDescription: "출발지를 현재위치로 설정하기 위해 위치 접근이 필요해요.",
        NSUserNotificationUsageDescription: "약속 알림을 보내기 위해 알림 권한이 필요해요.",
      },
    },

    android: {
      adaptiveIcon: {
        backgroundColor: "#E6F4FE",
        foregroundImage: "./assets/bears/right_now_icon_fg.png",
        backgroundImage: "./assets/bears/right_now_icon_bg.png",
      },
      edgeToEdgeEnabled: true,
      predictiveBackGestureEnabled: false,
      package: "com.imkara1.meetalarm",
      config: {
        googleMaps: {
          apiKey: process.env.GOOGLE_MAPS_API_KEY,
        },
      },
    },

    web: {
      output: "static",
      favicon: "./assets/images/favicon.png",
    },

    plugins: [
      "./plugins/withGomScene",
      "./plugins/withLive",
      "expo-router",
      [
        "expo-splash-screen",
        {
          image: "./assets/scenes/splash.png",
          imageWidth: 340,
          resizeMode: "contain",
          backgroundColor: "#FCF8F1",
          dark: {
            backgroundColor: "#FCF8F1",
          },
        },
      ],
      [
        "expo-notifications",
        {
          icon: "./assets/bears/right_now_icon_fg.png",
          color: "#E6F4FE",
        },
      ],
      [
        "expo-camera",
        {
          cameraPermission: "출발 인증 사진을 위해 카메라 접근이 필요해요.",
        },
      ],
      "@react-native-community/datetimepicker",
      "expo-secure-store",
    ],

    experiments: {
      typedRoutes: true,
      reactCompiler: true,
    },

    extra: {
      API_BASE_URL: "https://api.meetalarm.kr",
      router: {},
      eas: {
        projectId: "82825f0b-c0e8-4629-8b08-257b68a76ff0",
      },
    },
  },
};