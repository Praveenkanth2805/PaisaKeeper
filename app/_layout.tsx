
import { useEffect, useState } from "react";
import { View, ActivityIndicator } from "react-native";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AppText } from "@/components/common/AppText";
import { useTheme } from "@/hooks/useTheme";
import { useAccountStore } from "@/store/account.store";
import { useTransactionStore } from "@/store/transaction.store";

export default function RootLayout() {
  const { colors, isDark } = useTheme();
  const [isReady, setIsReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;

    async function initialize() {
      try {
        await Promise.all([
          useAccountStore.getState().hydrate(),
          useTransactionStore.getState().hydrate()
        ]);

        if (mounted) setIsReady(true);
      } catch (err) {
        if (mounted) {
          setError(
            err instanceof Error ? err.message : "Unable to initialize app"
          );
        }
      }
    }

    initialize();

    return () => {
      mounted = false;
    };
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <StatusBar style={isDark ? "light" : "dark"} />
        {!isReady ? (
          <View
            style={{
              flex: 1,
              justifyContent: "center",
              alignItems: "center",
              backgroundColor: colors.background,
              gap: 12
            }}
          >
            {error ? (
              <AppText color={colors.expense}>{error}</AppText>
            ) : (
              <>
                <ActivityIndicator color={colors.primary} size="large" />
                <AppText color={colors.textSecondary}>
                  Preparing PaisaKeeper...
                </AppText>
              </>
            )}
          </View>
        ) : (
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: colors.background },
              animation: "slide_from_right"
            }}
          >
            <Stack.Screen name="index" />
            <Stack.Screen name="(tabs)" />
            <Stack.Screen
              name="transactions/add"
              options={{ presentation: "modal" }}
            />
            <Stack.Screen name="transactions/[id]" />
            <Stack.Screen name="accounts/index" />
            <Stack.Screen name="budgets/index" />
            <Stack.Screen name="savings/index" />
            <Stack.Screen name="reports/index" />
            <Stack.Screen name="settings/index" />
          </Stack>
        )}
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

