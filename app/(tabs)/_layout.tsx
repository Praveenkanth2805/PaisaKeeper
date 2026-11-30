
import { Tabs } from "expo-router";
import { Home, Activity, ChartNoAxesCombined, UserRound } from "lucide-react-native";
import { useTheme } from "@/hooks/useTheme";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export default function TabLayout() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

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
      <Tabs.Screen name="activity" options={{
        title: "Transactions",
        tabBarIcon: ({ color, size }) => <Activity color={color} size={size} />
      }} />
      <Tabs.Screen name="insights" options={{
        title: "Insights",
        tabBarIcon: ({ color, size }) => <ChartNoAxesCombined color={color} size={size} />
      }} />
      <Tabs.Screen name="profile" options={{
        title: "Profile",
        tabBarIcon: ({ color, size }) => <UserRound color={color} size={size} />
      }} />
    </Tabs>
  );
}
