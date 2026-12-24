import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { AlertCircle, UserRound } from 'lucide-react-native';
import { academicApi } from '@/core/api/academic-api';
import { cardSurface } from '@/design-system/card-style';
import { colors, radii, spacing } from '@/design-system/tokens';
import { AcademicSelectField } from '@/features/academic/AcademicSelectField';
import { ScheduleDay } from '@/features/academic/TimetableContent';
import { SchoolSetupPageFrame } from '@/features/school-setup/SchoolSetupPageFrame';
import { schoolSetupErrorMessage } from '@/features/school-setup/school-setup-error';
import { useAuthStore } from '@/stores/auth-store';

export function TeacherSchedulesScreen() {
  const role = useAuthStore((state) => state.user?.role);
  const canView = role === 'school-admin' || role === 'principal';
  const [teacherId, setTeacherId] = useState('');
  const teachersQuery = useQuery({
    queryKey: ['academic', 'timetable-teachers'],
    queryFn: academicApi.timetableTeachers,
    enabled: canView,
  });
  const scheduleQuery = useQuery({
    queryKey: ['academic', 'teacher-schedule', teacherId],
    queryFn: () => academicApi.teacherSchedule(Number(teacherId)),
    enabled: canView && Boolean(teacherId),
  });
  const teachers = teachersQuery.data?.teachers ?? [];
  const schedule = scheduleQuery.data;

  if (!canView) {
    return (
      <SchoolSetupPageFrame title="Teacher schedules">
        <StateCard
          title="Schedule list unavailable"
          description="Only authorized school administrators and principals can view staff schedules."
        />
      </SchoolSetupPageFrame>
    );
  }

  if (teachersQuery.isPending) {
    return (
      <SchoolSetupPageFrame title="Teacher schedules">
        <View style={[cardSurface, styles.stateCard]}>
          <ActivityIndicator color={colors.royalBlue} />
          <Text style={styles.stateText}>Loading teachers…</Text>
        </View>
      </SchoolSetupPageFrame>
    );
  }

  if (teachersQuery.isError) {
    return (
      <SchoolSetupPageFrame title="Teacher schedules">
        <View style={[cardSurface, styles.stateCard]}>
          <AlertCircle color={colors.error} size={22} />
          <Text style={styles.stateTitle}>Teacher list unavailable</Text>
          <Text style={styles.stateText}>
            {schoolSetupErrorMessage(teachersQuery.error, 'Try again after checking your connection.')}
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => void teachersQuery.refetch()}
            style={styles.retry}
          >
            <Text style={styles.retryText}>Try again</Text>
          </Pressable>
        </View>
      </SchoolSetupPageFrame>
    );
  }

  return (
    <SchoolSetupPageFrame title="Teacher schedules">
      <View style={styles.content}>
        <View style={[cardSurface, styles.selectCard]}>
          <View style={styles.heading}>
            <View style={styles.icon}>
              <UserRound color={colors.royalBlue} size={20} />
            </View>
            <View style={styles.headingText}>
              <Text style={styles.title}>Teacher schedule</Text>
              <Text style={styles.description}>
                Select a teacher to view their weekly periods across classes.
              </Text>
            </View>
          </View>
          <AcademicSelectField
            label="Teacher"
            value={teacherId}
            placeholder="Select a teacher"
            options={teachers.map((teacher) => ({
              value: String(teacher.id),
              label: `${teacher.full_name}${teacher.employee_id ? ` · ${teacher.employee_id}` : ''} · ${teacher.period_count} periods`,
            }))}
            onChange={setTeacherId}
          />
        </View>

        {teachers.length === 0 ? (
          <StateCard
            title="No active teachers"
            description="Active staff records will appear here when available."
          />
        ) : !teacherId ? (
          <StateCard
            title="Choose a teacher"
            description="Their schedule and class assignments will appear here."
          />
        ) : scheduleQuery.isPending ? (
          <View style={[cardSurface, styles.stateCard]}>
            <ActivityIndicator color={colors.royalBlue} />
            <Text style={styles.stateText}>Loading teacher schedule…</Text>
          </View>
        ) : scheduleQuery.isError ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => void scheduleQuery.refetch()}
            style={[cardSurface, styles.stateCard]}
          >
            <AlertCircle color={colors.error} size={22} />
            <Text style={styles.stateTitle}>Schedule unavailable</Text>
            <Text style={styles.stateText}>Tap to try again.</Text>
          </Pressable>
        ) : schedule ? (
          <>
            <View style={[cardSurface, styles.summaryCard]}>
              <Text style={styles.teacherName}>{schedule.teacher.full_name}</Text>
              <Text style={styles.teacherMeta}>
                {schedule.teacher.employee_id
                  ? `${schedule.teacher.employee_id} · `
                  : ''}
                {schedule.teacher.period_count} periods per week
              </Text>
            </View>
            <View style={styles.dayList}>
              {schedule.days.map((day, index) => (
                <ScheduleDay key={day.day_of_week} day={day} index={index} />
              ))}
            </View>
          </>
        ) : null}
      </View>
    </SchoolSetupPageFrame>
  );
}

function StateCard({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <View style={[cardSurface, styles.stateCard]}>
      <Text style={styles.stateTitle}>{title}</Text>
      <Text style={styles.stateText}>{description}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: spacing.lg,
  },
  selectCard: {
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radii.lg,
  },
  heading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  icon: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.md,
    backgroundColor: colors.blueTint,
  },
  headingText: {
    flex: 1,
    gap: 3,
  },
  title: {
    color: colors.textPrimary,
    fontSize: 17,
    fontWeight: '700',
  },
  description: {
    color: colors.textSecondary,
    fontSize: 12,
    lineHeight: 18,
  },
  summaryCard: {
    gap: spacing.xs,
    padding: spacing.md,
    borderRadius: radii.md,
  },
  teacherName: {
    color: colors.navy,
    fontSize: 16,
    fontWeight: '700',
  },
  teacherMeta: {
    color: colors.textSecondary,
    fontSize: 12,
  },
  dayList: {
    gap: spacing.lg,
  },
  stateCard: {
    minHeight: 140,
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
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
  },
  retry: {
    minHeight: 40,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
  },
  retryText: {
    color: colors.royalBlue,
    fontSize: 13,
    fontWeight: '700',
  },
});
