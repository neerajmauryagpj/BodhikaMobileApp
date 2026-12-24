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
import { Building2, BriefcaseBusiness, Plus, Search } from 'lucide-react-native';
import {
  hrOrganizationApi,
  type HrOrganizationResource,
  type HrOrganizationRecordMap,
} from '@/core/api/hr-organization-api';
import { AppButton } from '@/design-system/components/AppButton';
import { cardSurface, iconTones } from '@/design-system/card-style';
import { colors, radii, spacing } from '@/design-system/tokens';
import { SchoolDirectoryPageFrame } from '@/features/school-directory/SchoolDirectoryPageFrame';
import { schoolSetupErrorMessage } from '@/features/school-setup/school-setup-error';

const resourceTitles: Record<HrOrganizationResource, string> = {
  departments: 'Departments',
  designations: 'Designations',
};

function isHrOrganizationResource(value: string | undefined): value is HrOrganizationResource {
  return value === 'departments' || value === 'designations';
}

export default function HrOrganizationListRoute() {
  const { resource } = useLocalSearchParams<{ resource?: string }>();

  if (!isHrOrganizationResource(resource)) {
    return (
      <SchoolDirectoryPageFrame title="HR Setup">
        <StateCard
          title="HR setup unavailable"
          message="Return to Manage Modules and select Departments or Designations."
        />
      </SchoolDirectoryPageFrame>
    );
  }

  return <HrOrganizationList resource={resource} />;
}

function HrOrganizationList<R extends HrOrganizationResource>({
  resource,
}: {
  resource: R;
}) {
  const title = resourceTitles[resource];
  const Icon = resource === 'departments' ? Building2 : BriefcaseBusiness;
  const [searchText, setSearchText] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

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
    setPage(1);
  }, [resource]);

  const records = useQuery({
    queryKey: ['hr-organization', resource, 'list', search, page],
    queryFn: () => hrOrganizationApi.list(resource, { search: search || undefined, page, per_page: 15 }),
  });

  return (
    <SchoolDirectoryPageFrame title={title}>
      <View style={styles.headingRow}>
        <View style={styles.headingIcon}>
          <Icon color={colors.royalBlue} size={22} />
        </View>
        <View style={styles.headingCopy}>
          <Text style={styles.headingTitle}>{title}</Text>
          <Text style={styles.headingCaption}>
            {records.data ? `${records.data.meta.total} records` : 'School organization'}
          </Text>
        </View>
        {records.data?.capabilities.can_create ? (
          <Pressable
            accessibilityLabel={`Add ${resource === 'departments' ? 'department' : 'designation'}`}
            accessibilityRole="button"
            onPress={() =>
              router.push({ pathname: '/hr-setup/form', params: { resource } })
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

      {records.isPending ? (
        <StateCard loading title={`Loading ${title.toLowerCase()}`} message="Connecting securely to your school." />
      ) : records.isError ? (
        <StateCard
          title="Could not load records"
          message={schoolSetupErrorMessage(records.error, `Unable to load ${title.toLowerCase()}.`)}
          actionLabel="Retry"
          onAction={() => void records.refetch()}
        />
      ) : records.data?.data.length ? (
        <>
          <View style={styles.recordList}>
            {records.data.data.map((record, index) => (
              <OrganizationRecordCard
                key={record.id}
                record={record}
                resource={resource}
                index={index}
              />
            ))}
          </View>
          {records.data.meta.last_page > 1 ? (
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
          ) : null}
        </>
      ) : (
        <StateCard
          title="No records found"
          message={`There are no ${title.toLowerCase()} matching this search.`}
        />
      )}
    </SchoolDirectoryPageFrame>
  );
}

function OrganizationRecordCard<R extends HrOrganizationResource>({
  record,
  resource,
  index,
}: {
  record: HrOrganizationRecordMap[R];
  resource: R;
  index: number;
}) {
  const tone = iconTones[index % iconTones.length];
  const detail = 'department' in record
    ? record.department?.name ?? 'No department assigned'
    : record.code || 'Department';
  const metrics = 'staff_count' in record
    ? resource === 'departments'
      ? `${record.staff_count} staff · ${'designations_count' in record ? record.designations_count : 0} designations`
      : `${record.staff_count} staff`
    : '';

  return (
    <Pressable
      accessibilityRole="button"
      onPress={() =>
        router.push({
          pathname: '/hr-setup/[resource]/[id]',
          params: { resource, id: String(record.id) },
        })
      }
      style={({ pressed }) => [
        cardSurface,
        styles.recordCard,
        pressed ? styles.recordCardPressed : null,
      ]}
    >
      <View style={[styles.recordIcon, { backgroundColor: tone.backgroundColor }]}>
        {resource === 'departments'
          ? <Building2 color={tone.color} size={19} />
          : <BriefcaseBusiness color={tone.color} size={19} />}
      </View>
      <View style={styles.recordCopy}>
        <Text numberOfLines={1} style={styles.recordName}>{record.name}</Text>
        <Text numberOfLines={1} style={styles.recordSubtitle}>{detail}</Text>
        {metrics ? <Text style={styles.recordMetrics}>{metrics}</Text> : null}
      </View>
    </Pressable>
  );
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
        <AppButton label={actionLabel} onPress={onAction} variant="secondary" />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  headingRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  headingIcon: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.md,
    backgroundColor: colors.blueTint,
  },
  headingCopy: { flex: 1 },
  headingTitle: { color: colors.textPrimary, fontSize: 20, fontWeight: '700' },
  headingCaption: { marginTop: 2, color: colors.textSecondary, fontSize: 12 },
  addButton: {
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    borderRadius: radii.md,
    backgroundColor: colors.royalBlue,
  },
  addButtonText: { color: colors.white, fontSize: 13, fontWeight: '700' },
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
  searchInput: { flex: 1, minHeight: 46, color: colors.textPrimary, fontSize: 14 },
  recordList: { gap: spacing.sm },
  recordCard: {
    minHeight: 90,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
  },
  recordCardPressed: { opacity: 0.8 },
  recordIcon: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.md,
  },
  recordCopy: { flex: 1, gap: 3 },
  recordName: { color: colors.textPrimary, fontSize: 15, fontWeight: '700' },
  recordSubtitle: { color: colors.textSecondary, fontSize: 12 },
  recordMetrics: { color: colors.textSecondary, fontSize: 11 },
  pagination: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  pageButton: {
    minHeight: 40,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderRadius: radii.md,
    backgroundColor: colors.blueTint,
  },
  disabledButton: { opacity: 0.45 },
  pageButtonText: { color: colors.royalBlue, fontSize: 12, fontWeight: '700' },
  pageText: { color: colors.textSecondary, fontSize: 12 },
  stateCard: { alignItems: 'center', gap: spacing.sm, padding: spacing.lg },
  stateTitle: { color: colors.textPrimary, fontSize: 15, fontWeight: '700', textAlign: 'center' },
  stateText: { color: colors.textSecondary, fontSize: 13, lineHeight: 19, textAlign: 'center' },
});
