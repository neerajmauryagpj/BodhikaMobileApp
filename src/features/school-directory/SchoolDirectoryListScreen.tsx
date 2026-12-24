import { useEffect, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { GraduationCap, Plus, Search, UsersRound } from 'lucide-react-native';
import {
  staffDirectoryApi,
  studentDirectoryApi,
  type SchoolDirectoryListParams,
  type SchoolDirectoryPage,
  type SchoolDirectoryRecord,
  type SchoolDirectoryResource,
} from '@/core/api/school-directory-api';
import { cardSurface, iconTones } from '@/design-system/card-style';
import { colors, radii, spacing } from '@/design-system/tokens';
import { SchoolDirectoryPageFrame } from '@/features/school-directory/SchoolDirectoryPageFrame';
import { schoolDirectoryErrorMessage } from '@/features/school-directory/school-directory-error';
import { useAuthStore } from '@/stores/auth-store';

const studentStatuses = [
  { value: '', label: 'All' },
  { value: 'active', label: 'Active' },
  { value: 'alumni', label: 'Alumni' },
  { value: 'transferred', label: 'Transferred' },
  { value: 'inactive', label: 'Inactive' },
];

const staffStatuses = [
  { value: '', label: 'All' },
  { value: 'active', label: 'Active' },
  { value: 'on_leave', label: 'On leave' },
  { value: 'resigned', label: 'Resigned' },
  { value: 'terminated', label: 'Terminated' },
];

function isDirectoryResource(value: string | undefined): value is SchoolDirectoryResource {
  return value === 'students' || value === 'staff';
}

export default function SchoolDirectoryListRoute() {
  const { resource } = useLocalSearchParams<{ resource?: string }>();

  if (!isDirectoryResource(resource)) {
    return (
      <SchoolDirectoryPageFrame title="School Directory">
        <StateCard
          title="Directory unavailable"
          message="Return to Manage Modules and select Students or Staff."
        />
      </SchoolDirectoryPageFrame>
    );
  }

  return <SchoolDirectoryList resource={resource} />;
}

function SchoolDirectoryList({ resource }: { resource: SchoolDirectoryResource }) {
  const [searchText, setSearchText] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const title = resource === 'students' ? 'Students' : 'Staff';
  const Icon = resource === 'students' ? GraduationCap : UsersRound;
  const canManage = useAuthStore((state) => state.user?.role === 'school-admin');

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchText.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchText]);

  useEffect(() => {
    setSearchText('');
    setSearch('');
    setStatus('');
    setPage(1);
  }, [resource]);

  const params: SchoolDirectoryListParams = {
    search: search || undefined,
    status: status || undefined,
    page,
    per_page: 15,
  };
  const records = useQuery({
    queryKey: ['school-directory', resource, 'list', search, status, page],
    queryFn: async (): Promise<SchoolDirectoryPage<SchoolDirectoryRecord>> => {
      if (resource === 'students') return studentDirectoryApi.list(params);
      return staffDirectoryApi.list(params);
    },
  });
  const statuses = resource === 'students' ? studentStatuses : staffStatuses;

  return (
    <SchoolDirectoryPageFrame title={title}>
      <View style={styles.headingRow}>
        <View style={styles.headingIcon}>
          <Icon color={colors.royalBlue} size={22} />
        </View>
        <View style={styles.headingCopy}>
          <Text style={styles.headingTitle}>{title}</Text>
          <Text style={styles.headingCaption}>
            {records.data ? `${records.data.meta.total} records` : 'School directory'}
          </Text>
        </View>
        {canManage ? (
          <Pressable
            accessibilityLabel={`Add ${resource === 'students' ? 'student' : 'staff member'}`}
            accessibilityRole="button"
            onPress={() =>
              router.push({
                pathname: '/school-directory/[resource]/form',
                params: { resource },
              })
            }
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
          accessibilityLabel={`Search ${title.toLowerCase()}`}
          onChangeText={setSearchText}
          placeholder={`Search ${title.toLowerCase()}`}
          placeholderTextColor={colors.placeholder}
          returnKeyType="search"
          style={styles.searchInput}
          value={searchText}
        />
      </View>

      <ScrollView
        horizontal
        contentContainerStyle={styles.statusList}
        showsHorizontalScrollIndicator={false}
        style={styles.statusFilter}
      >
        {statuses.map((option) => (
          <Pressable
            key={option.value || 'all'}
            accessibilityRole="button"
            accessibilityState={{ selected: status === option.value }}
            onPress={() => {
              setStatus(option.value);
              setPage(1);
            }}
            style={[
              styles.statusChip,
              status === option.value ? styles.statusChipSelected : null,
            ]}
          >
            <Text
              style={[
                styles.statusChipText,
                status === option.value ? styles.statusChipTextSelected : null,
              ]}
            >
              {option.label}
            </Text>
          </Pressable>
        ))}
      </ScrollView>

      {records.isPending ? (
        <StateCard
          loading
          title={`Loading ${title.toLowerCase()}`}
          message="Connecting securely to your school."
        />
      ) : records.isError ? (
        <StateCard
          title="Could not load records"
          message={schoolDirectoryErrorMessage(
            records.error,
            `Unable to load ${title.toLowerCase()}.`,
          )}
          actionLabel="Retry"
          onAction={() => void records.refetch()}
        />
      ) : records.data?.data.length ? (
        <>
          <View style={styles.recordList}>
            {records.data.data.map((record, index) => (
              <DirectoryRecordCard
                key={record.id}
                index={index}
                record={record}
                resource={resource}
              />
            ))}
          </View>
          <View style={styles.pagination}>
            <Pressable
              accessibilityRole="button"
              disabled={page <= 1}
              onPress={() => setPage((current) => Math.max(1, current - 1))}
              style={[styles.pageButton, page <= 1 ? styles.disabledButton : null]}
            >
              <Text style={styles.pageButtonText}>Previous</Text>
            </Pressable>
            <Text style={styles.pageText}>
              Page {records.data.meta.current_page} of {records.data.meta.last_page}
            </Text>
            <Pressable
              accessibilityRole="button"
              disabled={page >= records.data.meta.last_page}
              onPress={() => setPage((current) => current + 1)}
              style={[
                styles.pageButton,
                page >= records.data.meta.last_page ? styles.disabledButton : null,
              ]}
            >
              <Text style={styles.pageButtonText}>Next</Text>
            </Pressable>
          </View>
        </>
      ) : (
        <StateCard
          title="No records found"
          message={`There are no ${title.toLowerCase()} matching the selected search and filter.`}
        />
      )}
    </SchoolDirectoryPageFrame>
  );
}

function DirectoryRecordCard({
  record,
  resource,
  index,
}: {
  record: SchoolDirectoryRecord;
  resource: SchoolDirectoryResource;
  index: number;
}) {
  const tone = iconTones[index % iconTones.length];
  const subtitle = getSubtitle(resource, record);
  const identifier = 'admission_no' in record ? record.admission_no : record.emp_id;
  const label = resource === 'students' ? 'Admission' : 'Employee';

  return (
    <Pressable
      accessibilityRole="button"
      onPress={() =>
        router.push({
          pathname: '/school-directory/[resource]/[id]',
          params: { resource, id: String(record.id) },
        })
      }
      style={({ pressed }) => [
        cardSurface,
        styles.recordCard,
        pressed ? styles.recordCardPressed : null,
      ]}
    >
      <View style={[styles.avatar, { backgroundColor: tone.backgroundColor }]}>
        <Text style={[styles.avatarText, { color: tone.color }]}>
          {record.full_name.charAt(0).toUpperCase()}
        </Text>
      </View>
      <View style={styles.recordCopy}>
        <Text numberOfLines={1} style={styles.recordName}>{record.full_name}</Text>
        <Text numberOfLines={1} style={styles.recordSubtitle}>{subtitle}</Text>
        <Text style={styles.recordIdentifier}>
          {label}: {identifier || 'Not assigned'}
        </Text>
      </View>
      <View style={styles.statusBadge}>
        <Text style={styles.statusBadgeText}>{formatStatus(record.status)}</Text>
      </View>
    </Pressable>
  );
}

function getSubtitle(resource: SchoolDirectoryResource, record: SchoolDirectoryRecord): string {
  if (resource === 'students' && 'school_class' in record) {
    const className = record.school_class?.name;
    const sectionName = record.section?.name;
    return [className, sectionName ? `Section ${sectionName}` : null]
      .filter(Boolean)
      .join(' · ') || 'Class not assigned';
  }

  if (resource === 'staff' && 'department' in record) {
    return [record.designation?.name, record.department?.name]
      .filter(Boolean)
      .join(' · ') || 'Department not assigned';
  }

  return 'School directory record';
}

function formatStatus(status: string): string {
  return status.replaceAll('_', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function StateCard({
  title,
  message,
  loading = false,
  actionLabel,
  onAction,
}: {
  title: string;
  message: string;
  loading?: boolean;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <View style={[cardSurface, styles.stateCard]}>
      {loading ? <ActivityIndicator color={colors.royalBlue} /> : null}
      <Text style={styles.stateTitle}>{title}</Text>
      <Text style={styles.stateText}>{message}</Text>
      {actionLabel && onAction ? (
        <Pressable accessibilityRole="button" onPress={onAction} style={styles.retryButton}>
          <Text style={styles.retryButtonText}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  headingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  headingIcon: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.md,
    backgroundColor: colors.blueTint,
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
    marginTop: 2,
    color: colors.textSecondary,
    fontSize: 12,
  },
  addButton: {
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    borderRadius: radii.md,
    backgroundColor: colors.royalBlue,
  },
  addButtonText: {
    color: colors.white,
    fontSize: 13,
    fontWeight: '700',
  },
  searchBox: {
    minHeight: 48,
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
    minHeight: 46,
    color: colors.textPrimary,
    fontSize: 14,
  },
  statusList: {
    alignItems: 'center',
    gap: spacing.xs,
  },
  statusFilter: {
    height: 40,
    flexGrow: 0,
    flexShrink: 0,
  },
  statusChip: {
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.pill,
    backgroundColor: colors.white,
  },
  statusChipSelected: {
    borderColor: colors.royalBlue,
    backgroundColor: colors.blueTint,
  },
  statusChipText: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  statusChipTextSelected: {
    color: colors.royalBlue,
  },
  recordList: {
    gap: spacing.sm,
  },
  recordCard: {
    minHeight: 98,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
  },
  recordCardPressed: {
    borderColor: colors.royalBlue,
    backgroundColor: colors.blueTint,
  },
  avatar: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.pill,
  },
  avatarText: {
    fontSize: 19,
    fontWeight: '700',
  },
  recordCopy: {
    flex: 1,
    gap: 3,
  },
  recordName: {
    color: colors.textPrimary,
    fontSize: 14,
    fontWeight: '700',
  },
  recordSubtitle: {
    color: colors.textSecondary,
    fontSize: 12,
  },
  recordIdentifier: {
    color: colors.textSecondary,
    fontSize: 11,
  },
  statusBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radii.pill,
    backgroundColor: colors.blueTint,
  },
  statusBadgeText: {
    color: colors.royalBlue,
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'capitalize',
  },
  pagination: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  pageButton: {
    minHeight: 38,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderRadius: radii.sm,
    backgroundColor: colors.royalBlue,
  },
  disabledButton: {
    opacity: 0.45,
  },
  pageButtonText: {
    color: colors.white,
    fontSize: 12,
    fontWeight: '700',
  },
  pageText: {
    color: colors.textSecondary,
    fontSize: 12,
  },
  stateCard: {
    minHeight: 150,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    padding: spacing.lg,
  },
  stateTitle: {
    color: colors.textPrimary,
    fontSize: 15,
    fontWeight: '700',
    textAlign: 'center',
  },
  stateText: {
    color: colors.textSecondary,
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
  },
  retryButton: {
    minHeight: 38,
    justifyContent: 'center',
    marginTop: spacing.xs,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.sm,
    backgroundColor: colors.royalBlue,
  },
  retryButtonText: {
    color: colors.white,
    fontSize: 12,
    fontWeight: '700',
  },
});
