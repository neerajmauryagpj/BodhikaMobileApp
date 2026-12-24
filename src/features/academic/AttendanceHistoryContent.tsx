import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { AlertCircle, CalendarDays } from 'lucide-react-native';
import {
  academicApi,
  type AttendanceCalendarEntry,
  type AttendanceMonth,
  type AttendanceStatus,
  type ParentAttendanceData,
  type StudentAttendanceData,
} from '@/core/api/academic-api';
import { cardSurface } from '@/design-system/card-style';
import { colors, radii, spacing } from '@/design-system/tokens';
import type { PortalRole } from '@/features/portal/portal-content';

const statusColors: Record<AttendanceStatus | 'holiday', { background: string; foreground: string }> = {
  present: { background: '#E8F7EF', foreground: '#16834A' },
  absent: { background: '#FDECEC', foreground: '#C73C3C' },
  late: { background: '#FFF4DF', foreground: '#A96800' },
  half_day: { background: '#EAF0FF', foreground: '#3559B7' },
  leave: { background: '#F3E8FF', foreground: '#7E22CE' },
  holiday: { background: '#F0F2F5', foreground: '#677386' },
};

const statusLabels: Record<AttendanceStatus | 'holiday', string> = {
  present: 'Present',
  absent: 'Absent',
  late: 'Late',
  half_day: 'Half day',
  leave: 'Leave',
  holiday: 'Holiday',
};
type AttendanceHistoryData = ParentAttendanceData | StudentAttendanceData;

export function AttendanceHistoryContent({ role }: { role: PortalRole }) {
  const attendanceQuery = useQuery<AttendanceHistoryData>({
    queryKey: ['academic', 'attendance-history', role],
    queryFn: async (): Promise<AttendanceHistoryData> =>
      role === 'parent'
        ? academicApi.parentAttendance()
        : academicApi.studentAttendance(),
  });
  const data = attendanceQuery.data;
  const studentData = data && 'student' in data ? data : null;
  const parentData = data && 'children' in data ? data : null;

  if (attendanceQuery.isPending) {
    return (
      <View style={[cardSurface, styles.stateCard]}>
        <ActivityIndicator color={colors.royalBlue} />
        <Text style={styles.stateText}>Loading attendance…</Text>
      </View>
    );
  }

  if (attendanceQuery.isError) {
    return (
      <Pressable
        accessibilityRole="button"
        onPress={() => void attendanceQuery.refetch()}
        style={[cardSurface, styles.stateCard]}
      >
        <AlertCircle color={colors.error} size={22} />
        <Text style={styles.stateTitle}>Attendance unavailable</Text>
        <Text style={styles.stateText}>Tap to try again.</Text>
      </Pressable>
    );
  }

  if (role === 'student' && studentData) {
    if (!studentData.linked) {
      return <LinkedAccountNotice role="student" />;
    }

    return (
      <View style={styles.content}>
        {studentData.student ? (
          <View style={[cardSurface, styles.profileCard]}>
            <Text style={styles.profileName}>{studentData.student.full_name}</Text>
            <Text style={styles.profileDetails}>
              {[studentData.student.class, studentData.student.section]
                .filter(Boolean)
                .join(' · ') || 'Student attendance'}
            </Text>
          </View>
        ) : null}
        <AttendanceMonths months={studentData.months} />
      </View>
    );
  }

  if (role === 'parent' && parentData) {
    if (!parentData.linked) {
      return <LinkedAccountNotice role="parent" />;
    }
    if (parentData.children.length === 0) {
      return (
        <EmptyNotice
          title="No linked children"
          description="Ask your school administrator to link your parent account to your child’s student profile."
        />
      );
    }

    return (
      <View style={styles.content}>
        {parentData.children.map((child) => (
          <View key={child.id} style={styles.childSection}>
            <View style={[cardSurface, styles.profileCard]}>
              <Text style={styles.profileName}>{child.full_name}</Text>
              <Text style={styles.profileDetails}>
                {[child.class, child.section].filter(Boolean).join(' · ') ||
                  'Student attendance'}
              </Text>
            </View>
            <AttendanceMonths months={child.months} />
          </View>
        ))}
      </View>
    );
  }

  return (
    <EmptyNotice
      title="Attendance history unavailable"
      description="Your attendance records could not be loaded."
    />
  );
}

function LinkedAccountNotice({ role }: { role: PortalRole }) {
  return (
    <EmptyNotice
      title={role === 'parent' ? 'Parent account not linked' : 'Student profile not linked'}
      description={
        role === 'parent'
          ? 'Your school administrator can link your account to your child’s student profile.'
          : 'Your school administrator can link your account to your student profile.'
      }
    />
  );
}

