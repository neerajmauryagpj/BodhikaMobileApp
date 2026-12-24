import { useState } from 'react';
import { router } from 'expo-router';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  CalendarDays,
  Clock3,
  MapPin,
  Pencil,
  Trash2,
} from 'lucide-react-native';
import {
  academicApi,
  type SchoolScheduleData,
  type StudentScheduleData,
  type TeacherScheduleData,
  type TimetableDay,
  type TimetablePeriod,
} from '@/core/api/academic-api';
import { AppButton } from '@/design-system/components/AppButton';
import { cardSurface, iconTones } from '@/design-system/card-style';
import { colors, radii, spacing } from '@/design-system/tokens';
import { AcademicSelectField } from '@/features/academic/AcademicSelectField';
import { schoolSetupErrorMessage } from '@/features/school-setup/school-setup-error';
import type { MobileRole } from '@/types/auth';

type TimetableRole = Extract<MobileRole, 'principal' | 'school-admin' | 'student' | 'teacher'>;
type TimetableData = SchoolScheduleData | StudentScheduleData | TeacherScheduleData;

export function TimetableContent({ role }: { role: TimetableRole }) {
  const [classId, setClassId] = useState('');
  const [sectionId, setSectionId] = useState('');
  const [view, setView] = useState<'today' | 'week'>('today');
  const [deletingPeriod, setDeletingPeriod] = useState<TimetablePeriod | null>(null);
  const [deleteError, setDeleteError] = useState('');
  const queryClient = useQueryClient();
  const schoolView = role === 'school-admin' || role === 'principal';
  const timetableQuery = useQuery<TimetableData>({
    queryKey: ['academic', 'timetable', role, classId, sectionId],
    queryFn: async (): Promise<TimetableData> => {
      if (role === 'student') return academicApi.studentTimetable();
      if (role === 'teacher') return academicApi.teacherTimetable();
      return academicApi.schoolTimetable({
        class_id: classId ? Number(classId) : undefined,
        section_id: sectionId ? Number(sectionId) : undefined,
      });
    },
  });
  const data = timetableQuery.data;
  const schoolData = data && 'classes' in data ? data : null;
  const studentData = data && 'student' in data ? data : null;
  const teacherData = data && 'teacher' in data ? data : null;
  const days = data?.days ?? [];
  const today = new Date()
    .toLocaleDateString('en-US', { weekday: 'long' })
    .toLowerCase();
  const visibleDays =
    view === 'today'
      ? days.filter((day) => day.day_of_week.toLowerCase() === today)
      : days;
  const sections = schoolData?.sections.filter(
    (section) => String(section.class_id) === classId,
  ) ?? [];
  const periods = visibleDays.flatMap((day) => day.periods);
  const canManage =
    schoolView
    && (role === 'school-admin' || role === 'principal')
    && schoolData?.can_manage === true;
  const deletePeriod = useMutation({
    mutationFn: (periodId: number) => academicApi.deleteTimetablePeriod(periodId),
    onSuccess: async () => {
      setDeletingPeriod(null);
      setDeleteError('');
      await queryClient.invalidateQueries({ queryKey: ['academic', 'timetable'] });
    },
    onError: (error) => {
      setDeleteError(
        schoolSetupErrorMessage(error, 'The timetable period could not be removed. Try again.'),
      );
    },
  });

  const openPeriodEditor = (period?: TimetablePeriod) => {
    if (!classId) return;
    router.push({
      pathname: '/timetable-form',
      params: {
        class_id: classId,
        section_id: sectionId,
        day_of_week: view === 'today' ? today : 'monday',
        ...(period ? { period_id: String(period.id) } : {}),
      },
    });
  };

  return (
    <View style={styles.content}>
      <View style={styles.intro}>
        <View style={styles.introIcon}>
          <CalendarDays color={colors.royalBlue} size={21} />
        </View>
        <View style={styles.introText}>
          <Text style={styles.title}>
            {view === 'today' ? "Today's timetable" : 'Weekly timetable'}
          </Text>
          <Text style={styles.subtitle}>
            {role === 'student'
              ? studentData?.student
                ? [studentData.student.class, studentData.student.section]
                    .filter(Boolean)
                    .join(' · ') || studentData.student.full_name
                : 'Your scheduled lessons'
              : role === 'teacher'
                ? teacherData?.teacher?.full_name ?? 'Your assigned lessons'
                : 'View the school schedule by class and section'}
          </Text>
        </View>
      </View>

      {schoolView ? (
        <View style={styles.filters}>
          <AcademicSelectField
            label="Class"
            value={classId}
            placeholder="Select a class"
            options={
              schoolData?.classes.map((schoolClass) => ({
                value: String(schoolClass.id),
                label: schoolClass.name,
              })) ?? []
            }
            onChange={(value) => {
              setClassId(value);
              setSectionId('');
            }}
            disabled={timetableQuery.isPending || !schoolData?.classes.length}
          />
          <AcademicSelectField
            label="Section"
            value={sectionId}
            placeholder="All sections"
            options={[
              { value: '', label: 'All sections' },
              ...sections.map((section) => ({
                value: String(section.id),
                label: section.name,
              })),
            ]}
            onChange={setSectionId}
            disabled={!classId || timetableQuery.isPending}
          />
        </View>
      ) : null}

      {schoolView ? (
        <View style={styles.actions}>
          {canManage ? (
            <AppButton
              label="Add period"
              onPress={() => openPeriodEditor()}
              disabled={!classId}
              style={styles.actionButton}
            />
          ) : null}
          <AppButton
            label="Teacher schedules"
            variant="secondary"
            onPress={() => router.push('/teacher-schedules')}
            style={styles.actionButton}
          />
        </View>
      ) : null}

      <View style={styles.viewSwitch}>
        {(['today', 'week'] as const).map((option) => (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected: view === option }}
            key={option}
            onPress={() => setView(option)}
            style={[styles.viewOption, view === option ? styles.viewOptionSelected : null]}
          >
            <Text
              style={[
                styles.viewOptionText,
                view === option ? styles.viewOptionTextSelected : null,
              ]}
            >
              {option === 'today' ? 'Today' : 'This week'}
            </Text>
          </Pressable>
        ))}
      </View>

      {timetableQuery.isPending ? (
        <View style={[cardSurface, styles.stateCard]}>
          <ActivityIndicator color={colors.royalBlue} />
          <Text style={styles.stateText}>Loading timetable…</Text>
        </View>
      ) : timetableQuery.isError ? (
        <Pressable
          accessibilityRole="button"
          onPress={() => void timetableQuery.refetch()}
          style={[cardSurface, styles.stateCard]}
        >
          <AlertCircle color={colors.error} size={22} />
          <Text style={styles.stateTitle}>Timetable unavailable</Text>
          <Text style={styles.stateText}>Tap to try again.</Text>
        </Pressable>
      ) : role === 'student' && studentData && !studentData.linked ? (
        <View style={[cardSurface, styles.stateCard]}>
          <Text style={styles.stateTitle}>Student profile not linked</Text>
          <Text style={styles.stateText}>
            Your school administrator can link your account to your student profile.
          </Text>
        </View>
      ) : role === 'teacher' && teacherData && !teacherData.linked ? (
        <View style={[cardSurface, styles.stateCard]}>
          <Text style={styles.stateTitle}>Staff profile not linked</Text>
          <Text style={styles.stateText}>
            Contact your school administrator to link your staff account.
          </Text>
        </View>
      ) : schoolView && !classId ? (
        <View style={[cardSurface, styles.stateCard]}>
          <Text style={styles.stateTitle}>Select a class</Text>
          <Text style={styles.stateText}>
            Choose a class above to view its schedule.
          </Text>
        </View>
      ) : visibleDays.length === 0 || periods.length === 0 ? (
        <View style={[cardSurface, styles.stateCard]}>
          <Text style={styles.stateTitle}>
            {view === 'today' ? 'No lessons scheduled today' : 'No timetable available'}
          </Text>
          <Text style={styles.stateText}>
            {view === 'today'
              ? 'Switch to This week to see the full schedule.'
              : 'There are no scheduled lessons to display.'}
          </Text>
        </View>
      ) : (
        <View style={styles.schedule}>
          {visibleDays.map((day, dayIndex) => (
            <ScheduleDay
              key={day.day_of_week}
              day={day}
              index={dayIndex}
              editable={canManage}
              onEdit={openPeriodEditor}
              onDelete={(period) => {
                setDeletingPeriod(period);
                setDeleteError('');
              }}
            />
          ))}
        </View>
      )}
      {deleteError ? (
        <View accessibilityRole="alert" style={styles.deleteError}>
          <AlertCircle color={colors.error} size={18} />
          <Text style={styles.deleteErrorText}>{deleteError}</Text>
        </View>
      ) : null}
      {deletingPeriod ? (
        <Modal
          animationType="fade"
          onRequestClose={() => setDeletingPeriod(null)}
          transparent
          visible
        >
          <View style={styles.confirmOverlay}>
            <Pressable
              accessibilityLabel="Close confirmation"
              accessibilityRole="button"
              onPress={() => setDeletingPeriod(null)}
              style={StyleSheet.absoluteFill}
            />
            <View style={[cardSurface, styles.confirmCard]}>
              <Text style={styles.confirmTitle}>Remove timetable period?</Text>
              <Text style={styles.confirmText}>
                {deletingPeriod.subject ?? 'This period'} on{' '}
                {capitalize(deletingPeriod.day_of_week)} at{' '}
                {formatTime(deletingPeriod.start_time)} will be permanently removed.
              </Text>
              {deleteError ? (
                <Text accessibilityRole="alert" style={styles.deleteErrorText}>
                  {deleteError}
                </Text>
              ) : null}
              <View style={styles.confirmActions}>
                <AppButton
                  label="Cancel"
                  variant="secondary"
                  disabled={deletePeriod.isPending}
                  onPress={() => setDeletingPeriod(null)}
                  style={styles.confirmButton}
                />
                <AppButton
                  label="Remove"
                  loading={deletePeriod.isPending}
                  onPress={() => deletePeriod.mutate(deletingPeriod.id)}
                  style={styles.confirmButton}
                />
              </View>
            </View>
          </View>
        </Modal>
      ) : null}
    </View>
  );
}

