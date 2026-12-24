import { useEffect, useMemo, useState } from 'react';
import { router } from 'expo-router';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, Check, ChevronLeft, UsersRound } from 'lucide-react-native';
import { academicApi, type StaffAttendanceStatus } from '@/core/api/academic-api';
import { AppButton } from '@/design-system/components/AppButton';
import { DatePickerField } from '@/design-system/components/DatePickerField';
import { cardSurface } from '@/design-system/card-style';
import { colors, radii, spacing } from '@/design-system/tokens';
import { AcademicSelectField } from '@/features/academic/AcademicSelectField';
import { staffAttendanceStatuses } from '@/features/academic/attendance-statuses';
import { AdminTabBar } from '@/features/admin/AdminTabBar';
import { schoolSetupErrorMessage } from '@/features/school-setup/school-setup-error';
import { useAuthStore } from '@/stores/auth-store';
import type { MobileRole } from '@/types/auth';

type AttendanceDraft = {
  status: StaffAttendanceStatus;
  remarks: string;
};

function localDateValue(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function StaffAttendanceScreen() {
  const role = useAuthRole();
  const canView = role === 'teacher' || role === 'school-admin' || role === 'principal';
  const queryClient = useQueryClient();
  const [date, setDate] = useState(localDateValue);
  const [departmentId, setDepartmentId] = useState('');
  const [drafts, setDrafts] = useState<Record<number, AttendanceDraft>>({});
  const [successMessage, setSuccessMessage] = useState('');
  const [requestError, setRequestError] = useState('');

  const rosterQuery = useQuery({
    queryKey: ['academic', 'staff-attendance-roster', date, departmentId],
    queryFn: () =>
      academicApi.staffAttendanceRoster({
        date,
        department_id: departmentId ? Number(departmentId) : undefined,
      }),
    enabled: canView,
  });
  const roster = rosterQuery.data;
  const staff = roster?.staff ?? [];
  const canMark = Boolean(roster?.can_mark);

  useEffect(() => {
    setDrafts(
      Object.fromEntries(
        staff.map((member) => [
          member.id,
          {
            status: member.attendance?.status ?? 'present',
            remarks: member.attendance?.remarks ?? '',
          },
        ]),
      ),
    );
  }, [roster]);

  const markMutation = useMutation({
    mutationFn: () => {
      if (!roster) {
        throw new Error('Load the staff roster before saving attendance.');
      }

      return academicApi.markStaffAttendance({
        date,
        records: roster.staff.map((member) => ({
          staff_id: member.id,
          status: drafts[member.id]?.status ?? 'present',
          remarks: drafts[member.id]?.remarks.trim() || null,
        })),
      });
    },
    onSuccess: async (result) => {
      setSuccessMessage(`Attendance saved for ${result.saved_count} staff members.`);
      setRequestError('');
      await queryClient.invalidateQueries({
        queryKey: ['academic', 'staff-attendance-roster', date, departmentId],
      });
    },
    onError: (error) => {
      setSuccessMessage('');
      setRequestError(
        schoolSetupErrorMessage(
          error,
          'Staff attendance could not be saved. Check the entries and try again.',
        ),
      );
    },
  });

  const departmentOptions = useMemo(
    () => [
      { value: '', label: 'All departments' },
      ...(roster?.departments.map((department) => ({
        value: String(department.id),
        label: department.name,
      })) ?? []),
    ],
    [roster?.departments],
  );
  const backPath =
    role === 'teacher'
      ? '/dashboard-preview/teacher'
      : '/dashboard-preview/school-admin';

  if (!canView) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <StatusBar style="light" />
        <View style={styles.stateCard}>
          <Text style={styles.stateTitle}>Staff attendance unavailable</Text>
          <Text style={styles.stateText}>
            This screen is for school staff with attendance access.
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={['top']} style={styles.safeArea}>
      <StatusBar style="light" />
      <View style={styles.header}>
        <Pressable
          accessibilityLabel="Back to student attendance"
          accessibilityRole="button"
          onPress={() => router.replace('/school-attendance')}
          style={styles.backButton}
        >
          <ChevronLeft color={colors.white} size={22} />
        </Pressable>
        <View style={styles.headerText}>
          <Text style={styles.headerEyebrow}>ACADEMIC</Text>
          <Text style={styles.headerTitle}>Staff Attendance</Text>
        </View>
        <Pressable
          accessibilityLabel="Open student attendance"
          accessibilityRole="button"
          onPress={() => router.replace('/school-attendance')}
          style={styles.headerLink}
        >
          <UsersRound color={colors.white} size={16} />
          <Text style={styles.headerLinkText}>Students</Text>
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={[cardSurface, styles.filterCard]}>
          <Text style={styles.sectionTitle}>Daily staff attendance</Text>
          <Text style={styles.sectionDescription}>
            Choose a date and department to view or mark active staff.
          </Text>
          <DatePickerField
            label="Attendance date"
            value={date}
            onChange={(value) => {
              setDate(value);
              setSuccessMessage('');
              setRequestError('');
            }}
          />
          <AcademicSelectField
            label="Department"
            value={departmentId}
            placeholder="All departments"
            options={departmentOptions}
            onChange={(value) => {
              setDepartmentId(value);
              setSuccessMessage('');
              setRequestError('');
            }}
            disabled={rosterQuery.isPending || !roster?.departments.length}
          />
        </View>

        {requestError ? (
          <View accessibilityRole="alert" style={styles.errorBanner}>
            <AlertCircle color={colors.error} size={18} />
            <Text style={styles.errorText}>{requestError}</Text>
          </View>
        ) : null}
        {successMessage ? (
          <View accessibilityRole="alert" style={styles.successBanner}>
            <Check color="#16834A" size={18} />
            <Text style={styles.successText}>{successMessage}</Text>
          </View>
        ) : null}

        {rosterQuery.isPending ? (
          <View style={[cardSurface, styles.stateCard]}>
            <ActivityIndicator color={colors.royalBlue} />
            <Text style={styles.stateText}>Loading staff attendance…</Text>
          </View>
        ) : rosterQuery.isError ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => void rosterQuery.refetch()}
            style={[cardSurface, styles.stateCard]}
          >
            <AlertCircle color={colors.error} size={22} />
            <Text style={styles.stateTitle}>Staff attendance unavailable</Text>
            <Text style={styles.stateText}>Tap to try again.</Text>
          </Pressable>
        ) : staff.length === 0 ? (
          <View style={[cardSurface, styles.stateCard]}>
            <UsersRound color={colors.textSecondary} size={24} />
            <Text style={styles.stateTitle}>No active staff found</Text>
            <Text style={styles.stateText}>
              There are no active staff members for the selected department.
            </Text>
          </View>
        ) : (
          <>
            <View style={styles.rosterHeading}>
              <View>
                <Text style={styles.sectionTitle}>Staff roster</Text>
                <Text style={styles.sectionDescription}>
                  {staff.length} staff members · {date}
                </Text>
              </View>
            </View>

            {canMark ? (
              <View style={[cardSurface, styles.quickMarkCard]}>
                <Text style={styles.quickMarkTitle}>Mark everyone as</Text>
                <View style={styles.statusOptions}>
                  {staffAttendanceStatuses.map((status) => (
                    <Pressable
                      accessibilityRole="button"
                      key={status.value}
                      onPress={() => {
                        setDrafts((current) =>
                          Object.fromEntries(
                            Object.entries(current).map(([id, draft]) => [
                              id,
                              { ...draft, status: status.value },
                            ]),
                          ),
                        );
                      }}
                      style={[
                        styles.quickStatus,
                        { backgroundColor: status.background },
                      ]}
                    >
                      <Text style={[styles.quickStatusText, { color: status.color }]}>
                        {status.label}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            ) : null}

            <View style={styles.staffList}>
              {staff.map((member) => {
                const draft = drafts[member.id] ?? {
                  status: 'present' as StaffAttendanceStatus,
                  remarks: '',
                };

                return (
                  <View key={member.id} style={[cardSurface, styles.staffCard]}>
                    <View style={styles.staffHeader}>
                      <View style={styles.staffAvatar}>
                        <Text style={styles.staffInitial}>
                          {member.full_name.trim().charAt(0).toUpperCase()}
                        </Text>
                      </View>
                      <View style={styles.staffInfo}>
                        <Text style={styles.staffName}>{member.full_name}</Text>
                        <Text style={styles.staffMeta}>
                          {[
                            member.employee_id,
                            member.designation,
                            member.department?.name,
                          ]
                            .filter(Boolean)
                            .join(' · ') || 'Staff member'}
                        </Text>
                      </View>
                    </View>
                    <View style={styles.staffStatuses}>
                      {staffAttendanceStatuses.map((status) => {
                        const selected = draft.status === status.value;
                        return (
                          <Pressable
                            accessibilityRole="button"
                            accessibilityState={{
                              selected,
                              disabled: !canMark || markMutation.isPending,
                            }}
                            disabled={!canMark || markMutation.isPending}
                            key={status.value}
                            onPress={() =>
                              setDrafts((current) => ({
                                ...current,
                                [member.id]: { ...draft, status: status.value },
                              }))
                            }
                            style={[
                              styles.staffStatus,
                              selected
                                ? {
                                    backgroundColor: status.background,
                                    borderColor: status.color,
                                  }
                                : null,
                            ]}
                          >
                            <Text
                              style={[
                                styles.staffStatusText,
                                selected ? { color: status.color } : null,
                              ]}
                            >
                              {status.label}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>
                    {canMark ? (
                      <TextInput
                        accessibilityLabel={`Remarks for ${member.full_name}`}
                        editable={!markMutation.isPending}
                        onChangeText={(remarks) =>
                          setDrafts((current) => ({
                            ...current,
                            [member.id]: { ...draft, remarks },
                          }))
                        }
                        placeholder="Optional remarks"
                        placeholderTextColor={colors.textSecondary}
                        style={styles.remarks}
                        value={draft.remarks}
                      />
                    ) : null}
                  </View>
                );
              })}
            </View>

            {canMark ? (
              <AppButton
                label={`Save attendance (${staff.length} staff)`}
                loading={markMutation.isPending}
                disabled={!staff.length || markMutation.isPending}
                onPress={() => {
                  setSuccessMessage('');
                  setRequestError('');
                  markMutation.mutate();
                }}
              />
            ) : (
              <View style={[cardSurface, styles.readOnlyNotice]}>
                <Text style={styles.readOnlyText}>
                  You have view access only. Contact a school admin to mark staff attendance.
                </Text>
              </View>
            )}
          </>
        )}
      </ScrollView>

      {role === 'school-admin' ? <AdminTabBar activeTab="manage" /> : null}
    </SafeAreaView>
  );
}

function useAuthRole(): MobileRole | undefined {
  return useAuthStore((state) => state.user?.role);
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.navy,
  },
  header: {
    minHeight: 72,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    backgroundColor: colors.navy,
  },
  backButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.pill,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  headerText: {
    flex: 1,
    gap: 2,
  },
  headerEyebrow: {
    color: 'rgba(255,255,255,0.68)',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1,
  },
  headerTitle: {
    color: colors.white,
    fontSize: 17,
    fontWeight: '700',
  },
  headerLink: {
    minHeight: 38,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    borderRadius: radii.md,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  headerLinkText: {
    color: colors.white,
    fontSize: 12,
    fontWeight: '700',
  },
  content: {
    flexGrow: 1,
    gap: spacing.md,
    padding: spacing.lg,
    paddingBottom: spacing.xxxl,
    backgroundColor: colors.background,
  },
  filterCard: {
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radii.lg,
  },
  sectionTitle: {
    color: colors.textPrimary,
    fontSize: 16,
    fontWeight: '700',
  },
  sectionDescription: {
    color: colors.textSecondary,
    fontSize: 12,
    lineHeight: 18,
  },
  rosterHeading: {
    paddingHorizontal: spacing.xs,
  },
  stateCard: {
    minHeight: 138,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    padding: spacing.lg,
    borderRadius: radii.lg,
    backgroundColor: colors.background,
  },
  stateTitle: {
    color: colors.textPrimary,
    fontSize: 15,
    fontWeight: '700',
    textAlign: 'center',
  },
  stateText: {
    color: colors.textSecondary,
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
  },
  quickMarkCard: {
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radii.lg,
  },
  quickMarkTitle: {
    color: colors.textPrimary,
    fontSize: 13,
    fontWeight: '700',
  },
  statusOptions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  quickStatus: {
    minHeight: 34,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
    borderRadius: radii.pill,
  },
  quickStatusText: {
    fontSize: 11,
    fontWeight: '700',
  },
  staffList: {
    gap: spacing.sm,
  },
  staffCard: {
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radii.lg,
  },
  staffHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  staffAvatar: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.pill,
    backgroundColor: colors.blueTint,
  },
  staffInitial: {
    color: colors.royalBlue,
    fontSize: 15,
    fontWeight: '800',
  },
  staffInfo: {
    flex: 1,
    gap: 3,
  },
  staffName: {
    color: colors.textPrimary,
    fontSize: 14,
    fontWeight: '700',
  },
  staffMeta: {
    color: colors.textSecondary,
    fontSize: 11,
  },
  staffStatuses: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  staffStatus: {
    minHeight: 34,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.pill,
    backgroundColor: colors.white,
  },
  staffStatusText: {
    color: colors.textSecondary,
    fontSize: 11,
    fontWeight: '600',
  },
  remarks: {
    minHeight: 42,
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    backgroundColor: colors.white,
    color: colors.textPrimary,
    fontSize: 13,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radii.md,
    backgroundColor: '#FDECEC',
  },
  errorText: {
    flex: 1,
    color: colors.error,
    fontSize: 12,
    lineHeight: 18,
  },
  successBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radii.md,
    backgroundColor: '#E8F7EF',
  },
  successText: {
    flex: 1,
    color: '#16834A',
    fontSize: 12,
    lineHeight: 18,
  },
  readOnlyNotice: {
    padding: spacing.md,
    borderRadius: radii.md,
  },
  readOnlyText: {
    color: colors.textSecondary,
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
  },
});
