export const lightColors = {
  background: "#F5F7FB",
  surface: "#FFFFFF",
  surfaceSecondary: "#F0F3F9",
  primary: "#3157D5",
  primaryDark: "#2445B5",
  primarySoft: "#E9EEFF",
  text: "#17213B",
  textSecondary: "#75809A",
  textMuted: "#A2AABC",
  border: "#E8ECF3",
  income: "#16A779",
  incomeSoft: "#E5F7F0",
  expense: "#E45B65",
  expenseSoft: "#FDECEF",
  warning: "#E9A23B",
  warningSoft: "#FFF5E5",
  white: "#FFFFFF",
  black: "#000000",
  overlay: "rgba(15, 25, 50, 0.45)"
} as const;

export const darkColors = {
  background: "#0C1224",
  surface: "#151E34",
  surfaceSecondary: "#1D2942",
  primary: "#7792FF",
  primaryDark: "#5B78ED",
  primarySoft: "#202F5B",
  text: "#F2F5FF",
  textSecondary: "#A5B0CA",
  textMuted: "#77839E",
  border: "#293550",
  income: "#35C995",
  incomeSoft: "#153C34",
  expense: "#FF7883",
  expenseSoft: "#47252F",
  warning: "#F3B95F",
  warningSoft: "#49371E",
  white: "#FFFFFF",
  black: "#000000",
  overlay: "rgba(0, 0, 0, 0.65)"
} as const;

export type ThemeColors = typeof lightColors;