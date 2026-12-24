import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SchoolDirectoryPageFrame } from '@/features/school-directory/SchoolDirectoryPageFrame';
import {
  staffDirectoryApi,
  studentDirectoryApi,
  type SchoolDirectoryRecord,
  type SchoolDirectoryResource,
  type StaffDirectoryRecord,
  type StudentDirectoryRecord,
} from '@/core/api/school-directory-api';
import { cardSurface } from '@/design-system/card-style';
import { colors, radii, spacing } from '@/design-system/tokens';
import { schoolDirectoryErrorMessage } from '@/features/school-directory/school-directory-error';
import { useAuthStore } from '@/stores/auth-store';

function isDirectoryResource(value: string | undefined): value is SchoolDirectoryResource {
  return value === 'students' || value === 'staff';
}

export default function SchoolDirectoryDetailRoute() {
  const { resource, id } = useLocalSearchParams<{ resource?: string; id?: string }>();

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

  const recordId = Number(id);
  if (!Number.isSafeInteger(recordId) || recordId < 1) {
    return (
      <SchoolDirectoryPageFrame title={resource === 'students' ? 'Student' : 'Staff'}>
        <StateCard title="Invalid record" message="The selected record identifier is invalid." />
      </SchoolDirectoryPageFrame>
    );
  }

  return <SchoolDirectoryDetail resource={resource} recordId={recordId} />;
}

function SchoolDirectoryDetail({
  resource,
  recordId,
}: {
  resource: SchoolDirectoryResource;
  recordId: number;
}) {
  const title = resource === 'students' ? 'Student Details' : 'Staff Details';
  const canManage = useAuthStore((state) => state.user?.role === 'school-admin');
  const queryClient = useQueryClient();
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [removeError, setRemoveError] = useState('');
  const recordQuery = useQuery({
    queryKey: ['school-directory', resource, 'detail', recordId],
    queryFn: async (): Promise<SchoolDirectoryRecord> => {
      if (resource === 'students') return studentDirectoryApi.get(recordId);
      return staffDirectoryApi.get(recordId);
    },
  });
  const remove = useMutation({
    mutationFn: () =>
      resource === 'students'
        ? studentDirectoryApi.delete(recordId)
        : staffDirectoryApi.delete(recordId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ['school-directory', resource],
      });
      router.replace({
        pathname: '/school-directory/[resource]',
        params: { resource },
      });
    },
    onError: (error) => {
      setRemoveError(schoolDirectoryErrorMessage(error, 'The record could not be removed.'));
      setConfirmRemove(false);
    },
  });

  return (
    <SchoolDirectoryPageFrame
      title={title}
      backAction={() =>
        router.replace({
          pathname: '/school-directory/[resource]',
          params: { resource },
        })
      }
    >
      {recordQuery.isPending ? (
        <StateCard loading title="Loading record" message="Connecting securely to your school." />
      ) : recordQuery.isError ? (
        <StateCard
          title="Could not load record"
          message={schoolDirectoryErrorMessage(
            recordQuery.error,
            'The selected record could not be loaded.',
          )}
          actionLabel="Retry"
          onAction={() => void recordQuery.refetch()}
        />
      ) : (
        <>
          <RecordDetails record={recordQuery.data} resource={resource} />
          {canManage ? (
            <View style={styles.manageActions}>
              <Pressable
                accessibilityRole="button"
                onPress={() =>
                  router.push({
                    pathname: '/school-directory/[resource]/form',
                    params: { resource, id: String(recordId) },
                  })
                }
                style={styles.editButton}
              >
                <Text style={styles.editButtonText}>Edit</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  setRemoveError('');
                  setConfirmRemove(true);
                }}
                style={styles.removeButton}
              >
                <Text style={styles.removeButtonText}>Remove</Text>
              </Pressable>
            </View>
          ) : null}
          {removeError ? <Text style={styles.removeError}>{removeError}</Text> : null}
          <Modal
            animationType="fade"
            onRequestClose={() => setConfirmRemove(false)}
            transparent
            visible={confirmRemove}
          >
            <View style={styles.modalOverlay}>
              <View style={[cardSurface, styles.confirmCard]}>
                <Text style={styles.infoTitle}>Remove this record?</Text>
                <Text style={styles.stateText}>
                  It will be soft-deleted, matching the existing school workflow.
                </Text>
                <View style={styles.confirmActions}>
                  <Pressable
                    accessibilityRole="button"
                    disabled={remove.isPending}
                    onPress={() => setConfirmRemove(false)}
                    style={styles.cancelButton}
                  >
                    <Text style={styles.cancelButtonText}>Cancel</Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    disabled={remove.isPending}
                    onPress={() => remove.mutate()}
                    style={styles.confirmRemoveButton}
                  >
                    <Text style={styles.confirmRemoveText}>
                      {remove.isPending ? 'Removing…' : 'Remove'}
                    </Text>
                  </Pressable>
                </View>
              </View>
            </View>
          </Modal>
        </>
      )}
    </SchoolDirectoryPageFrame>
  );
}

