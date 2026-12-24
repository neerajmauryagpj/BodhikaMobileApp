import { useEffect, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Plus, Search } from 'lucide-react-native';
import { schoolSetupApi } from '@/core/api/school-setup-api';
import type {
  SchoolSetupRecord,
  SchoolSetupResource,
} from '@/core/api/school-setup-api';
import { useAuthStore } from '@/stores/auth-store';
import { AppButton } from '@/design-system/components/AppButton';
import { DatePickerField } from '@/design-system/components/DatePickerField';
import { cardSurface } from '@/design-system/card-style';
import { colors, radii, spacing } from '@/design-system/tokens';
import { SchoolSetupClassPicker } from '@/features/school-setup/SchoolSetupClassPicker';
import { SchoolSetupPageFrame } from '@/features/school-setup/SchoolSetupPageFrame';
import { schoolSetupErrorMessage } from '@/features/school-setup/school-setup-error';

const resourceTitles: Record<SchoolSetupResource, string> = {
  classes: 'Classes',
  sections: 'Sections',
  subjects: 'Subjects',
  shifts: 'Shifts',
  holidays: 'Holidays',
};

const singularTitles: Record<SchoolSetupResource, string> = {
  classes: 'Class',
  sections: 'Section',
  subjects: 'Subject',
  shifts: 'Shift',
  holidays: 'Holiday',
};

function isSchoolSetupResource(value: string | undefined): value is SchoolSetupResource {
  return value === 'classes'
    || value === 'sections'
    || value === 'subjects'
    || value === 'shifts'
    || value === 'holidays';
}

export default function SchoolSetupResourceRoute() {
  const { resource: resourceParam } = useLocalSearchParams<{ resource?: string }>();

  if (!isSchoolSetupResource(resourceParam)) {
    return (
      <SchoolSetupPageFrame title="School Setup">
        <View style={[cardSurface, styles.stateCard]}>
          <Text style={styles.stateTitle}>Module unavailable</Text>
          <Text style={styles.stateText}>
            Return to School Setup and select one of the available modules.
          </Text>
        </View>
      </SchoolSetupPageFrame>
    );
  }

  return <SchoolSetupResourceList resource={resourceParam} />;
}

