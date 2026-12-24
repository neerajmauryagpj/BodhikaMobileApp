import { useState } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react-native';
import { colors, radii, spacing } from '@/design-system/tokens';

interface DatePickerFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  allowClear?: boolean;
}

const weekDays = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

export function DatePickerField({
  label,
  value,
  onChange,
  error,
  allowClear = false,
}: DatePickerFieldProps) {
  const [visible, setVisible] = useState(false);
  const [month, setMonth] = useState(() => startOfMonth(parseDate(value)));
  const selectedDate = parseDate(value);
  const firstWeekday = new Date(month.getFullYear(), month.getMonth(), 1).getDay();
  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const calendarDays: Array<number | null> = [
    ...Array.from({ length: firstWeekday }, () => null),
    ...Array.from({ length: daysInMonth }, (_, index) => index + 1),
  ];

  const openPicker = () => {
    setMonth(startOfMonth(parseDate(value)));
    setVisible(true);
  };

  const selectDate = (day: number) => {
    onChange(formatDate(new Date(month.getFullYear(), month.getMonth(), day)));
    setVisible(false);
  };

  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <Pressable
        accessibilityLabel={`${label}, ${value ? formatDisplayDate(selectedDate) : 'not selected'}. Select date.`}
        accessibilityRole="button"
        accessibilityState={{ expanded: visible }}
        onPress={openPicker}
        style={[styles.input, error ? styles.inputError : null]}
      >
        <Text style={value ? styles.value : styles.placeholder}>
          {value ? formatDisplayDate(selectedDate) : 'Select date'}
        </Text>
        <CalendarDays color={colors.textSecondary} size={19} />
      </Pressable>
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <Modal
        animationType="slide"
        onRequestClose={() => setVisible(false)}
        transparent
        visible={visible}
      >
        <View style={styles.overlay}>
          <Pressable
            accessibilityLabel="Close date picker"
            accessibilityRole="button"
            onPress={() => setVisible(false)}
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.sheet}>
            <View style={styles.heading}>
              <Text style={styles.title}>{label}</Text>
              <Pressable accessibilityRole="button" onPress={() => setVisible(false)}>
                <Text style={styles.action}>Close</Text>
              </Pressable>
            </View>
            <View style={styles.monthHeader}>
              <Pressable
                accessibilityLabel="Previous month"
                accessibilityRole="button"
                onPress={() => setMonth((current) => new Date(current.getFullYear(), current.getMonth() - 1, 1))}
                style={styles.monthButton}
              >
                <ChevronLeft color={colors.textPrimary} size={20} />
              </Pressable>
              <Text style={styles.monthLabel}>
                {month.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}
              </Text>
              <Pressable
                accessibilityLabel="Next month"
                accessibilityRole="button"
                onPress={() => setMonth((current) => new Date(current.getFullYear(), current.getMonth() + 1, 1))}
                style={styles.monthButton}
              >
                <ChevronRight color={colors.textPrimary} size={20} />
              </Pressable>
            </View>
            <View style={styles.calendarGrid}>
              {weekDays.map((day, index) => (
                <Text key={`${day}-${index}`} style={styles.weekDay}>
                  {day}
                </Text>
              ))}
              {calendarDays.map((day, index) => {
                if (day === null) return <View key={`empty-${index}`} style={styles.dayCell} />;
                const isSelected =
                  selectedDate.getFullYear() === month.getFullYear()
                  && selectedDate.getMonth() === month.getMonth()
                  && selectedDate.getDate() === day
                  && Boolean(value);
                return (
                  <Pressable
                    key={day}
                    accessibilityLabel={new Date(month.getFullYear(), month.getMonth(), day).toDateString()}
                    accessibilityRole="button"
                    accessibilityState={{ selected: isSelected }}
                    onPress={() => selectDate(day)}
                    style={[styles.dayCell, isSelected ? styles.selectedDay : null]}
                  >
                    <Text style={[styles.dayText, isSelected ? styles.selectedDayText : null]}>
                      {day}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            {allowClear && value ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  onChange('');
                  setVisible(false);
                }}
                style={styles.clearButton}
              >
                <Text style={styles.action}>Clear date</Text>
              </Pressable>
            ) : null}
          </View>
        </View>
      </Modal>
    </View>
  );
}

function parseDate(value: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return new Date();
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return formatDate(date) === value ? date : new Date();
}

function startOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function formatDate(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function formatDisplayDate(date: Date): string {
  return date.toLocaleDateString(undefined, {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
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
  input: {
    minHeight: 46,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    backgroundColor: colors.white,
  },
  inputError: {
    borderColor: colors.error,
  },
  value: {
    color: colors.textPrimary,
    fontSize: 14,
  },
  placeholder: {
    color: colors.placeholder,
    fontSize: 14,
  },
  error: {
    color: colors.error,
    fontSize: 11,
  },
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(9,24,44,0.45)',
  },
  sheet: {
    gap: spacing.md,
    padding: spacing.lg,
    paddingBottom: spacing.xl,
    borderTopLeftRadius: radii.lg,
    borderTopRightRadius: radii.lg,
    backgroundColor: colors.background,
  },
  heading: {
    minHeight: 32,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    color: colors.textPrimary,
    fontSize: 18,
    fontWeight: '700',
  },
  action: {
    color: colors.royalBlue,
    fontSize: 14,
    fontWeight: '700',
  },
  monthHeader: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  monthButton: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthLabel: {
    color: colors.textPrimary,
    fontSize: 15,
    fontWeight: '700',
  },
  calendarGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  weekDay: {
    width: '14.2857%',
    height: 36,
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
    lineHeight: 36,
    textAlign: 'center',
  },
  dayCell: {
    width: '14.2857%',
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayText: {
    color: colors.textPrimary,
    fontSize: 14,
  },
  selectedDay: {
    borderRadius: radii.pill,
    backgroundColor: colors.royalBlue,
  },
  selectedDayText: {
    color: colors.white,
    fontWeight: '700',
  },
  clearButton: {
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