function AttendanceMonths({ months }: { months: AttendanceMonth[] }) {
  if (months.length === 0) {
    return (
      <EmptyNotice
        title="No attendance history yet"
        description="There are no attendance records in the available history period."
      />
    );
  }

  return (
    <View style={styles.monthList}>
      <View style={styles.historyHeading}>
        <View>
          <Text style={styles.historyTitle}>Attendance history</Text>
          <Text style={styles.historySubtitle}>
            Status by day for the available history period
          </Text>
        </View>
      </View>
      {months.map((month) => (
        <AttendanceMonthCard key={month.month} month={month} />
      ))}
      <View style={styles.legend}>
        {(['present', 'absent', 'late', 'half_day', 'leave', 'holiday'] as const).map((status) => (
          <View key={status} style={styles.legendItem}>
            <View
              style={[
                styles.legendDot,
                { backgroundColor: statusColors[status].foreground },
              ]}
            />
            <Text style={styles.legendText}>{statusLabels[status]}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

function AttendanceMonthCard({ month }: { month: AttendanceMonth }) {
  const dateEntries = new Map(
    month.calendar.map((entry) => [entry.date, entry]),
  );
  const [yearText, monthText] = month.month.split('-');
  const year = Number(yearText);
  const monthNumber = Number(monthText);
  const firstDay = new Date(year, monthNumber - 1, 1).getDay();
  const daysInMonth = new Date(year, monthNumber, 0).getDate();
  const totalCells = Math.ceil((firstDay + daysInMonth) / 7) * 7;

  return (
    <View style={[cardSurface, styles.monthCard]}>
      <View style={styles.monthHeader}>
        <View style={styles.monthTitleWrap}>
          <View style={styles.monthIcon}>
            <CalendarDays color={colors.royalBlue} size={17} />
          </View>
          <View>
            <Text style={styles.monthTitle}>{month.label}</Text>
            <Text style={styles.monthSummary}>
              {month.present} present · {month.absent} absent · {month.late} late · {month.leave} leave
            </Text>
          </View>
        </View>
        <Text style={styles.percentage}>{month.percentage}%</Text>
      </View>

      <View style={styles.weekdays}>
        {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((day, index) => (
          <Text key={`${day}-${index}`} style={styles.weekday}>
            {day}
          </Text>
        ))}
      </View>
      <View style={styles.calendarGrid}>
        {Array.from({ length: totalCells }, (_, index) => {
          const dateNumber = index - firstDay + 1;
          if (dateNumber < 1 || dateNumber > daysInMonth) {
            return <View key={`blank-${index}`} style={styles.dateCell} />;
          }

          const date = `${yearText}-${monthText}-${String(dateNumber).padStart(2, '0')}`;
          const entry = dateEntries.get(date);
          return (
            <CalendarDate
              key={date}
              day={dateNumber}
              entry={entry}
            />
          );
        })}
      </View>
    </View>
  );
}

function CalendarDate({
  day,
  entry,
}: {
  day: number;
  entry?: AttendanceCalendarEntry;
}) {
  const tone = entry ? statusColors[entry.status] : null;

  return (
    <View style={styles.dateCell}>
      <View
        accessibilityLabel={entry ? `${day}: ${statusLabels[entry.status]}` : undefined}
        style={[
          styles.dateCircle,
          tone ? { backgroundColor: tone.background } : null,
        ]}
      >
        <Text style={[styles.dateText, tone ? { color: tone.foreground } : null]}>
          {day}
        </Text>
      </View>
    </View>
  );
}

function EmptyNotice({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <View style={[cardSurface, styles.stateCard]}>
      <CalendarDays color={colors.royalBlue} size={22} />
      <Text style={styles.stateTitle}>{title}</Text>
      <Text style={styles.stateText}>{description}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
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
  profileCard: {
    gap: spacing.xs,
    padding: spacing.md,
    borderRadius: radii.md,
  },
  profileName: {
    color: colors.navy,
    fontSize: 16,
    fontWeight: '700',
  },
  profileDetails: {
    color: colors.textSecondary,
    fontSize: 12,
  },
  monthList: {
    gap: spacing.md,
  },
  historyHeading: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  historyTitle: {
    color: colors.textPrimary,
    fontSize: 18,
    fontWeight: '700',
  },
  historySubtitle: {
    marginTop: 3,
    color: colors.textSecondary,
    fontSize: 12,
  },
  monthCard: {
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radii.lg,
  },
  monthHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  monthTitleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flex: 1,
  },
  monthIcon: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.sm,
    backgroundColor: colors.blueTint,
  },
  monthTitle: {
    color: colors.textPrimary,
    fontSize: 14,
    fontWeight: '700',
  },
  monthSummary: {
    marginTop: 2,
    color: colors.textSecondary,
    fontSize: 10,
  },
  percentage: {
    color: colors.royalBlue,
    fontSize: 16,
    fontWeight: '800',
  },
  weekdays: {
    flexDirection: 'row',
  },
  weekday: {
    width: `${100 / 7}%`,
    color: colors.textSecondary,
    fontSize: 10,
    fontWeight: '700',
    textAlign: 'center',
  },
  calendarGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dateCell: {
    width: `${100 / 7}%`,
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateCircle: {
    width: 31,
    height: 31,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.pill,
  },
  dateText: {
    color: colors.textPrimary,
    fontSize: 11,
    fontWeight: '600',
  },
  legend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    paddingHorizontal: spacing.xs,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: radii.pill,
  },
  legendText: {
    color: colors.textSecondary,
    fontSize: 10,
  },
  childSection: {
    gap: spacing.md,
  },
});
