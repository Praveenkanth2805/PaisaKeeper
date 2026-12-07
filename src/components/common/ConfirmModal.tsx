import { useEffect, useRef, useState } from "react";
import {
  Animated,
  Modal,
  Pressable,
  StyleSheet,
  View
} from "react-native";
import {
  AlertTriangle,
  CircleAlert,
  CircleCheck,
  Trash2
} from "lucide-react-native";
import { useTheme } from "@/hooks/useTheme";
import { AppText } from "./AppText";
import { AppButton } from "./AppButton";
import { radius, spacing } from "@/theme";

type ConfirmModalProps = {
  visible: boolean;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  showCancel?: boolean;
  confirmButtonVariant?: "primary" | "secondary" | "outline" | "danger";
  variant?: "danger" | "warning" | "success" | "error";
  icon?: "trash" | "warning" | "success" | "error";
  loading?: boolean;
  onConfirm: () => void | Promise<void>;
  onCancel: () => void;
};

export function ConfirmModal({
  visible,
  title,
  message,
  confirmText = "Delete",
  cancelText = "Cancel",
  showCancel = true,
  confirmButtonVariant = "danger",
  variant = "danger",
  icon = "trash",
  loading = false,
  onConfirm,
  onCancel
}: ConfirmModalProps) {
  const { colors } = useTheme();
  const [busy, setBusy] = useState(false);
  const scale = useRef(new Animated.Value(0.9)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      setBusy(false);
      Animated.parallel([
        Animated.spring(scale, {
          toValue: 1,
          useNativeDriver: true,
          speed: 20,
          bounciness: 5
        }),
        Animated.timing(opacity, {
          toValue: 1,
          duration: 180,
          useNativeDriver: true
        })
      ]).start();
    } else {
      scale.setValue(0.9);
      opacity.setValue(0);
      setBusy(false);
    }
  }, [visible, scale, opacity]);

  const handleConfirm = async () => {
    if (busy || loading) return;

    setBusy(true);

    try {
      await onConfirm();
    } finally {
      setBusy(false);
    }
  };

  const isLoading = busy || loading;

  const Icon =
    icon === "warning"
      ? AlertTriangle
      : icon === "success"
        ? CircleCheck
        : icon === "error"
          ? CircleAlert
          : Trash2;

  const iconColor =
    variant === "danger" || variant === "error"
      ? colors.expense
      : colors.primary;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={() => {
        if (!isLoading) onCancel();
      }}
    >
      <View style={styles.overlay}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={() => {
            if (!isLoading) onCancel();
          }}
        />

        <Animated.View
          style={[
            styles.container,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              opacity,
              transform: [{ scale }]
            }
          ]}
        >
          <View
            style={[
              styles.iconContainer,
              { backgroundColor: colors.primarySoft }
            ]}
          >
            <Icon size={26} color={iconColor} />
          </View>

          <AppText size={18} variant="bold" style={styles.title}>
            {title}
          </AppText>

          <AppText
            size={13}
            color={colors.textSecondary}
            style={styles.message}
          >
            {message}
          </AppText>

          <View style={styles.actions}>
            {showCancel ? (
              <View style={styles.actionButton}>
                <AppButton
                  title={cancelText}
                  variant="outline"
                  disabled={isLoading}
                  onPress={onCancel}
                />
              </View>
            ) : null}

            <View
              style={
                showCancel
                  ? styles.actionButton
                  : styles.singleActionButton
              }
            >
              <AppButton
                title={confirmText}
                variant={confirmButtonVariant}
                loading={isLoading}
                disabled={isLoading}
                onPress={handleConfirm}
              />
            </View>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.48)",
    justifyContent: "center",
    alignItems: "center",
    padding: spacing.lg
  },
  container: {
    width: "100%",
    maxWidth: 380,
    borderRadius: radius.xl,
    borderWidth: 1,
    padding: spacing.xl,
    alignItems: "center"
  },
  iconContainer: {
    width: 58,
    height: 58,
    borderRadius: 29,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.md
  },
  title: {
    textAlign: "center",
    marginBottom: spacing.sm
  },
  message: {
    textAlign: "center",
    lineHeight: 20,
    marginBottom: spacing.xl
  },
  actions: {
    flexDirection: "row",
    gap: spacing.sm,
    width: "100%"
  },
  actionButton: {
    flex: 1
  },
  singleActionButton: {
    width: "100%"
  }
});