import { darkColors, lightColors } from "./colors";
import { radius } from "./radius";
import { spacing } from "./spacing";
import { typography } from "./typography";

export { darkColors, lightColors, radius, spacing, typography };

export const theme = {
  colors: lightColors,
  spacing,
  radius,
  typography
} as const;

export type AppTheme = typeof theme;