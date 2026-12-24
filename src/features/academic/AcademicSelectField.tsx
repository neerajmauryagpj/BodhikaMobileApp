import { useState } from 'react';
import { Check, ChevronDown } from 'lucide-react-native';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { colors, radii, spacing } from '@/design-system/tokens';

export interface AcademicSelectOption {
  value: string;
  label: string;
}

interface AcademicSelectFieldProps {
  label: string;
  value: string;
  options: AcademicSelectOption[];
  placeholder: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}

export function AcademicSelectField({
  label,
  value,
  options,
  placeholder,
  onChange,
  disabled = false,
}: AcademicSelectFieldProps) {
  const [visible, setVisible] = useState(false);
  const selectedOption = options.find((option) => option.value === value);

  return (
    <>
      <View style={styles.field}>
        <Text style={styles.label}>{label}</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${label}: ${selectedOption?.label ?? placeholder}`}
          accessibilityState={{ disabled, expanded: visible }}
          disabled={disabled}
          onPress={() => setVisible(true)}
          style={({ pressed }) => [
            styles.trigger,
            disabled ? styles.disabled : null,
            pressed && !disabled ? styles.triggerPressed : null,
          ]}
        >
          <Text
            numberOfLines={1}
            style={[
              styles.value,
              selectedOption ? null : styles.placeholder,
            ]}
          >
            {selectedOption?.label ?? placeholder}
          </Text>
          <ChevronDown color={colors.textSecondary} size={19} />
        </Pressable>
      </View>

      <Modal
        animationType="slide"
        onRequestClose={() => setVisible(false)}
        transparent
        visible={visible}
      >
        <View style={styles.modalRoot}>
          <Pressable
            accessibilityLabel="Close options"
            accessibilityRole="button"
            onPress={() => setVisible(false)}
            style={styles.backdrop}
          />
          <View style={styles.sheet}>
            <View style={styles.sheetHandle} />
            <Text style={styles.sheetTitle}>{label}</Text>
            <ScrollView
              contentContainerStyle={styles.options}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              {options.map((option) => {
                const isSelected = option.value === value;

                return (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ selected: isSelected }}
                    key={option.value}
                    onPress={() => {
                      onChange(option.value);
                      setVisible(false);
                    }}
                    style={({ pressed }) => [
                      styles.option,
                      isSelected ? styles.selectedOption : null,
                      pressed ? styles.optionPressed : null,
                    ]}
                  >
                    <Text
                      style={[
                        styles.optionText,
                        isSelected ? styles.selectedOptionText : null,
                      ]}
                    >
                      {option.label}
                    </Text>
                    {isSelected ? (
                      <Check color={colors.royalBlue} size={19} />
                    ) : null}
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  field: {
    gap: spacing.xs,
  },
  label: {
    color: colors.textPrimary,
    fontSize: 13,
    fontWeight: '700',
  },
  trigger: {
    minHeight: 50,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    backgroundColor: colors.white,
  },
  triggerPressed: {
    borderColor: colors.royalBlue,
    backgroundColor: colors.blueTint,
  },
  disabled: {
    opacity: 0.55,
  },
  value: {
    flex: 1,
    color: colors.textPrimary,
    fontSize: 14,
    fontWeight: '600',
  },
  placeholder: {
    color: colors.textSecondary,
    fontWeight: '400',
  },
  modalRoot: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(11, 24, 48, 0.48)',
  },
  sheet: {
    maxHeight: '75%',
    paddingTop: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xxl,
    borderTopLeftRadius: radii.lg,
    borderTopRightRadius: radii.lg,
    backgroundColor: colors.white,
  },
  sheetHandle: {
    width: 42,
    height: 4,
    alignSelf: 'center',
    marginBottom: spacing.md,
    borderRadius: radii.pill,
    backgroundColor: colors.border,
  },
  sheetTitle: {
    marginBottom: spacing.sm,
    color: colors.textPrimary,
    fontSize: 18,
    fontWeight: '700',
  },
  options: {
    gap: spacing.xs,
    paddingBottom: spacing.md,
  },
  option: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radii.md,
  },
  selectedOption: {
    backgroundColor: colors.blueTint,
  },
  optionPressed: {
    backgroundColor: colors.blueTint,
  },
  optionText: {
    flex: 1,
    color: colors.textPrimary,
    fontSize: 14,
  },
  selectedOptionText: {
    color: colors.royalBlue,
    fontWeight: '700',
  },
});