function SchoolSetupResourceList({
  resource,
}: {
  resource: SchoolSetupResource;
}) {
  const [searchText, setSearchText] = useState('');
  const [search, setSearch] = useState('');
  const [classId, setClassId] = useState<number | null>(null);
  const [className, setClassName] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const canManage = useAuthStore((state) => state.user?.role === 'school-admin');

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchText.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchText]);

  useEffect(() => {
    setClassId(null);
    setClassName(null);
    setPage(1);
  }, [resource]);

  const dateRangeError = getDateRangeError(dateFrom, dateTo);
  const records = useQuery({
    queryKey: [
      'school-setup',
      resource,
      'list',
      search,
      classId,
      dateFrom,
      dateTo,
      page,
    ],
    queryFn: () =>
      schoolSetupApi.list(resource, {
        search: search || undefined,
        class_id: classId ?? undefined,
        date_from: resource === 'holidays' && !dateRangeError && isDateFilter(dateFrom)
          ? dateFrom
          : undefined,
        date_to: resource === 'holidays' && !dateRangeError && isDateFilter(dateTo)
          ? dateTo
          : undefined,
        page,
        per_page: 12,
      }),
  });

  const openForm = () =>
    router.push({
      pathname: '/school-setup/form',
      params: { resource },
    });

  return (
    <SchoolSetupPageFrame title={resourceTitles[resource]}>
      <View style={styles.headingRow}>
        <View style={styles.headingCopy}>
          <Text style={styles.headingTitle}>{resourceTitles[resource]}</Text>
          <Text style={styles.headingCaption}>
            {records.data
              ? `${records.data.meta.total} record${records.data.meta.total === 1 ? '' : 's'}`
              : 'School configuration records'}
          </Text>
        </View>
        {canManage ? (
          <Pressable
            accessibilityRole="button"
            onPress={openForm}
            style={styles.addButton}
          >
            <Plus color={colors.white} size={18} />
            <Text style={styles.addButtonText}>Add</Text>
          </Pressable>
        ) : null}
      </View>

      <View style={styles.searchBox}>
        <Search color={colors.textSecondary} size={18} />
        <TextInput
          accessibilityLabel={`Search ${resourceTitles[resource].toLowerCase()}`}
          onChangeText={setSearchText}
          placeholder={`Search ${resourceTitles[resource].toLowerCase()}`}
          placeholderTextColor={colors.placeholder}
          returnKeyType="search"
          style={styles.searchInput}
          value={searchText}
        />
      </View>

      {resource === 'sections' || resource === 'subjects' ? (
        <SchoolSetupClassPicker
          allowClear
          label="Filter by class"
          onChange={(value, label) => {
            setClassId(value);
            setClassName(label);
            setPage(1);
          }}
          selectedLabel={className}
          value={classId}
        />
      ) : null}
      {resource === 'holidays' ? (
        <View>
          <Text style={styles.filterLabel}>Filter by date</Text>
          <View style={styles.dateFilters}>
            <DatePickerField
              label="From date"
              onChange={(value) => {
                setDateFrom(value);
                setPage(1);
              }}
              value={dateFrom}
              allowClear
            />
            <DatePickerField
              label="To date"
              onChange={(value) => {
                setDateTo(value);
                setPage(1);
              }}
              value={dateTo}
              allowClear
            />
          </View>
          {dateRangeError ? (
            <Text style={styles.filterError}>{dateRangeError}</Text>
          ) : null}
        </View>
      ) : null}

      {records.isLoading ? (
        <View style={[cardSurface, styles.stateCard]}>
          <ActivityIndicator color={colors.royalBlue} />
          <Text style={styles.stateText}>Loading {resourceTitles[resource].toLowerCase()}…</Text>
        </View>
      ) : records.isError ? (
        <View style={[cardSurface, styles.stateCard]}>
          <Text style={styles.stateTitle}>Could not load records</Text>
          <Text style={styles.stateText}>
            {schoolSetupErrorMessage(records.error, 'Please try again.')}
          </Text>
          <AppButton
            label="Try again"
            onPress={() => void records.refetch()}
            variant="secondary"
          />
        </View>
      ) : records.data?.data.length ? (
        <>
          {records.data.data.map((record) => (
            <SchoolSetupRecordCard
              key={record.id}
              onPress={() =>
                router.push({
                  pathname: '/school-setup/[resource]/[id]',
                  params: { resource, id: String(record.id) },
                })
              }
              record={record}
              resource={resource}
            />
          ))}
          <View style={styles.pagination}>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: page <= 1 }}
              disabled={page <= 1}
              onPress={() => setPage((current) => Math.max(1, current - 1))}
              style={[styles.pageButton, page <= 1 ? styles.pageButtonDisabled : null]}
            >
              <Text style={styles.pageButtonText}>Previous</Text>
            </Pressable>
            <Text style={styles.pageText}>
              Page {records.data.meta.current_page} of {records.data.meta.last_page}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{
                disabled: page >= records.data.meta.last_page,
              }}
              disabled={page >= records.data.meta.last_page}
              onPress={() =>
                setPage((current) =>
                  Math.min(records.data?.meta.last_page ?? current, current + 1),
                )
              }
              style={[
                styles.pageButton,
                page >= records.data.meta.last_page ? styles.pageButtonDisabled : null,
              ]}
            >
              <Text style={styles.pageButtonText}>Next</Text>
            </Pressable>
          </View>
        </>
      ) : (
        <View style={[cardSurface, styles.stateCard]}>
          <Text style={styles.stateTitle}>
            {search || classId ? 'No matching records' : `No ${resourceTitles[resource].toLowerCase()} yet`}
          </Text>
          <Text style={styles.stateText}>
            {search || classId
              ? 'Try another search or class filter.'
              : `School ${resourceTitles[resource].toLowerCase()} will appear here when added.`}
          </Text>
          {canManage && !search && !classId ? (
            <AppButton label={`Add ${singularTitles[resource]}`} onPress={openForm} />
          ) : null}
        </View>
      )}
    </SchoolSetupPageFrame>
  );
}

