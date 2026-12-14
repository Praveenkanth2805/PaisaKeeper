
import { useEffect, useState } from "react";
import { View, Platform } from "react-native";
import { Tabs } from "expo-router";
import { Home, Activity, ChartNoAxesCombined, Ellipsis } from "lucide-react-native";
import { useTheme } from "@/hooks/useTheme";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Updates from "expo-updates";
import { APP_CONFIG } from "@/constants/app";
import { checkLatestApkRelease } from "@/features/updates/apk-update.service";

export default function TabLayout() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const updateInfo = Updates.useUpdates();
  const [hasApkUpdate, setHasApkUpdate] = useState(false);

  useEffect(() => {
    if (Platform.OS !== "android") return;

    let active = true;

    checkLatestApkRelease(APP_CONFIG.version)
      .then((release) => {
        if (active) setHasApkUpdate(release.isUpdateAvailable);
      })
      .catch(() => {
        if (active) setHasApkUpdate(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const showUpdateDot = hasApkUpdate || updateInfo.isUpdateAvailable || updateInfo.isUpdatePending || updateInfo.isDownloading;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: {
          height: 58 + insets.bottom,
          paddingTop: 7,
          paddingBottom: Math.max(insets.bottom, 7),
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          elevation: 0
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: "600"
        }
      }}
    >
      <Tabs.Screen name="index" options={{
        title: "Home",
        tabBarIcon: ({ color, size }) => <Home color={color} size={size} />
      }} />
      <Tabs.Screen name="transactions" options={{
        title: "Transactions",
        tabBarIcon: ({ color, size }) => <Activity color={color} size={size} />
      }} />
      <Tabs.Screen name="analytics" options={{
        title: "Analytics",
        tabBarIcon: ({ color, size }) => <ChartNoAxesCombined color={color} size={size} />
      }} />
      <Tabs.Screen name="more" options={{
        title: "More",
        tabBarIcon: ({ color, size }) => (
          <View>
            <Ellipsis color={color} size={size} />
            {showUpdateDot ? (
              <View
                style={{
                  position: "absolute",
                  top: 0,
                  right: -3,
                  width: 8,
                  height: 8,
                  borderRadius: 4,
                  backgroundColor: colors.expense
                }}
              />
            ) : null}
          </View>
        )
      }} />
    </Tabs>
  );
}



