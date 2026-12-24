import { Alert, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { BookOpen, ClipboardList, Download, FileText } from 'lucide-react-native';
import { cardSurface, iconTones } from '@/design-system/card-style';
import { colors, radii, spacing } from '@/design-system/tokens';
import {
  learningApi,
  type HomeworkRecord,
  type LessonPlanRecord,
  type SyllabusRecord,
} from '@/core/api/learning-api';
import { schoolSetupErrorMessage } from '@/features/school-setup/school-setup-error';
import type { PortalRole } from '@/features/portal/portal-content';
import { useAuthStore } from '@/stores/auth-store';

interface FamilyChildLearning {
  id: number;
  full_name: string;
  class: string | null;
  section: string | null;
  homework: HomeworkRecord[];
  lesson_plans: LessonPlanRecord[];
  syllabi: SyllabusRecord[];
}

export function LearningPortalContent({ role }: { role: PortalRole }) {
  const userId = useAuthStore((state) => state.user?.id);
  const studentQuery = useQuery({
    queryKey: ['learning', 'student', userId],
    queryFn: learningApi.studentLearning,
    enabled: role === 'student',
  });
  const parentQuery = useQuery({
    queryKey: ['learning', 'parent', userId],
    queryFn: learningApi.parentLearning,
    enabled: role === 'parent',
  });
  const query = role === 'student' ? studentQuery : parentQuery;
  const error = query.error;

  if (query.isPending) {
    return <LearningState title="Loading learning records" description="Loading assignments and class resources…" />;
  }
  if (error) {
    return (
      <LearningState
        title="Learning records unavailable"
        description={schoolSetupErrorMessage(error, 'Please try again later.')}
        onRetry={() => void query.refetch()}
      />
    );
  }

  const studentData = studentQuery.data;
  const parentData = parentQuery.data;
  const children: FamilyChildLearning[] = role === 'student'
    ? studentData?.linked && studentData.student
      ? [{
          ...studentData.student,
          homework: studentData.homework,
          lesson_plans: studentData.lesson_plans,
          syllabi: studentData.syllabi,
        }]
      : []
    : (parentData?.linked ? parentData.children : []);

  if (children.length === 0) {
    return (
      <LearningState
        title="No linked student record"
        description="Learning records are shown only for the student account or children linked to your school profile."
      />
    );
  }

  return (
    <View style={styles.children}>
      {children.map((child, childIndex) => (
        <View key={child.id} style={styles.childSection}>
          <View style={styles.childHeading}>
            <Text style={styles.childName}>{child.full_name}</Text>
            <Text style={styles.childMeta}>
              {[child.class, child.section].filter(Boolean).join(' · ') || 'Class details unavailable'}
            </Text>
          </View>
          <FamilyHomework records={child.homework} toneIndex={childIndex} />
          <FamilyLessonPlans records={child.lesson_plans} toneIndex={childIndex} />
          <FamilySyllabi records={child.syllabi} toneIndex={childIndex} />
        </View>
      ))}
    </View>
  );
}

function FamilyHomework({ records, toneIndex }: { records: HomeworkRecord[]; toneIndex: number }) {
  return (
    <View style={styles.group}>
      <Text style={styles.groupTitle}>Homework</Text>
      {records.length === 0 ? (
        <Text style={styles.emptyText}>No active homework assigned.</Text>
      ) : records.map((record, index) => {
        const tone = iconTones[(toneIndex + index) % iconTones.length];
        return (
          <View key={record.id} style={[cardSurface, styles.recordCard]}>
            <View style={[styles.recordIcon, { backgroundColor: tone.backgroundColor }]}>
              <ClipboardList color={tone.color} size={17} />
            </View>
            <View style={styles.recordCopy}>
              <Text style={styles.recordTitle}>{record.title}</Text>
              <Text style={styles.recordMeta}>
                {[record.subject?.name, record.due_date ? `Due ${formatDate(record.due_date)}` : null]
                  .filter(Boolean)
                  .join(' · ')}
              </Text>
              {record.description ? <Text style={styles.description}>{record.description}</Text> : null}
              {record.attachment_url ? (
                <FileAction label="Open attachment" url={record.attachment_url} />
              ) : null}
            </View>
          </View>
        );
      })}
    </View>
  );
}

function FamilyLessonPlans({ records, toneIndex }: { records: LessonPlanRecord[]; toneIndex: number }) {
  return (
    <View style={styles.group}>
      <Text style={styles.groupTitle}>Approved lesson plans</Text>
      {records.length === 0 ? (
        <Text style={styles.emptyText}>No approved lesson plans available.</Text>
      ) : records.map((record, index) => {
        const tone = iconTones[(toneIndex + index + 1) % iconTones.length];
        return (
          <View key={record.id} style={[cardSurface, styles.recordCard]}>
            <View style={[styles.recordIcon, { backgroundColor: tone.backgroundColor }]}>
              <BookOpen color={tone.color} size={17} />
            </View>
            <View style={styles.recordCopy}>
              <Text style={styles.recordTitle}>{record.title}</Text>
              <Text style={styles.recordMeta}>
                {[record.subject?.name, `Week of ${formatDate(record.week_start)}`].join(' · ')}
              </Text>
              {record.objectives ? <Text style={styles.description}>{record.objectives}</Text> : null}
              {record.content ? <Text style={styles.description}>{record.content}</Text> : null}
            </View>
          </View>
        );
      })}
    </View>
  );
}

function FamilySyllabi({ records, toneIndex }: { records: SyllabusRecord[]; toneIndex: number }) {
  return (
    <View style={styles.group}>
      <Text style={styles.groupTitle}>Syllabus progress</Text>
      {records.length === 0 ? (
        <Text style={styles.emptyText}>No syllabus records available.</Text>
      ) : records.map((record, index) => {
        const tone = iconTones[(toneIndex + index + 2) % iconTones.length];
        return (
          <View key={record.id} style={[cardSurface, styles.syllabusCard]}>
            <View style={styles.syllabusHeading}>
              <View style={[styles.recordIcon, { backgroundColor: tone.backgroundColor }]}>
                <FileText color={tone.color} size={17} />
              </View>
              <View style={styles.recordCopy}>
                <Text style={styles.recordTitle}>{record.title}</Text>
                <Text style={styles.recordMeta}>
                  {[record.subject?.name, record.academic_year].join(' · ')}
                </Text>
              </View>
              <Text style={styles.progressValue}>{Math.round(record.completion_percent)}%</Text>
            </View>
            <View style={styles.progressTrack}>
              <View style={[styles.progressFill, { width: `${Math.min(100, Math.max(0, record.completion_percent))}%` }]} />
            </View>
            {record.file_url ? <FileAction label="Open syllabus PDF" url={record.file_url} /> : null}
          </View>
        );
      })}
    </View>
  );
}

function FileAction({ label, url }: { label: string; url: string }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => {
        void Linking.openURL(url).catch(() => {
          Alert.alert('Unable to open file', 'The file could not be opened on this device.');
        });
      }}
      style={styles.fileAction}
    >
      <Download color={colors.royalBlue} size={14} />
      <Text style={styles.fileActionText}>{label}</Text>
    </Pressable>
  );
}

