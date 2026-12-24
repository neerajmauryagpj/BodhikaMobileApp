import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { AlertCircle, Award } from 'lucide-react-native';
import {
  examinationApi,
  type ParentResultsData,
  type PublishedExamResult,
  type StudentResultsData,
} from '@/core/api/examination-api';
import { cardSurface } from '@/design-system/card-style';
import { colors, radii, spacing } from '@/design-system/tokens';
import type { PortalRole } from '@/features/portal/portal-content';

export function ExaminationResultsContent({ role }: { role: PortalRole }) {
  const resultsQuery = useQuery<StudentResultsData | ParentResultsData>({
    queryKey: ['academic', 'published-results', role],
    queryFn: () => role === 'parent'
      ? examinationApi.parentResults()
      : examinationApi.studentResults(),
  });

  if (resultsQuery.isPending) {
    return (
      <View style={[cardSurface, styles.stateCard]}>
        <ActivityIndicator color={colors.royalBlue} />
        <Text style={styles.stateText}>Loading published results…</Text>
      </View>
    );
  }

  if (resultsQuery.isError) {
    return (
      <Pressable
        accessibilityRole="button"
        onPress={() => void resultsQuery.refetch()}
        style={[cardSurface, styles.stateCard]}
      >
        <AlertCircle color={colors.error} size={22} />
        <Text style={styles.stateTitle}>Results unavailable</Text>
        <Text style={styles.stateText}>Tap to try again.</Text>
      </Pressable>
    );
  }

  const data = resultsQuery.data;
  if (!data?.linked) {
    return (
      <EmptyResults
        title={role === 'parent' ? 'Parent account not linked' : 'Student profile not linked'}
        description="Ask your school administrator to link the account to the correct school profile."
      />
    );
  }

  if ('student' in data) {
    return (
      <View style={styles.content}>
        {data.student ? (
          <View style={[cardSurface, styles.profileCard]}>
            <Text style={styles.studentName}>{data.student.full_name}</Text>
            <Text style={styles.studentDetails}>
              {[data.student.class, data.student.section].filter(Boolean).join(' · ') || 'Examination report'}
            </Text>
          </View>
        ) : null}
        <ExamResultList exams={data.exams} />
      </View>
    );
  }

  if (data.children.length === 0) {
    return (
      <EmptyResults
        title="No linked children"
        description="Ask your school administrator to link your parent account to your child’s student profile."
      />
    );
  }

  return (
    <View style={styles.content}>
      {data.children.map((child) => (
        <View key={child.id} style={styles.childSection}>
          <View style={[cardSurface, styles.profileCard]}>
            <Text style={styles.studentName}>{child.full_name}</Text>
            <Text style={styles.studentDetails}>
              {[child.class, child.section].filter(Boolean).join(' · ') || 'Examination report'}
            </Text>
          </View>
          <ExamResultList exams={child.exams} />
        </View>
      ))}
    </View>
  );
}

function ExamResultList({ exams }: { exams: PublishedExamResult[] }) {
  if (exams.length === 0) {
    return (
      <EmptyResults
        title="No published results yet"
        description="Results will appear here after the school publishes an examination."
      />
    );
  }

  return (
    <View style={styles.content}>
      {exams.map((exam) => (
        <View key={exam.id} style={[cardSurface, styles.examCard]}>
          <View style={styles.examHeader}>
            <View style={styles.examIcon}>
              <Award color={colors.royalBlue} size={19} />
            </View>
            <View style={styles.examHeading}>
              <Text style={styles.examName}>{exam.name}</Text>
              <Text style={styles.examDate}>
                {[exam.start_date, exam.end_date].filter(Boolean).join(' – ') || 'Date not set'}
              </Text>
            </View>
          </View>
          <View style={styles.summary}>
            <SummaryItem label="Score" value={`${exam.summary.marks_obtained} / ${exam.summary.total_marks}`} />
            <SummaryItem label="Percentage" value={`${exam.summary.percentage}%`} />
            <SummaryItem
              label="Average GPA"
              value={exam.summary.average_gpa === null ? '—' : String(exam.summary.average_gpa)}
            />
          </View>
          {exam.summary.failed ? <Text style={styles.failedNotice}>One or more subjects were not passed.</Text> : null}
          <View style={styles.subjectList}>
            {exam.subjects.map((subject) => (
              <View key={subject.subject_id} style={styles.subjectRow}>
                <View style={styles.subjectCopy}>
                  <Text style={styles.subjectName}>{subject.subject}</Text>
                  {subject.is_absent ? <Text style={styles.absentLabel}>Absent</Text> : null}
                </View>
                <Text style={styles.subjectScore}>
                  {subject.marks_obtained === null
                    ? '—'
                    : `${subject.marks_obtained} / ${subject.full_marks}`}
                </Text>
                <Text style={styles.subjectGrade}>{subject.grade ?? '—'}</Text>
              </View>
            ))}
          </View>
        </View>
      ))}
    </View>
  );
}

function SummaryItem({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.summaryItem}>
      <Text style={styles.summaryValue}>{value}</Text>
      <Text style={styles.summaryLabel}>{label}</Text>
    </View>
  );
}

function EmptyResults({ title, description }: { title: string; description: string }) {
  return (
    <View style={[cardSurface, styles.stateCard]}>
      <Award color={colors.royalBlue} size={22} />
      <Text style={styles.stateTitle}>{title}</Text>
      <Text style={styles.stateText}>{description}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: spacing.md,
  },
  childSection: {
    gap: spacing.md,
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
  studentName: {
    color: colors.navy,
    fontSize: 16,
    fontWeight: '700',
  },
  studentDetails: {
    color: colors.textSecondary,
    fontSize: 12,
  },
  examCard: {
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radii.lg,
  },
  examHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  examIcon: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.sm,
    backgroundColor: colors.blueTint,
  },
  examHeading: {
    flex: 1,
    gap: 3,
  },
  examName: {
    color: colors.textPrimary,
    fontSize: 15,
    fontWeight: '700',
  },
  examDate: {
    color: colors.textSecondary,
    fontSize: 11,
  },
  summary: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: colors.border,
  },
  summaryItem: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  summaryValue: {
    color: colors.navy,
    fontSize: 13,
    fontWeight: '800',
  },
  summaryLabel: {
    color: colors.textSecondary,
    fontSize: 10,
    textAlign: 'center',
  },
  failedNotice: {
    color: colors.error,
    fontSize: 12,
    fontWeight: '600',
  },
  subjectList: {
    gap: spacing.xs,
  },
  subjectRow: {
    minHeight: 42,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: '#EEF2F6',
  },
  subjectCopy: {
    flex: 1,
  },
  subjectName: {
    color: colors.textPrimary,
    fontSize: 12,
    fontWeight: '600',
  },
  absentLabel: {
    color: colors.error,
    fontSize: 10,
  },
  subjectScore: {
    minWidth: 76,
    color: colors.textSecondary,
    fontSize: 11,
    textAlign: 'right',
  },
  subjectGrade: {
    minWidth: 30,
    color: colors.navy,
    fontSize: 12,
    fontWeight: '800',
    textAlign: 'right',
  },
});
