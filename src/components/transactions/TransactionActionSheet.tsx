import { Modal, Pressable, StyleSheet, View } from "react-native";
import { X, Pencil, Trash2 } from "lucide-react-native";
import { AppText } from "@/components/common/AppText";
import { useTheme } from "@/hooks/useTheme";

type Props = {
  visible: boolean;
  onClose: () => void;
  onEdit: () => void;
  onDelete: () => void;
};

export function TransactionActionSheet({ visible, onClose, onEdit, onDelete }: Props) {
  const { colors } = useTheme();

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.overlay} onPress={onClose}>
        <Pressable
          style={[styles.sheet, { backgroundColor: colors.surface }]}
          onPress={(event) => event.stopPropagation()}
        >
          <View style={[styles.handle, { backgroundColor: colors.border }]} />
          <View style={styles.header}>
            <AppText size={16} variant="semibold">Transaction actions</AppText>
            <Pressable onPress={onClose} hitSlop={10} accessibilityLabel="Close actions">
              <X size={20} color={colors.textSecondary} />
            </Pressable>
          </View>
          <Pressable style={styles.action} onPress={onEdit}>
            <Pencil size={19} color={colors.primary} />
            <AppText size={14} variant="medium">Edit transaction</AppText>
          </Pressable>
          <View style={[styles.divider, { backgroundColor: colors.border }]} />
          <Pressable style={styles.action} onPress={onDelete}>
            <Trash2 size={19} color={colors.expense} />
            <AppText size={14} variant="medium" color={colors.expense}>Delete transaction</AppText>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(0,0,0,0.45)"
  },
  sheet: {
    paddingHorizontal: 22,
    paddingTop: 12,
    paddingBottom: 30,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24
  },
  handle: {
    width: 38,
    height: 4,
    borderRadius: 4,
    alignSelf: "center",
    marginBottom: 18
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12
  },
  action: {
    minHeight: 54,
    flexDirection: "row",
    alignItems: "center",
    gap: 14
  },
  divider: {
    height: StyleSheet.hairlineWidth
  }
});