function LearningState({
  title,
  description,
  onRetry,
}: {
  title: string;
  description: string;
  onRetry?: () => void;
}) {
  return (
    <View style={[cardSurface, styles.stateCard]}>
      <BookOpen color={colors.royalBlue} size={22} />
      <Text style={styles.stateTitle}>{title}</Text>
      <Text style={styles.stateText}>{description}</Text>
      {onRetry ? (
        <Pressable accessibilityRole="button" onPress={onRetry} style={styles.retryButton}>
          <Text style={styles.retryLabel}>Try again</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

function formatDate(value: string): string {
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}

const styles = StyleSheet.create({
  children: { gap: spacing.xl },
  childSection: { gap: spacing.md },
  childHeading: { gap: 3, paddingBottom: spacing.xs },
  childName: { color: colors.textPrimary, fontSize: 16, fontWeight: '700' },
  childMeta: { color: colors.textSecondary, fontSize: 12 },
  group: { gap: spacing.sm },
  groupTitle: { color: colors.textPrimary, fontSize: 14, fontWeight: '700' },
  emptyText: { color: colors.textSecondary, fontSize: 12, lineHeight: 18 },
  recordCard: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm, padding: spacing.md, borderRadius: radii.lg },
  recordIcon: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center', borderRadius: radii.sm },
  recordCopy: { flex: 1, gap: 4 },
  recordTitle: { color: colors.textPrimary, fontSize: 13, fontWeight: '700' },
  recordMeta: { color: colors.textSecondary, fontSize: 11 },
  description: { color: colors.textPrimary, fontSize: 12, lineHeight: 17, marginTop: 2 },
  fileAction: { minHeight: 34, flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', marginTop: spacing.xs },
  fileActionText: { color: colors.royalBlue, fontSize: 12, fontWeight: '700' },
  syllabusCard: { gap: spacing.md, padding: spacing.md, borderRadius: radii.lg },
  syllabusHeading: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  progressValue: { color: colors.royalBlue, fontSize: 14, fontWeight: '800' },
  progressTrack: { height: 6, overflow: 'hidden', borderRadius: radii.pill, backgroundColor: colors.border },
  progressFill: { height: '100%', borderRadius: radii.pill, backgroundColor: colors.royalBlue },
  stateCard: { alignItems: 'center', gap: spacing.sm, padding: spacing.xl, borderRadius: radii.lg },
  stateTitle: { color: colors.textPrimary, fontSize: 15, fontWeight: '700', textAlign: 'center' },
  stateText: { color: colors.textSecondary, fontSize: 13, lineHeight: 19, textAlign: 'center' },
  retryButton: { minHeight: 40, justifyContent: 'center', paddingHorizontal: spacing.md },
  retryLabel: { color: colors.royalBlue, fontSize: 13, fontWeight: '700' },
});