export function ScheduleDay({
  day,
  index,
  editable = false,
  onEdit,
  onDelete,
}: {
  day: TimetableDay;
  index: number;
  editable?: boolean;
  onEdit?: (period: TimetablePeriod) => void;
  onDelete?: (period: TimetablePeriod) => void;
}) {
  const tone = iconTones[index % iconTones.length];

  return (
    <View style={styles.dayGroup}>
      <View style={styles.dayHeading}>
        <View style={[styles.dayMarker, { backgroundColor: tone.backgroundColor }]}>
          <CalendarDays color={tone.color} size={17} />
        </View>
        <Text style={styles.dayTitle}>{capitalize(day.day_of_week)}</Text>
        <Text style={styles.periodCount}>
          {day.periods.length} {day.periods.length === 1 ? 'period' : 'periods'}
        </Text>
      </View>
      {day.periods.length === 0 ? (
        <Text style={styles.noPeriods}>No periods scheduled.</Text>
      ) : (
        day.periods.map((period) => (
          <PeriodCard
            key={period.id}
            period={period}
            editable={editable}
            onEdit={onEdit}
            onDelete={onDelete}
          />
        ))
      )}
    </View>
  );
}

export function PeriodCard({
  period,
  editable = false,
  onEdit,
  onDelete,
}: {
  period: TimetablePeriod;
  editable?: boolean;
  onEdit?: (period: TimetablePeriod) => void;
  onDelete?: (period: TimetablePeriod) => void;
}) {
  const details = [period.class, period.section, period.teacher].filter(Boolean);

  return (
    <View style={[cardSurface, styles.periodCard]}>
      <View style={styles.periodTop}>
        <Text style={styles.subject}>{period.subject ?? 'Class period'}</Text>
        <View style={styles.timePill}>
          <Clock3 color={colors.royalBlue} size={14} />
          <Text style={styles.timeText}>
            {formatTime(period.start_time)} – {formatTime(period.end_time)}
          </Text>
        </View>
      </View>
      {details.length ? <Text style={styles.periodDetails}>{details.join(' · ')}</Text> : null}
      {period.room ? (
        <View style={styles.roomLine}>
          <MapPin color={colors.textSecondary} size={14} />
          <Text style={styles.roomText}>{period.room}</Text>
        </View>
      ) : null}
      {period.notes ? <Text style={styles.periodDetails}>{period.notes}</Text> : null}
      {editable ? (
        <View style={styles.periodActions}>
          <Pressable
            accessibilityLabel={`Edit ${period.subject ?? 'period'}`}
            accessibilityRole="button"
            onPress={() => onEdit?.(period)}
            style={styles.periodAction}
          >
            <Pencil color={colors.royalBlue} size={16} />
            <Text style={styles.periodActionText}>Edit</Text>
          </Pressable>
          <Pressable
            accessibilityLabel={`Remove ${period.subject ?? 'period'}`}
            accessibilityRole="button"
            onPress={() => onDelete?.(period)}
            style={styles.periodAction}
          >
            <Trash2 color={colors.error} size={16} />
            <Text style={[styles.periodActionText, styles.deleteActionText]}>
              Remove
            </Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

function formatTime(value: string) {
  const [hourPart, minutePart] = value.split(':');
  const hour = Number(hourPart);
  if (!Number.isFinite(hour) || minutePart === undefined) return value;
  const period = hour >= 12 ? 'PM' : 'AM';
  const displayHour = hour % 12 || 12;
  return `${displayHour}:${minutePart.slice(0, 2)} ${period}`;
}

function capitalize(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

const styles = StyleSheet.create({
  content: {
    gap: spacing.lg,
  },
  intro: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  introIcon: {
    width: 46,
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.md,
    backgroundColor: colors.blueTint,
  },
  introText: {
    flex: 1,
    gap: 3,
  },
  title: {
    color: colors.textPrimary,
    fontSize: 19,
    fontWeight: '700',
  },
  subtitle: {
    color: colors.textSecondary,
    fontSize: 12,
    lineHeight: 18,
  },
  filters: {
    gap: spacing.md,
  },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  actionButton: {
    flex: 1,
  },
  viewSwitch: {
    height: 47,
    flexDirection: 'row',
    padding: 4,
    borderRadius: radii.md,
    backgroundColor: colors.border,
    flexGrow: 0,
    flexShrink: 0,
  },
  viewOption: {
    flex: 1,
    height: 39,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.sm,
  },
  viewOptionSelected: {
    backgroundColor: colors.white,
  },
  viewOptionText: {
    color: colors.textSecondary,
    fontSize: 13,
    fontWeight: '600',
  },
  viewOptionTextSelected: {
    color: colors.navy,
  },
  stateCard: {
    minHeight: 132,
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
  schedule: {
    gap: spacing.lg,
  },
  dayGroup: {
    gap: spacing.sm,
  },
  dayHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  dayMarker: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.sm,
  },
  dayTitle: {
    flex: 1,
    color: colors.textPrimary,
    fontSize: 16,
    fontWeight: '700',
  },
  periodCount: {
    color: colors.textSecondary,
    fontSize: 11,
  },
  noPeriods: {
    paddingHorizontal: spacing.sm,
    color: colors.textSecondary,
    fontSize: 13,
  },
  periodCard: {
    gap: spacing.xs,
    padding: spacing.md,
    borderRadius: radii.md,
  },
  periodTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  subject: {
    flex: 1,
    color: colors.navy,
    fontSize: 15,
    fontWeight: '700',
  },
  timePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderRadius: radii.pill,
    backgroundColor: colors.blueTint,
  },
  timeText: {
    color: colors.royalBlue,
    fontSize: 11,
    fontWeight: '700',
  },
  periodDetails: {
    color: colors.textSecondary,
    fontSize: 12,
  },
  roomLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginTop: spacing.xs,
  },
  roomText: {
    color: colors.textSecondary,
    fontSize: 12,
  },
  periodActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: spacing.md,
    marginTop: spacing.xs,
  },
  periodAction: {
    minHeight: 34,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: spacing.xs,
  },
  periodActionText: {
    color: colors.royalBlue,
    fontSize: 11,
    fontWeight: '700',
  },
  deleteActionText: {
    color: colors.error,
  },
  deleteError: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: '#F2BBBB',
    borderRadius: radii.md,
    backgroundColor: '#FFF1F1',
  },
  deleteErrorText: {
    flex: 1,
    color: colors.error,
    fontSize: 12,
    lineHeight: 18,
  },
  confirmOverlay: {
    flex: 1,
    justifyContent: 'center',
    padding: spacing.lg,
    backgroundColor: 'rgba(11, 24, 48, 0.48)',
  },
  confirmCard: {
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radii.lg,
  },
  confirmTitle: {
    color: colors.textPrimary,
    fontSize: 17,
    fontWeight: '700',
  },
  confirmText: {
    color: colors.textSecondary,
    fontSize: 13,
    lineHeight: 19,
  },
  confirmActions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  confirmButton: {
    flex: 1,
  },
});
