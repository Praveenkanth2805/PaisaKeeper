import { useColorScheme } from "react-native";
import { useEffect } from "react";
import { useThemeStore } from "@/store/theme.store";

export function useTheme() {
  const systemTheme = useColorScheme();
  const { mode, colors, setMode, applySystemTheme } = useThemeStore();

  useEffect(() => {
    applySystemTheme(systemTheme === "dark");
  }, [systemTheme, applySystemTheme]);

  return {
    mode,
    colors,
    isDark: mode === "dark" || (mode === "system" && systemTheme === "dark"),
    setMode
  };
}