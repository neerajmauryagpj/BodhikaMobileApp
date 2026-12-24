import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { ChevronDown } from 'lucide-react-native';
import { schoolSetupApi } from '@/core/api/school-setup-api';
import { colors, radii, spacing } from '@/design-system/tokens';

interface SchoolSetupClassPickerProps {
  label: string;
  value: number | null;
  onChange: (value: number | null, label: string | null) => void;
  selectedLabel?: string | null;
  error?: string;
  allowClear?: boolean;
}

export function SchoolSetupClassPicker({
  label,
  value,
  onChange,
  selectedLabel,
  error,
  allowClear = false,
}: SchoolSetupClassPickerProps) {
  const [visible, setVisible] = useState(false);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const selectedClass = useQuery({
    queryKey: ['school-setup', 'classes', value],
    queryFn: () => {
      if (value === null) throw new Error('A class selection is required.');
      return schoolSetupApi.get('classes', value);
    },
    enabled: value !== null && !selectedLabel,
  });
  const classResults = useQuery({
    queryKey: ['school-setup', 'classes', 'picker', search, page],
    queryFn: () =>
      schoolSetupApi.list('classes', {
        search: search || undefined,
        page,
        per_page: 15,
      }),
    enabled: visible,
  });
  const selectedName =
    selectedLabel ??
    (selectedClass.data && 'name' in selectedClass.data
      ? selectedClass.data.name
      : null);

  return (
    <>
      <View style={styles.field}>
        <Text style={styles.label}>{label}</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: visible }}
          onPress={() => setVisible(true)}
          style={[styles.selector, error ? styles.selectorError : null]}
        >
          <Text style={value ? styles.selectedText : styles.placeholder}>
            {value ? selectedName ?? `Class ${value}` : 'Select a class'}
          </Text>
          <ChevronDown color={colors.textSecondary} size={18} />
        </Pressable>
        {error ? <Text style={styles.errorText}>{error}</Text> : null}
      </View>

      <Modal
        animationType="slide"
        onRequestClose={() => setVisible(false)}
        transparent
        visible={visible}
      >
        <View style={styles.modalOverlay}>
          <Pressable
            accessibilityLabel="Close class options"
            accessibilityRole="button"
            onPress={() => setVisible(false)}
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.sheet}>
            <View style={styles.sheetHeading}>
              <Text style={styles.sheetTitle}>Select a class</Text>
              <Pressable
                accessibilityRole="button"
                onPress={() => setVisible(false)}
              >
                <Text style={styles.closeText}>Close</Text>
              </Pressable>
            </View>
            <TextInput
              accessibilityLabel="Search classes"
              onChangeText={(text) => {
                setSearch(text);
                setPage(1);
              }}
              placeholder="Search classes"
              placeholderTextColor={colors.placeholder}
              style={styles.searchInput}
              value={search}
            />
            {allowClear && value !== null ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  onChange(null, null);
                  setVisible(false);
                }}
                style={styles.clearButton}
              >
                <Text style={styles.clearText}>Show all classes</Text>
              </Pressable>
            ) : null}
            {classResults.isLoading ? (
              <View style={styles.state}>
                <ActivityIndicator color={colors.royalBlue} />
                <Text style={styles.stateText}>Loading classes…</Text>
              </View>
            ) : classResults.isError ? (
              <View style={styles.state}>
                <Text style={styles.stateError}>
                  Could not load classes. Check your connection and try again.
                </Text>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => void classResults.refetch()}
                  style={styles.retryButton}
                >
                  <Text style={styles.retryText}>Try again</Text>
                </Pressable>
              </View>
            ) : classResults.data?.data.length ? (
              <ScrollView
                contentContainerStyle={styles.classList}
                keyboardShouldPersistTaps="handled"
              >
                {classResults.data.data.map((record) => (
                  <Pressable
                    key={record.id}
                    accessibilityRole="button"
                    onPress={() => {
                      onChange(record.id, record.name);
                      setVisible(false);
                    }}
                    style={styles.classOption}
                  >
                    <Text style={styles.className}>{record.name}</Text>
                    <Text style={styles.classMeta}>
                      {record.numeric_name ?? '—'}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
            ) : (
              <View style={styles.state}>
                <Text style={styles.stateText}>
                  {search ? 'No matching classes found.' : 'No classes found.'}
                </Text>
              </View>
            )}
            {classResults.data && classResults.data.meta.last_page > 1 ? (
              <View style={styles.pager}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{
                    disabled: classResults.data.meta.current_page <= 1,
                  }}
                  disabled={classResults.data.meta.current_page <= 1}
                  onPress={() => setPage((current) => Math.max(1, current - 1))}
                  style={styles.pageButton}
                >
                  <Text style={styles.pageButtonText}>Previous</Text>
                </Pressable>
                <Text style={styles.pageText}>
                  {classResults.data.meta.current_page} /{' '}
                  {classResults.data.meta.last_page}
                </Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{
                    disabled:
                      classResults.data.meta.current_page >=
                      classResults.data.meta.last_page,
                  }}
                  disabled={
                    classResults.data.meta.current_page >=
                    classResults.data.meta.last_page
                  }
                  onPress={() =>
                    setPage((current) =>
                      Math.min(classResults.data?.meta.last_page ?? current, current + 1),
                    )
                  }
                  style={styles.pageButton}
                >
                  <Text style={styles.pageButtonText}>Next</Text>
                </Pressable>
              </View>
            ) : null}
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
    fontSize: 12,
    fontWeight: '600',
  },
  selector: {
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
  selectorError: {
    borderColor: colors.error,
  },
  selectedText: {
    color: colors.textPrimary,
    fontSize: 14,
  },
  placeholder: {
    color: colors.placeholder,
    fontSize: 14,
  },
  errorText: {
    color: colors.error,
    fontSize: 11,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(9,24,44,0.45)',
  },
  sheet: {
    maxHeight: '82%',
    gap: spacing.md,
    padding: spacing.lg,
    paddingBottom: spacing.xl,
    borderTopLeftRadius: radii.lg,
    borderTopRightRadius: radii.lg,
    backgroundColor: colors.background,
  },
  sheetHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sheetTitle: {
    color: colors.textPrimary,
    fontSize: 18,
    fontWeight: '700',
  },
  closeText: {
    color: colors.royalBlue,
    fontWeight: '700',
  },
  searchInput: {
    minHeight: 46,
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    backgroundColor: colors.white,
    color: colors.textPrimary,
  },
  clearButton: {
    alignSelf: 'flex-start',
    paddingVertical: spacing.xs,
  },
  clearText: {
    color: colors.royalBlue,
    fontSize: 12,
    fontWeight: '700',
  },
  classList: {
    gap: spacing.xs,
  },
  classOption: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    borderRadius: radii.md,
    backgroundColor: colors.white,
  },
  className: {
    color: colors.textPrimary,
    fontSize: 14,
    fontWeight: '600',
  },
  classMeta: {
    color: colors.textSecondary,
    fontSize: 12,
  },
  state: {
    minHeight: 120,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  stateText: {
    color: colors.textSecondary,
    fontSize: 13,
    textAlign: 'center',
  },
  stateError: {
    color: colors.error,
    fontSize: 13,
    textAlign: 'center',
  },
  retryButton: {
    minHeight: 38,
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    borderRadius: radii.md,
    backgroundColor: colors.blueTint,
  },
  retryText: {
    color: colors.royalBlue,
    fontWeight: '700',
  },
  pager: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  pageButton: {
    minHeight: 40,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderRadius: radii.md,
    backgroundColor: colors.blueTint,
  },
  pageButtonText: {
    color: colors.royalBlue,
    fontSize: 12,
    fontWeight: '700',
  },
  pageText: {
    color: colors.textSecondary,
    fontSize: 12,
  },
});
