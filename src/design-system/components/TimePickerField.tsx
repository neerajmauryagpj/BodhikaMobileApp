import { createElement, useState, type CSSProperties } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import DateTimePicker, {
  DateTimePickerAndroid,
} from '@react-native-community/datetimepicker';
import { Clock3 } from 'lucide-react-native';
import { colors, radii, spacing } from '@/design-system/tokens';

interface TimePickerFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
}

export function TimePickerField({
  label,
  value,
  onChange,
  error,
}: TimePickerFieldProps) {
  const [iosVisible, setIosVisible] = useState(false);
  const [pendingTime, setPendingTime] = useState(() => timeToDate(value));

  const openPicker = () => {
    const selectedTime = timeToDate(value);
    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({
        value: selectedTime,
        mode: 'time',
        is24Hour: false,
        onChange: (event, time) => {
          if (event.type === 'set' && time) onChange(formatTime(time));
        },
      });
      return;
    }

    if (Platform.OS === 'ios') {
      setPendingTime(selectedTime);
      setIosVisible(true);
    }
  };

  if (Platform.OS === 'web') {
    const inputStyle: CSSProperties = {
      boxSizing: 'border-box',
      width: '100%',
      height: 48,
      padding: '0 12px',
      border: `1px solid ${error ? colors.error : colors.border}`,
      borderRadius: radii.md,
      backgroundColor: colors.white,
      color: colors.textPrimary,
      fontSize: 14,
      fontFamily: 'inherit',
    };

    return (
      <View style={styles.field}>
        <Text style={styles.label}>{label}</Text>
        {createElement('input', {
          'aria-label': label,
          'aria-invalid': Boolean(error),
          onChange: (event) => onChange(event.currentTarget.value),
          required: true,
          style: inputStyle,
          type: 'time',
          value,
        })}
        {value ? (
          <Text style={styles.webTimeLabel}>{formatDisplayTime(value)}</Text>
        ) : null}
        {error ? <Text style={styles.error}>{error}</Text> : null}
      </View>
    );
  }

  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <Pressable
        accessibilityHint="Opens the time picker."
        accessibilityLabel={`${label}, ${value ? formatDisplayTime(value) : 'not selected'}. Select time.`}
        accessibilityRole="button"
        accessibilityState={{ expanded: iosVisible }}
        onPress={openPicker}
        style={[styles.trigger, error ? styles.triggerError : null]}
      >
        <Text style={value ? styles.value : styles.placeholder}>
          {value ? formatDisplayTime(value) : 'Select time'}
        </Text>
        <Clock3 color={colors.textSecondary} size={19} />
      </Pressable>
      {error ? <Text style={styles.error}>{error}</Text> : null}

      {Platform.OS === 'ios' && iosVisible ? (
        <Modal
          animationType="slide"
          onRequestClose={() => setIosVisible(false)}
          transparent
          visible
        >
          <View style={styles.overlay}>
            <Pressable
              accessibilityLabel="Close time picker"
              accessibilityRole="button"
              onPress={() => setIosVisible(false)}
              style={StyleSheet.absoluteFill}
            />
            <View style={styles.sheet}>
              <View style={styles.sheetHeader}>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => setIosVisible(false)}
                >
                  <Text style={styles.action}>Cancel</Text>
                </Pressable>
                <Text style={styles.sheetTitle}>{label}</Text>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => {
                    onChange(formatTime(pendingTime));
                    setIosVisible(false);
                  }}
                >
                  <Text style={styles.action}>Done</Text>
                </Pressable>
              </View>
              <DateTimePicker
                display="spinner"
                is24Hour={false}
                locale="en-US"
                mode="time"
                onChange={(_, time) => {
                  if (time) setPendingTime(time);
                }}
                value={pendingTime}
              />
            </View>
          </View>
        </Modal>
      ) : null}
    </View>
  );
}

function timeToDate(value: string) {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value);
  const date = new Date();
  date.setHours(match ? Number(match[1]) : 8, match ? Number(match[2]) : 0, 0, 0);
  return date;
}

function formatTime(date: Date) {
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

function formatDisplayTime(value: string) {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value);
  if (!match) return value;
  const hour = Number(match[1]);
  return `${hour % 12 || 12}:${match[2]} ${hour >= 12 ? 'PM' : 'AM'}`;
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
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    backgroundColor: colors.white,
  },
  triggerError: {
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
  webTimeLabel: {
    color: colors.textSecondary,
    fontSize: 11,
    fontWeight: '600',
  },
  error: {
    color: colors.error,
    fontSize: 11,
    lineHeight: 16,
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
