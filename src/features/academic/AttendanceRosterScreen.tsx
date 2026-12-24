import { useEffect, useMemo, useState } from 'react';
import { router } from 'expo-router';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, Check, ChevronLeft, UsersRound } from 'lucide-react-native';
import { academicApi, type AttendanceStatus } from '@/core/api/academic-api';
import { AppButton } from '@/design-system/components/AppButton';
import { DatePickerField } from '@/design-system/components/DatePickerField';
import { cardSurface } from '@/design-system/card-style';
import { colors, radii, spacing } from '@/design-system/tokens';
import { attendanceStatuses } from '@/features/academic/attendance-statuses';
import { AcademicSelectField } from '@/features/academic/AcademicSelectField';
import { AdminTabBar } from '@/features/admin/AdminTabBar';
import { schoolSetupErrorMessage } from '@/features/school-setup/school-setup-error';
import { useAuthStore } from '@/stores/auth-store';
import type { MobileRole } from '@/types/auth';

type AttendanceDraft = {
  status: AttendanceStatus;
  remarks: string;
};

function localDateValue(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function AttendanceRosterScreen() {
  const role = useAuthRole();
  const canView = role === 'teacher' || role === 'school-admin' || role === 'principal';
  const canMark = role === 'teacher' || role === 'school-admin';
  const queryClient = useQueryClient();
  const [date, setDate] = useState(localDateValue);
  const [classId, setClassId] = useState('');
  const [sectionId, setSectionId] = useState('');
  const [drafts, setDrafts] = useState<Record<number, AttendanceDraft>>({});
  const [successMessage, setSuccessMessage] = useState('');
  const [requestError, setRequestError] = useState('');

  const assignmentsQuery = useQuery({
    queryKey: ['academic', 'attendance-assignments', date],
    queryFn: () => academicApi.attendanceRoster({ date }),
    enabled: canView,
  });
  const assignment = assignmentsQuery.data?.assignments.find(
    (item) => String(item.class_id) === classId,
  );
  const rosterEnabled = Boolean(
    classId && assignment && (assignment.allow_all_sections || sectionId),
  );
  const rosterQuery = useQuery({
    queryKey: ['academic', 'attendance-roster', date, classId, sectionId],
    queryFn: () =>
      academicApi.attendanceRoster({
        date,
        class_id: Number(classId),
        section_id: sectionId ? Number(sectionId) : undefined,
      }),
    enabled: canView && rosterEnabled,
  });

  useEffect(() => {
    const students = rosterQuery.data?.students ?? [];
    setDrafts(
      Object.fromEntries(
        students.map((student) => [
          student.id,
          {
            status: student.attendance?.status ?? 'present',
            remarks: student.attendance?.remarks ?? '',
          },
        ]),
      ),
    );
  }, [rosterQuery.data]);

  const markMutation = useMutation({
    mutationFn: () => {
      const currentRoster = rosterQuery.data;
      if (!currentRoster?.selected_class) {
        throw new Error('Select a class and load its students before saving attendance.');
      }

      return academicApi.markAttendance({
        date,
        class_id: currentRoster.selected_class.id,
        section_id: currentRoster.selected_section?.id ?? null,
        records: currentRoster.students.map((student) => ({
          student_id: student.id,
          status: drafts[student.id]?.status ?? 'present',
          remarks: drafts[student.id]?.remarks.trim() || null,
        })),
      });
    },
    onSuccess: async (result) => {
      setSuccessMessage(`Attendance saved for ${result.saved_count} students.`);
      setRequestError('');
      await queryClient.invalidateQueries({
        queryKey: ['academic', 'attendance-roster', date, classId, sectionId],
      });
    },
    onError: (error) => {
      setSuccessMessage('');
      setRequestError(
        schoolSetupErrorMessage(error, 'Attendance could not be saved. Check the entries and try again.'),
      );
    },
  });

  const classOptions = useMemo(
    () =>
      assignmentsQuery.data?.assignments.map((item) => ({
        value: String(item.class_id),
        label: item.class_name,
      })) ?? [],
    [assignmentsQuery.data?.assignments],
  );
  const sectionOptions = assignment
    ? [
        ...(assignment.allow_all_sections
          ? [{ value: '', label: 'All sections' }]
          : []),
        ...assignment.sections.map((section) => ({
          value: String(section.id),
          label: section.name,
        })),
      ]
    : [];
  const roster = rosterQuery.data;
  const canSave = canMark && Boolean(roster?.students.length) && !markMutation.isPending;
  const backPath =
    role === 'teacher'
      ? '/dashboard-preview/teacher'
      : '/dashboard-preview/school-admin';

  if (!canView) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <StatusBar style="light" />
        <View style={styles.forbidden}>
          <Text style={styles.forbiddenTitle}>Attendance unavailable</Text>
          <Text style={styles.forbiddenText}>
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
          accessibilityLabel="Back to dashboard"
          accessibilityRole="button"
          onPress={() => router.replace(backPath)}
          style={styles.backButton}
        >
          <ChevronLeft color={colors.white} size={22} />
        </Pressable>
        <View style={styles.headerText}>
          <Text style={styles.headerEyebrow}>ACADEMIC</Text>
          <Text style={styles.headerTitle}>Attendance</Text>
        </View>
        <Pressable
          accessibilityLabel="Open staff attendance"
          accessibilityRole="button"
          onPress={() => router.push('/staff-attendance')}
          style={styles.headerLink}
        >
          <UsersRound color={colors.white} size={16} />
          <Text style={styles.headerLinkText}>Staff</Text>
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={[cardSurface, styles.dateCard]}>
          <Text style={styles.sectionTitle}>Take attendance</Text>
          <Text style={styles.sectionDescription}>
            Select the date, class and section to load the school roster.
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
          {assignmentsQuery.isPending ? (
            <View style={styles.inlineLoading}>
              <ActivityIndicator color={colors.royalBlue} />
              <Text style={styles.helperText}>Loading assigned classes…</Text>
            </View>
          ) : assignmentsQuery.isError ? (
            <Pressable
              accessibilityRole="button"
              onPress={() => void assignmentsQuery.refetch()}
              style={styles.inlineError}
            >
              <AlertCircle color={colors.error} size={18} />
              <Text style={styles.inlineErrorText}>Could not load classes. Tap to retry.</Text>
            </Pressable>
          ) : (
            <>
              <AcademicSelectField
                label="Class"
                value={classId}
                placeholder="Select a class"
                options={classOptions}
                onChange={(value) => {
                  const selected = assignmentsQuery.data?.assignments.find(
                    (item) => String(item.class_id) === value,
                  );
                  setClassId(value);
                  setSectionId(
                    selected && !selected.allow_all_sections && selected.sections.length === 1
                      ? String(selected.sections[0].id)
                      : '',
                  );
                  setSuccessMessage('');
                  setRequestError('');
                }}
                disabled={!classOptions.length}
              />
              {assignment ? (
                <AcademicSelectField
                  label="Section"
                  value={sectionId}
                  placeholder={
                    assignment.allow_all_sections
                      ? 'All sections'
                      : 'Select a section'
                  }
                  options={sectionOptions}
                  onChange={(value) => {
                    setSectionId(value);
                    setSuccessMessage('');
                    setRequestError('');
                  }}
                  disabled={!sectionOptions.length || assignment.sections.length === 0}
                />
              ) : null}
            </>
          )}
        </View>

        {assignmentsQuery.data?.holiday_names.length ? (
          <View style={[cardSurface, styles.holidayNotice]}>
            <Text style={styles.holidayTitle}>Holiday on selected date</Text>
            <Text style={styles.holidayText}>
              {assignmentsQuery.data.holiday_names.join(', ')}
            </Text>
          </View>
        ) : null}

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

        {!classId ? (
          <View style={[cardSurface, styles.stateCard]}>
            <UsersRound color={colors.royalBlue} size={24} />
            <Text style={styles.stateTitle}>Choose a class</Text>
            <Text style={styles.stateText}>
              The student roster will appear after you choose a class.
            </Text>
          </View>
        ) : assignmentsQuery.isPending ? (
          <View style={[cardSurface, styles.stateCard]}>
            <ActivityIndicator color={colors.royalBlue} />
            <Text style={styles.stateText}>Refreshing class access…</Text>
          </View>
        ) : assignmentsQuery.isError ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => void assignmentsQuery.refetch()}
            style={[cardSurface, styles.stateCard]}
          >
            <AlertCircle color={colors.error} size={22} />
            <Text style={styles.stateTitle}>Class access unavailable</Text>
            <Text style={styles.stateText}>Tap to try again.</Text>
          </Pressable>
        ) : !assignment ? (
          <View style={[cardSurface, styles.stateCard]}>
            <Text style={styles.stateTitle}>Class access unavailable</Text>
            <Text style={styles.stateText}>
              This class is not assigned to your account or is no longer available.
            </Text>
          </View>
        ) : !rosterEnabled ? (
          <View style={[cardSurface, styles.stateCard]}>
            <Text style={styles.stateTitle}>Choose a section</Text>
            <Text style={styles.stateText}>
              Select an assigned section to load its roster.
            </Text>
          </View>
        ) : rosterQuery.isPending ? (
          <View style={[cardSurface, styles.stateCard]}>
            <ActivityIndicator color={colors.royalBlue} />
            <Text style={styles.stateText}>Loading students…</Text>
          </View>
        ) : rosterQuery.isError ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => void rosterQuery.refetch()}
            style={[cardSurface, styles.stateCard]}
          >
            <AlertCircle color={colors.error} size={22} />
            <Text style={styles.stateTitle}>Roster unavailable</Text>
            <Text style={styles.stateText}>Tap to try again.</Text>
          </Pressable>
        ) : roster?.students.length ? (
          <View style={styles.rosterSection}>
            <View style={styles.rosterHeading}>
              <View>
                <Text style={styles.sectionTitle}>
                  {roster.selected_class?.name ?? 'Students'}
                  {roster.selected_section ? ` · ${roster.selected_section.name}` : ''}
                </Text>
                <Text style={styles.sectionDescription}>
                  {roster.students.length} students · {date}
                </Text>
              </View>
            </View>

            {canMark ? (
              <View style={[cardSurface, styles.quickMarkCard]}>
                <Text style={styles.quickMarkTitle}>Quick mark all</Text>
                <View style={styles.statusOptions}>
                  {attendanceStatuses.map((status) => (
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

            <View style={styles.studentList}>
              {roster.students.map((student) => (
                <View key={student.id} style={[cardSurface, styles.studentCard]}>
                  <View style={styles.studentHeader}>
                    <View style={styles.studentAvatar}>
                      <Text style={styles.studentInitial}>
                        {student.full_name.trim().charAt(0).toUpperCase()}
                      </Text>
                    </View>
                    <View style={styles.studentInfo}>
                      <Text style={styles.studentName}>{student.full_name}</Text>
                      <Text style={styles.studentMeta}>
                        {student.roll_no ? `Roll no. ${student.roll_no}` : 'Student'}
                        {student.section?.name ? ` · ${student.section.name}` : ''}
                      </Text>
                    </View>
                  </View>
                  <View style={styles.studentStatuses}>
                    {attendanceStatuses.map((status) => {
                      const selected = drafts[student.id]?.status === status.value;
                      return (
                        <Pressable
                          accessibilityRole="button"
                          accessibilityState={{
                            selected,
                            disabled: !canMark || markMutation.isPending,
                          }}
                          key={status.value}
                          onPress={() =>
                            setDrafts((current) => ({
                              ...current,
                              [student.id]: {
                                ...current[student.id],
                                status: status.value,
                              },
                            }))
                          }
                          disabled={!canMark || markMutation.isPending}
                          style={[
                            styles.studentStatus,
                            selected
                              ? { backgroundColor: status.background, borderColor: status.color }
                              : null,
                          ]}
                        >
                          <Text
                            style={[
                              styles.studentStatusText,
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
                      accessibilityLabel={`Remarks for ${student.full_name}`}
                      editable={!markMutation.isPending}
                      onChangeText={(remarks) =>
                        setDrafts((current) => ({
                          ...current,
                          [student.id]: {
                            ...current[student.id],
                            remarks,
                          },
                        }))
                      }
                      placeholder="Optional remarks"
                      placeholderTextColor={colors.textSecondary}
                      style={styles.remarks}
                      value={drafts[student.id]?.remarks ?? ''}
                    />
                  ) : null}
                </View>
              ))}
            </View>
            {canMark ? (
              <AppButton
                label="Save attendance"
                loading={markMutation.isPending}
                disabled={!canSave}
                onPress={() => {
                  setSuccessMessage('');
                  setRequestError('');
                  markMutation.mutate();
                }}
              />
            ) : (
              <View style={[cardSurface, styles.readOnlyNotice]}>
                <Text style={styles.readOnlyText}>
                  You have view access only. Contact a school admin or teacher to mark attendance.
                </Text>
              </View>
            )}
          </View>
        ) : (
          <View style={[cardSurface, styles.stateCard]}>
            <UsersRound color={colors.textSecondary} size={24} />
            <Text style={styles.stateTitle}>No students found</Text>
            <Text style={styles.stateText}>
              There are no active students in the selected class and section.
            </Text>
          </View>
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
  headerEyebrow: {
    color: 'rgba(255,255,255,0.68)',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1,
  },
  headerTitle: {
    color: colors.white,
    fontSize: 19,
    fontWeight: '700',
  },
  content: {
    flexGrow: 1,
    gap: spacing.md,
    padding: spacing.lg,
    paddingBottom: spacing.xxxl,
    backgroundColor: colors.background,
  },
  dateCard: {
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radii.lg,
  },
  sectionTitle: {
    color: colors.textPrimary,
    fontSize: 17,
    fontWeight: '700',
  },
  sectionDescription: {
    color: colors.textSecondary,
    fontSize: 12,
    lineHeight: 18,
  },
  inlineLoading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  helperText: {
    color: colors.textSecondary,
    fontSize: 12,
  },
  inlineError: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  inlineErrorText: {
    flex: 1,
    color: colors.error,
    fontSize: 12,
  },
  holidayNotice: {
    gap: spacing.xs,
    padding: spacing.md,
    borderColor: '#F1D69B',
    backgroundColor: '#FFF8E8',
  },
  holidayTitle: {
    color: '#825500',
    fontSize: 13,
    fontWeight: '700',
  },
  holidayText: {
    color: '#825500',
    fontSize: 12,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: '#F2BBBB',
    borderRadius: radii.md,
    backgroundColor: '#FFF1F1',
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
    borderWidth: 1,
    borderColor: '#B6E3C9',
    borderRadius: radii.md,
    backgroundColor: '#EFFAF3',
  },
  successText: {
    flex: 1,
    color: '#16834A',
    fontSize: 12,
    lineHeight: 18,
  },
  stateCard: {
    minHeight: 138,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    padding: spacing.lg,
    borderRadius: radii.lg,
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
  rosterSection: {
    gap: spacing.md,
  },
  rosterHeading: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  quickMarkCard: {
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radii.md,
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
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
    borderRadius: radii.pill,
  },
  quickStatusText: {
    fontSize: 11,
    fontWeight: '700',
  },
  studentList: {
    gap: spacing.sm,
  },
  studentCard: {
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radii.md,
  },
  studentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  studentAvatar: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.pill,
    backgroundColor: colors.blueTint,
  },
  studentInitial: {
    color: colors.royalBlue,
    fontSize: 15,
    fontWeight: '700',
  },
  studentInfo: {
    flex: 1,
    gap: 3,
  },
  studentName: {
    color: colors.textPrimary,
    fontSize: 14,
    fontWeight: '700',
  },
  studentMeta: {
    color: colors.textSecondary,
    fontSize: 11,
  },
  studentStatuses: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  studentStatus: {
    minHeight: 32,
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.pill,
    backgroundColor: colors.white,
  },
  studentStatusText: {
    color: colors.textSecondary,
    fontSize: 10,
    fontWeight: '600',
  },
  remarks: {
    minHeight: 42,
    paddingHorizontal: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.sm,
    color: colors.textPrimary,
    fontSize: 12,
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
  forbidden: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    padding: spacing.xl,
    backgroundColor: colors.background,
  },
  forbiddenTitle: {
    color: colors.textPrimary,
    fontSize: 18,
    fontWeight: '700',
  },
  forbiddenText: {
    color: colors.textSecondary,
    fontSize: 13,
    textAlign: 'center',
  },
});