function RecordDetails({
  record,
  resource,
}: {
  record: SchoolDirectoryRecord;
  resource: SchoolDirectoryResource;
}) {
  const student = 'school_class' in record ? record : undefined;
  const staff = 'department' in record ? record : undefined;
  const details: DetailField[] = student
    ? [
        { label: 'Admission number', value: student.admission_no },
        { label: 'Roll number', value: student.roll_no },
        { label: 'Gender', value: student.gender },
        { label: 'Date of birth', value: student.date_of_birth },
        { label: 'Blood group', value: student.blood_group },
        { label: 'Phone', value: student.phone },
        { label: 'Email', value: student.email },
        { label: 'Address', value: student.address },
        { label: 'Admission date', value: student.admission_date },
        { label: 'Previous school', value: student.previous_school },
      ]
    : staff
      ? [
        { label: 'Employee ID', value: staff.emp_id },
        { label: 'Designation', value: staff.designation?.name },
        { label: 'Department', value: staff.department?.name },
        { label: 'Gender', value: staff.gender },
        { label: 'Date of birth', value: staff.date_of_birth },
        { label: 'Joining date', value: staff.joining_date },
        { label: 'Phone', value: staff.phone },
        { label: 'Email', value: staff.email },
        { label: 'Address', value: staff.address },
        { label: 'Salary type', value: staff.salary_type },
        { label: 'Salary', value: staff.salary },
      ]
      : [];

  return (
    <>
      <View style={[cardSurface, styles.profileCard]}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {record.full_name.charAt(0).toUpperCase()}
          </Text>
        </View>
        <Text style={styles.name}>{record.full_name}</Text>
        <Text style={styles.subtitle}>
          {student?.school_class?.name
            ?? staff?.department?.name
            ?? (resource === 'students' ? 'Class not assigned' : 'Department not assigned')}
        </Text>
        <View style={styles.statusBadge}>
          <Text style={styles.statusText}>{formatStatus(record.status)}</Text>
        </View>
      </View>

      <InfoCard title={student ? 'Student information' : 'Staff information'} fields={details} />

      {student?.section ? (
        <InfoCard title="Class placement" fields={[
          { label: 'Class', value: student.school_class?.name },
          { label: 'Section', value: student.section.name },
        ]} />
      ) : null}

      {student?.guardian ? (
        <InfoCard title="Guardian information" fields={[
          { label: 'Name', value: student.guardian.name },
          { label: 'Relation', value: student.guardian.relation },
          { label: 'Phone', value: student.guardian.phone },
          { label: 'Email', value: student.guardian.email },
          { label: 'Occupation', value: student.guardian.occupation },
          { label: 'Address', value: student.guardian.address },
        ]} />
      ) : null}

      {staff?.notes ? (
        <InfoCard title="Notes" fields={[{ label: 'Staff notes', value: staff.notes }]} />
      ) : null}
    </>
  );
}

interface DetailField {
  label: string;
  value: string | number | null | undefined;
}

function InfoCard({ title, fields }: { title: string; fields: DetailField[] }) {
  const visibleFields = fields.filter(
    (field): field is DetailField & { value: string | number } =>
      field.value !== null && field.value !== undefined && field.value !== '',
  );

  if (!visibleFields.length) return null;

  return (
    <View style={[cardSurface, styles.infoCard]}>
      <Text style={styles.infoTitle}>{title}</Text>
      {visibleFields.map((field) => (
        <View key={field.label} style={styles.infoRow}>
          <Text style={styles.infoLabel}>{field.label}</Text>
          <Text selectable style={styles.infoValue}>{String(field.value)}</Text>
        </View>
      ))}
    </View>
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
        <Pressable accessibilityRole="button" onPress={onAction} style={styles.retryButton}>
          <Text style={styles.retryButtonText}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

function formatStatus(status: string): string {
  return status.replaceAll('_', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
}

const styles = StyleSheet.create({
  profileCard: {
    alignItems: 'center',
    gap: spacing.xs,
    padding: spacing.lg,
  },
  avatar: {
    width: 66,
    height: 66,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
    borderRadius: radii.pill,
    backgroundColor: colors.blueTint,
  },
  avatarText: {
    color: colors.royalBlue,
    fontSize: 26,
    fontWeight: '700',
  },
  name: {
    color: colors.textPrimary,
    fontSize: 19,
    fontWeight: '700',
    textAlign: 'center',
  },
  subtitle: {
    color: colors.textSecondary,
    fontSize: 13,
  },
  statusBadge: {
    marginTop: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radii.pill,
    backgroundColor: colors.blueTint,
  },
  statusText: {
    color: colors.royalBlue,
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'capitalize',
  },
  infoCard: {
    padding: spacing.md,
  },
  infoTitle: {
    marginBottom: spacing.xs,
    color: colors.textPrimary,
    fontSize: 15,
    fontWeight: '700',
  },
  infoRow: {
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  infoLabel: {
    flex: 1,
    color: colors.textSecondary,
    fontSize: 12,
  },
  infoValue: {
    flex: 1,
    color: colors.textPrimary,
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'right',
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
  manageActions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  editButton: {
    flex: 1,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.royalBlue,
    borderRadius: radii.md,
    backgroundColor: colors.white,
  },
  editButtonText: {
    color: colors.royalBlue,
    fontSize: 14,
    fontWeight: '700',
  },
  removeButton: {
    flex: 1,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.md,
    backgroundColor: colors.error,
  },
  removeButtonText: {
    color: colors.white,
    fontSize: 14,
    fontWeight: '700',
  },
  removeError: {
    color: colors.error,
    fontSize: 12,
    textAlign: 'center',
  },
  modalOverlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
    backgroundColor: 'rgba(9,24,44,0.5)',
  },
  confirmCard: {
    width: '100%',
    gap: spacing.md,
    padding: spacing.lg,
  },
  confirmActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: spacing.sm,
  },
  cancelButton: {
    minHeight: 40,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderRadius: radii.sm,
    backgroundColor: colors.blueTint,
  },
  cancelButtonText: {
    color: colors.royalBlue,
    fontWeight: '700',
  },
  confirmRemoveButton: {
    minHeight: 40,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderRadius: radii.sm,
    backgroundColor: colors.error,
  },
  confirmRemoveText: {
    color: colors.white,
    fontWeight: '700',
  },
});
