import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Pencil, Trash2 } from 'lucide-react-native';
import { schoolSetupApi } from '@/core/api/school-setup-api';
import type {
  SchoolSetupRecord,
  SchoolSetupResource,
} from '@/core/api/school-setup-api';
import { useAuthStore } from '@/stores/auth-store';
import { AppButton } from '@/design-system/components/AppButton';
import { cardSurface } from '@/design-system/card-style';
import { colors, radii, spacing } from '@/design-system/tokens';
import { SchoolSetupPageFrame } from '@/features/school-setup/SchoolSetupPageFrame';
import { schoolSetupErrorMessage } from '@/features/school-setup/school-setup-error';

const resourceTitles: Record<SchoolSetupResource, string> = {
  classes: 'Class details',
  sections: 'Section details',
  subjects: 'Subject details',
  shifts: 'Shift details',
  holidays: 'Holiday details',
};

function isSchoolSetupResource(value: string | undefined): value is SchoolSetupResource {
  return value === 'classes'
    || value === 'sections'
    || value === 'subjects'
    || value === 'shifts'
    || value === 'holidays';
}

export default function SchoolSetupDetailRoute() {
  const { resource: resourceParam, id: idParam } = useLocalSearchParams<{
    resource?: string;
    id?: string;
  }>();
  const id = Number(idParam);

  if (!isSchoolSetupResource(resourceParam) || !Number.isSafeInteger(id) || id < 1) {
    return (
      <SchoolSetupPageFrame title="School Setup">
        <View style={[cardSurface, styles.stateCard]}>
          <Text style={styles.stateTitle}>Record unavailable</Text>
          <Text style={styles.stateText}>Return to the list and choose a record.</Text>
        </View>
      </SchoolSetupPageFrame>
    );
  }

  return <SchoolSetupRecordDetails id={id} resource={resourceParam} />;
}

function SchoolSetupRecordDetails({
  resource,
  id,
}: {
  resource: SchoolSetupResource;
  id: number;
}) {
  const canManage = useAuthStore((state) => state.user?.role === 'school-admin');
  const queryClient = useQueryClient();
  const [deleteError, setDeleteError] = useState('');
  const recordQuery = useQuery({
    queryKey: ['school-setup', resource, id],
    queryFn: () => schoolSetupApi.get(resource, id),
  });
  const deleteRecord = useMutation({
    mutationFn: () => schoolSetupApi.delete(resource, id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['school-setup', resource] });
      router.back();
    },
    onError: (error) => {
      setDeleteError(
        schoolSetupErrorMessage(
          error,
          'The record could not be deleted. Try again.',
        ),
      );
    },
  });

  const confirmDelete = () => {
    Alert.alert(
      'Delete record?',
      'This action cannot be undone. Records with dependent school data cannot be deleted.',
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
    <SchoolSetupPageFrame title={resourceTitles[resource]}>
      {recordQuery.isLoading ? (
        <View style={[cardSurface, styles.stateCard]}>
          <ActivityIndicator color={colors.royalBlue} />
          <Text style={styles.stateText}>Loading record…</Text>
        </View>
      ) : recordQuery.isError ? (
        <View style={[cardSurface, styles.stateCard]}>
          <Text style={styles.stateTitle}>Could not load record</Text>
          <Text style={styles.stateText}>
            {schoolSetupErrorMessage(recordQuery.error, 'Please try again.')}
          </Text>
          <AppButton
            label="Try again"
            onPress={() => void recordQuery.refetch()}
            variant="secondary"
          />
        </View>
      ) : recordQuery.data ? (
        <>
          <View style={[cardSurface, styles.detailsCard]}>
            <Text style={styles.recordName}>{recordQuery.data.name}</Text>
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
          {canManage ? (
            <View style={styles.actions}>
              <Pressable
                accessibilityRole="button"
                onPress={() =>
                  router.push({
                    pathname: '/school-setup/form',
                    params: { resource, id: String(id) },
                  })
                }
                style={styles.editButton}
              >
                <Pencil color={colors.white} size={17} />
                <Text style={styles.editButtonText}>Edit</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ busy: deleteRecord.isPending }}
                disabled={deleteRecord.isPending}
                onPress={confirmDelete}
                style={styles.deleteButton}
              >
                {deleteRecord.isPending ? (
                  <ActivityIndicator color={colors.error} />
                ) : (
                  <Trash2 color={colors.error} size={17} />
                )}
                <Text style={styles.deleteButtonText}>Delete</Text>
              </Pressable>
            </View>
          ) : null}
        </>
      ) : null}
    </SchoolSetupPageFrame>
  );
}

function getDetails(
  resource: SchoolSetupResource,
  record: SchoolSetupRecord,
): Array<[string, string]> {
  switch (resource) {
    case 'classes':
      if (!('sections_count' in record)) return [];
      return [
        ['Order', record.numeric_name === null ? '' : String(record.numeric_name)],
        ['Capacity', String(record.capacity)],
        ['Sections', String(record.sections_count)],
        ['Subjects', String(record.subjects_count)],
      ];
    case 'sections':
      if (!('school_class' in record) || !('capacity' in record)) return [];
      return [
        ['Class', record.school_class?.name ?? ''],
        ['Capacity', String(record.capacity)],
      ];
    case 'subjects':
      if (!('school_class' in record) || !('type' in record)) return [];
      return [
        ['Class', record.school_class?.name ?? ''],
        ['Code', record.code ?? ''],
        ['Type', record.type],
        ['Full marks', String(record.full_marks)],
        ['Pass marks', String(record.pass_marks)],
      ];
    case 'shifts':
      if (!('start_time' in record)) return [];
      return [
        ['Start time', record.start_time],
        ['End time', record.end_time],
      ];
    case 'holidays':
      if (!('date' in record)) return [];
      return [
        ['Date', record.date],
        ['Description', record.description ?? ''],
      ];
  }
}

const styles = StyleSheet.create({
  stateCard: {
    minHeight: 180,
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
  detailsCard: {
    padding: spacing.lg,
  },
  recordName: {
    color: colors.textPrimary,
    fontSize: 20,
    fontWeight: '700',
  },
  detailList: {
    marginTop: spacing.md,
  },
  detailRow: {
    minHeight: 46,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  detailLabel: {
    flex: 1,
    color: colors.textSecondary,
    fontSize: 12,
  },
  detailValue: {
    flex: 1,
    color: colors.textPrimary,
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'right',
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  editButton: {
    flex: 1,
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    borderRadius: radii.md,
    backgroundColor: colors.navy,
  },
  editButtonText: {
    color: colors.white,
    fontSize: 14,
    fontWeight: '700',
  },
  deleteButton: {
    flex: 1,
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: '#F3B9B5',
    borderRadius: radii.md,
    backgroundColor: colors.white,
  },
  deleteButtonText: {
    color: colors.error,
    fontSize: 14,
    fontWeight: '700',
  },
  errorBanner: {
    padding: spacing.md,
    borderRadius: radii.md,
    backgroundColor: '#FDEDEC',
  },
  errorText: {
    color: colors.error,
    fontSize: 12,
    lineHeight: 18,
  },
});
