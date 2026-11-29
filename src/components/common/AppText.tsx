import { Text, type TextProps, type TextStyle } from "react-native";
import { useTheme } from "@/hooks/useTheme";

type AppTextProps = TextProps & {
  variant?: "regular" | "medium" | "semibold" | "bold";
  color?: string;
  size?: number;
  children: React.ReactNode;
  style?: TextStyle | TextStyle[];
};

export function AppText({
  variant = "regular",
  color,
  size = 14,
  children,
  style,
  ...props
}: AppTextProps) {
  const { colors } = useTheme();

  const fontWeight = {
    regular: "400",
    medium: "500",
    semibold: "600",
    bold: "700"
  }[variant] as TextStyle["fontWeight"];

  return (
    <Text
      {...props}
      style={[
        {
          color: color ?? colors.text,
          fontSize: size,
          fontWeight,
          includeFontPadding: false
        },
        style
      ]}
    >
      {children}
    </Text>
  );
}