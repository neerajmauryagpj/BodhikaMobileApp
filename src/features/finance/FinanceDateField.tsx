import { createElement, useState, type CSSProperties } from 'react';
import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import DateTimePicker from '@react-native-community/datetimepicker';
import { CalendarDays } from 'lucide-react-native';
import {
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { colors, radii, spacing } from '@/design-system/tokens';

export function FinanceDateField({
  label,
  value,
  onChange,
  monthOnly = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  monthOnly?: boolean;
}) {
  const [iosVisible, setIosVisible] = useState(false);
  const [pendingDate, setPendingDate] = useState(() => parseDate(value));

  if (Platform.OS === 'web') {
    const inputStyle: CSSProperties = {
      boxSizing: 'border-box',
      width: '100%',
      height: 42,
      padding: '0 12px',
      border: `1px solid ${colors.border}`,
      borderRadius: radii.sm,
      backgroundColor: colors.white,
      color: colors.textPrimary,
      fontSize: 13,
      fontFamily: 'inherit',
    };

    return (
      <View style={styles.field}>
        <Text style={styles.label}>{label}</Text>
        {createElement('input', {
          'aria-label': label,
          onChange: (event) => onChange(event.currentTarget.value),
          style: inputStyle,
          type: monthOnly ? 'month' : 'date',
          value,
        })}
      </View>
    );
  }

  function openPicker() {
    const selectedDate = parseDate(value);
    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({
        value: selectedDate,
        mode: 'date',
        onChange: (event, date) => {
          if (event.type === 'set' && date) onChange(formatDate(date, monthOnly));
        },
      });
      return;
    }

    setPendingDate(selectedDate);
    setIosVisible(true);
  }

  return (
    <>
      <View style={styles.field}>
        <Text style={styles.label}>{label}</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${label}: ${value || 'not selected'}. Select date.`}
          accessibilityState={{ expanded: iosVisible }}
          onPress={openPicker}
          style={styles.trigger}
        >
          <Text style={value ? styles.value : styles.placeholder}>
            {value || (monthOnly ? 'Select month' : 'Select date')}
          </Text>
          <CalendarDays color={colors.textSecondary} size={19} />
        </Pressable>
      </View>
      {Platform.OS === 'ios' && iosVisible ? (
        <Modal
          animationType="slide"
          onRequestClose={() => setIosVisible(false)}
          transparent
          visible
        >
          <View style={styles.overlay}>
            <Pressable
              accessibilityLabel="Close date picker"
              accessibilityRole="button"
              onPress={() => setIosVisible(false)}
              style={StyleSheet.absoluteFill}
            />
            <View style={styles.sheet}>
              <View style={styles.sheetHeader}>
                <Pressable accessibilityRole="button" onPress={() => setIosVisible(false)}>
                  <Text style={styles.action}>Cancel</Text>
                </Pressable>
                <Text style={styles.sheetTitle}>{label}</Text>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => {
                    onChange(formatDate(pendingDate, monthOnly));
                    setIosVisible(false);
                  }}
                >
                  <Text style={styles.action}>Done</Text>
                </Pressable>
              </View>
              <DateTimePicker
                display="spinner"
                mode="date"
                onChange={(_, date) => {
                  if (date) setPendingDate(date);
                }}
                value={pendingDate}
              />
            </View>
          </View>
        </Modal>
      ) : null}
    </>
  );
}

function parseDate(value: string) {
  if (/^\d{4}-\d{2}(-\d{2})?$/.test(value)) {
    const [year, month, day = '1'] = value.split('-');
    return new Date(Number(year), Number(month) - 1, Number(day));
  }
  return new Date();
}

function formatDate(date: Date, monthOnly: boolean) {
  const year = String(date.getFullYear());
  const month = String(date.getMonth() + 1).padStart(2, '0');
  if (monthOnly) return `${year}-${month}`;
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

const styles = StyleSheet.create({
  field: {
    gap: spacing.xs,
  },
  label: {
    color: colors.textPrimary,
    fontSize: 12,
    fontWeight: '600',
  },
  trigger: {
    minHeight: 42,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.sm,
    backgroundColor: colors.white,
  },
  value: {
    color: colors.textPrimary,
    fontSize: 13,
  },
  placeholder: {
    color: colors.placeholder,
    fontSize: 13,
  },
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
  },
  sheet: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.xl,
    borderTopLeftRadius: radii.lg,
    borderTopRightRadius: radii.lg,
    backgroundColor: colors.white,
  },
  sheetHeader: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sheetTitle: {
    color: colors.textPrimary,
    fontSize: 14,
    fontWeight: '700',
  },
  action: {
    color: colors.royalBlue,
    fontSize: 13,
    fontWeight: '700',
  },
});
