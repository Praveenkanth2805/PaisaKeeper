
import { ScreenBackButton } from "@/components/common/ScreenBackButton";
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useTheme } from "@/hooks/useTheme";
import { type ThemeMode } from "@/store/theme.store";
import { lightColors } from "@/theme/colors";

const themeOptions: { label: string; value: ThemeMode; description: string }[] = [
  { label: "Light", value: "light", description: "Use the light appearance" },
  { label: "Dark", value: "dark", description: "Use the dark appearance" },
  { label: "System", value: "system", description: "Follow your device settings" }
];

type ThemeColors = { [K in keyof typeof lightColors]: string };

export default function SettingsScreen() {
  const { mode, colors, setMode } = useTheme();
  const styles = createStyles(colors);

  return (
    <SafeAreaView style={styles.screen} edges={["top", "bottom"]}>
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        <ScreenBackButton />
        <Text style={styles.title}>Settings</Text>
        <Text style={styles.subtitle}>Make PaisaKeeper work the way you like.</Text>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Appearance</Text>
          {themeOptions.map((option) => {
            const selected = mode === option.value;
            return (
              <TouchableOpacity
                key={option.value}
                style={[styles.option, selected && styles.selectedOption]}
                onPress={() => setMode(option.value)}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
              >
                <View style={styles.optionText}>
                  <Text style={styles.optionTitle}>{option.label}</Text>
                  <Text style={styles.optionDescription}>{option.description}</Text>
                </View>
                <View style={[styles.radio, selected && styles.radioSelected]}>
                  {selected && <View style={styles.radioDot} />}
                </View>
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>About PaisaKeeper</Text>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>App name</Text>
            <Text style={styles.infoValue}>PaisaKeeper</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Version</Text>
            <Text style={styles.infoValue}>1.0.0</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Storage</Text>
            <Text style={styles.infoValue}>On this device</Text>
          </View>
          <Text style={styles.privacy}>
            Your financial records are stored locally on this device. Cloud sync is not enabled yet.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    container: { padding: 20, paddingBottom: 32, flexGrow: 1 },
    title: { fontSize: 28, fontWeight: "800", color: colors.text },
    subtitle: { color: colors.textSecondary, marginTop: 5, marginBottom: 20 },
    card: { backgroundColor: colors.surface, padding: 16, borderRadius: 18, marginBottom: 14, borderWidth: 1, borderColor: colors.border },
    sectionTitle: { fontSize: 18, fontWeight: "700", color: colors.text, marginBottom: 12 },
    option: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: colors.border, gap: 12 },
    selectedOption: { backgroundColor: colors.primarySoft, paddingHorizontal: 10, borderRadius: 12 },
    optionText: { flex: 1, minWidth: 0 },
    optionTitle: { color: colors.text, fontSize: 15, fontWeight: "700" },
    optionDescription: { color: colors.textSecondary, fontSize: 12, marginTop: 4 },
    radio: { width: 21, height: 21, borderRadius: 11, borderWidth: 2, borderColor: colors.textMuted, alignItems: "center", justifyContent: "center" },
    radioSelected: { borderColor: colors.primary },
    radioDot: { width: 11, height: 11, borderRadius: 6, backgroundColor: colors.primary },
    infoRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 12, paddingVertical: 11 },
    infoLabel: { color: colors.textSecondary },
    infoValue: { color: colors.text, fontWeight: "600" },
    privacy: { color: colors.textSecondary, fontSize: 12, lineHeight: 18, marginTop: 12 }
  });
}

