import { UserRound } from "lucide-react-native";
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from "react-native";
import { useTheme } from "@/hooks/useTheme";

type Props = {
  accountEmail: string | null;
  isLoading: boolean;
  isBusy: boolean;
  onConnect: () => void;
  onDisconnect: () => void;
};

export function GoogleAccountCard({
  accountEmail,
  isLoading,
  isBusy,
  onConnect,
  onDisconnect
}: Props) {
  const { colors } = useTheme();
  const styles = createStyles(colors);

  return (
    <View style={styles.row}>
      <View style={styles.icon}>
        <UserRound size={21} color={colors.primary} />
      </View>

      <View style={styles.details}>
        <Text style={styles.title}>Google account</Text>
        <Text style={styles.status}>
          {isLoading ? "Checking connection..." : accountEmail ?? "Not connected"}
        </Text>
      </View>

      {isLoading ? (
        <ActivityIndicator color={colors.primary} />
      ) : (
        <TouchableOpacity
          style={styles.button}
          onPress={accountEmail ? onDisconnect : onConnect}
          disabled={isBusy}
          accessibilityRole="button"
        >
          <Text style={styles.buttonText}>
            {accountEmail ? "Disconnect" : "Connect"}
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

function createStyles(colors: ReturnType<typeof useTheme>["colors"]) {
  return StyleSheet.create({
    row: {
      flexDirection: "row",
      alignItems: "center",
      gap: 11,
      paddingVertical: 8
    },
    icon: {
      width: 42,
      height: 42,
      borderRadius: 12,
      backgroundColor: colors.primarySoft,
      alignItems: "center",
      justifyContent: "center"
    },
    details: {
      flex: 1,
      gap: 4
    },
    title: {
      color: colors.text,
      fontSize: 13,
      fontWeight: "700"
    },
    status: {
      color: colors.textMuted,
      fontSize: 12
    },
    button: {
      borderWidth: 1,
      borderColor: colors.primary,
      borderRadius: 9,
      paddingHorizontal: 13,
      paddingVertical: 8
    },
    buttonText: {
      color: colors.primary,
      fontSize: 12,
      fontWeight: "700"
    }
  });
}