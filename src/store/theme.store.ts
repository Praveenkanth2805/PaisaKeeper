
import { create } from "zustand";
import { darkColors, lightColors } from "@/theme/colors";

export type ThemeMode = "light" | "dark" | "system";

type ThemeColorValues = {
  [K in keyof typeof lightColors]: string;
};

interface ThemeState {
  mode: ThemeMode;
  colors: ThemeColorValues;
  systemIsDark: boolean;
  setMode: (mode: ThemeMode) => void;
  applySystemTheme: (isDark: boolean) => void;
}

export const useThemeStore = create<ThemeState>((set, get) => ({
  mode: "light",
  colors: lightColors,
  systemIsDark: false,
  setMode: (mode) => {
    const systemIsDark = get().systemIsDark;
    set({
      mode,
      colors: mode === "dark"
        ? darkColors
        : mode === "system" && systemIsDark
          ? darkColors
          : lightColors
    });
  },
  applySystemTheme: (isDark) => {
    if (get().systemIsDark !== isDark) {
      set({ systemIsDark: isDark });
      if (get().mode === "system") {
        set({ colors: isDark ? darkColors : lightColors });
      }
    }
  }
}));