function SchoolSetupRecordCard({
  record,
  resource,
  onPress,
}: {
  record: SchoolSetupRecord;
  resource: SchoolSetupResource;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        cardSurface,
        styles.recordCard,
        pressed ? styles.recordCardPressed : null,
      ]}
    >
      <View style={styles.recordCopy}>
        <Text style={styles.recordTitle}>{record.name}</Text>
        <Text style={styles.recordSubtitle}>
          {getRecordSubtitle(record, resource)}
        </Text>
      </View>
      <Text style={styles.recordArrow}>›</Text>
    </Pressable>
  );
}

function getRecordSubtitle(
  record: SchoolSetupRecord,
  resource: SchoolSetupResource,
): string {
  if ('sections_count' in record) {
    return [
      record.numeric_name ? `Order ${record.numeric_name}` : null,
      `${record.sections_count} sections`,
      `${record.subjects_count} subjects`,
      `Capacity ${record.capacity}`,
    ].filter(Boolean).join(' · ');
  }
  if ('school_class' in record && 'capacity' in record && resource === 'sections') {
    return `${record.school_class?.name ?? 'Class unavailable'} · Capacity ${record.capacity}`;
  }
  if ('school_class' in record && 'type' in record && resource === 'subjects') {
    return `${record.school_class?.name ?? 'Class unavailable'} · ${record.type} · ${record.code ?? 'No code'}`;
  }
  if ('start_time' in record) {
    return `${record.start_time} – ${record.end_time}`;
  }
  if ('date' in record) {
    return [record.date, record.description].filter(Boolean).join(' · ');
  }
  return '';
}

function getDateRangeError(dateFrom: string, dateTo: string): string {
  if (dateFrom && !isDateFilter(dateFrom)) return 'Use YYYY-MM-DD for the start date.';
  if (dateTo && !isDateFilter(dateTo)) return 'Use YYYY-MM-DD for the end date.';
  if (dateFrom && dateTo && dateFrom > dateTo) {
    return 'The start date must be on or before the end date.';
  }
  return '';
}

function isDateFilter(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value;
}

const styles = StyleSheet.create({
  headingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  headingCopy: {
    flex: 1,
  },
  headingTitle: {
    color: colors.textPrimary,
    fontSize: 20,
    fontWeight: '700',
  },
  headingCaption: {
    color: colors.textSecondary,
    fontSize: 12,
    marginTop: 3,
  },
  addButton: {
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    borderRadius: radii.md,
    backgroundColor: colors.navy,
  },
  addButtonText: {
    color: colors.white,
    fontSize: 12,
    fontWeight: '700',
  },
  searchBox: {
    minHeight: 46,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    backgroundColor: colors.white,
  },
  searchInput: {
    flex: 1,
    height: 44,
    color: colors.textPrimary,
    fontSize: 13,
  },
  filterLabel: {
    color: colors.textPrimary,
    fontSize: 12,
    fontWeight: '600',
    marginBottom: spacing.xs,
  },
  dateFilters: {
    gap: spacing.sm,
  },
  filterError: {
    color: colors.error,
    fontSize: 11,
    marginTop: spacing.xs,
  },
  stateCard: {
    minHeight: 190,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    padding: spacing.xl,
  },
  stateTitle: {
    color: colors.textPrimary,
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
  },
  stateText: {
    color: colors.textSecondary,
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
  },
  recordCard: {
    minHeight: 76,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
  },
  recordCardPressed: {
    borderColor: colors.royalBlue,
    backgroundColor: colors.blueTint,
  },
  recordCopy: {
    flex: 1,
    gap: spacing.xs,
  },
  recordTitle: {
    color: colors.textPrimary,
    fontSize: 14,
    fontWeight: '700',
  },
  recordSubtitle: {
    color: colors.textSecondary,
    fontSize: 11,
  },
  recordArrow: {
    color: colors.textSecondary,
    fontSize: 24,
    fontWeight: '300',
  },
  pagination: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.xs,
  },
  pageButton: {
    minHeight: 40,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderRadius: radii.md,
    backgroundColor: colors.blueTint,
  },
  pageButtonDisabled: {
    opacity: 0.45,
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
