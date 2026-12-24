import { useState } from 'react';
import { Alert, ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Building2, BriefcaseBusiness, Pencil, Trash2 } from 'lucide-react-native';
import {
  hrOrganizationApi,
  type HrOrganizationResource,
  type HrOrganizationRecordMap,
} from '@/core/api/hr-organization-api';
import { AppButton } from '@/design-system/components/AppButton';
import { cardSurface } from '@/design-system/card-style';
import { colors, radii, spacing } from '@/design-system/tokens';
import { SchoolDirectoryPageFrame } from '@/features/school-directory/SchoolDirectoryPageFrame';
import { schoolSetupErrorMessage } from '@/features/school-setup/school-setup-error';

const resourceTitles: Record<HrOrganizationResource, string> = {
  departments: 'Department details',
  designations: 'Designation details',
};

function isResource(value: string | undefined): value is HrOrganizationResource {
  return value === 'departments' || value === 'designations';
}

export default function HrOrganizationDetailRoute() {
  const { resource: resourceParam, id: idParam } = useLocalSearchParams<{
    resource?: string;
    id?: string;
  }>();
  const id = Number(idParam);

  if (!isResource(resourceParam) || !Number.isSafeInteger(id) || id < 1) {
    return (
      <SchoolDirectoryPageFrame title="HR Setup">
        <StateCard
          title="Record unavailable"
          message="Return to the list and choose a department or designation."
        />
      </SchoolDirectoryPageFrame>
    );
  }

  return <HrOrganizationDetails id={id} resource={resourceParam} />;
}

function HrOrganizationDetails({
  resource,
  id,
}: {
  resource: HrOrganizationResource;
  id: number;
}) {
  const queryClient = useQueryClient();
  const [deleteError, setDeleteError] = useState('');
  const recordQuery = useQuery({
    queryKey: ['hr-organization', resource, id],
    queryFn: () => hrOrganizationApi.get(resource, id),
  });
  const deleteRecord = useMutation({
    mutationFn: () => hrOrganizationApi.delete(resource, id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['hr-organization', resource] });
      router.back();
    },
    onError: (error) => {
      setDeleteError(schoolSetupErrorMessage(error, 'The record could not be deleted. Try again.'));
    },
  });

  const confirmDelete = () => {
    Alert.alert(
      'Delete record?',
      'Records with staff or dependent designations cannot be deleted.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            setDeleteError('');
            deleteRecord.mutate();
          },
        },
      ],
    );
  };

  return (
    <SchoolDirectoryPageFrame title={resourceTitles[resource]}>
      {recordQuery.isPending ? (
        <StateCard loading title="Loading record" message="Connecting securely to your school." />
      ) : recordQuery.isError ? (
        <StateCard
          title="Could not load record"
          message={schoolSetupErrorMessage(recordQuery.error, 'Please try again.')}
          actionLabel="Try again"
          onAction={() => void recordQuery.refetch()}
        />
      ) : recordQuery.data ? (
        <>
          <View style={[cardSurface, styles.detailsCard]}>
            <View style={styles.heading}>
              <View style={styles.headingIcon}>
                {resource === 'departments'
                  ? <Building2 color={colors.royalBlue} size={22} />
                  : <BriefcaseBusiness color={colors.royalBlue} size={22} />}
              </View>
              <View style={styles.headingCopy}>
                <Text style={styles.recordName}>{recordQuery.data.name}</Text>
                <Text style={styles.caption}>
                  {resource === 'departments' ? 'Organization department' : 'Staff designation'}
                </Text>
              </View>
            </View>
            <View style={styles.detailList}>
              {getDetails(resource, recordQuery.data).map(([label, value]) => (
                <View key={label} style={styles.detailRow}>
                  <Text style={styles.detailLabel}>{label}</Text>
                  <Text style={styles.detailValue}>{value || '—'}</Text>
                </View>
              ))}
            </View>
          </View>
          {deleteError ? (
            <View style={styles.errorBanner}>
              <Text style={styles.errorText}>{deleteError}</Text>
            </View>
          ) : null}
          <View style={styles.actions}>
            {recordQuery.data.capabilities?.can_edit ? (
              <Pressable
                accessibilityRole="button"
                onPress={() =>
                  router.push({
                    pathname: '/hr-setup/form',
                    params: { resource, id: String(id) },
                  })
                }
                style={styles.editButton}
              >
                <Pencil color={colors.white} size={17} />
                <Text style={styles.editButtonText}>Edit</Text>
              </Pressable>
            ) : null}
            {recordQuery.data.capabilities?.can_delete ? (
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ busy: deleteRecord.isPending }}
                disabled={deleteRecord.isPending}
                onPress={confirmDelete}
                style={styles.deleteButton}
              >
                {deleteRecord.isPending
                  ? <ActivityIndicator color={colors.error} />
                  : <Trash2 color={colors.error} size={17} />}
                <Text style={styles.deleteButtonText}>Delete</Text>
              </Pressable>
            ) : null}
          </View>
        </>
      ) : null}
    </SchoolDirectoryPageFrame>
  );
}

function getDetails(
  resource: HrOrganizationResource,
  record: HrOrganizationRecordMap[HrOrganizationResource],
): Array<[string, string]> {
  if (resource === 'departments' && 'code' in record) {
    return [
      ['Department code', record.code ?? ''],
      ['Staff members', String(record.staff_count)],
      ['Designations', String(record.designations_count)],
      ['Description', record.description ?? ''],
    ];
  }

  if (resource === 'designations' && 'department' in record) {
    return [
      ['Department', record.department?.name ?? 'Not assigned'],
      ['Staff members', String(record.staff_count)],
      ['Description', record.description ?? ''],
    ];
  }

  return [];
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
  detailsCard: { padding: spacing.lg },
  heading: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  headingIcon: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.md,
    backgroundColor: colors.blueTint,
  },
  headingCopy: { flex: 1 },
  recordName: { color: colors.textPrimary, fontSize: 18, fontWeight: '700' },
  caption: { marginTop: 3, color: colors.textSecondary, fontSize: 12 },
  detailList: { marginTop: spacing.md },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.md,
    paddingVertical: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  detailLabel: { flex: 1, color: colors.textSecondary, fontSize: 12 },
  detailValue: { flex: 1, color: colors.textPrimary, fontSize: 12, textAlign: 'right' },
  actions: { flexDirection: 'row', gap: spacing.sm },
  editButton: {
    minHeight: 44,
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    borderRadius: radii.md,
    backgroundColor: colors.royalBlue,
  },
  editButtonText: { color: colors.white, fontSize: 13, fontWeight: '700' },
  deleteButton: {
    minHeight: 44,
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    borderWidth: 1,
    borderColor: colors.error,
    borderRadius: radii.md,
    backgroundColor: colors.white,
  },
  deleteButtonText: { color: colors.error, fontSize: 13, fontWeight: '700' },
  errorBanner: { padding: spacing.md, borderRadius: radii.md, backgroundColor: '#FEF3F2' },
  errorText: { color: colors.error, fontSize: 12, lineHeight: 18 },
  stateCard: { alignItems: 'center', gap: spacing.sm, padding: spacing.lg },
  stateTitle: { color: colors.textPrimary, fontSize: 15, fontWeight: '700', textAlign: 'center' },
  stateText: { color: colors.textSecondary, fontSize: 13, lineHeight: 19, textAlign: 'center' },
});
