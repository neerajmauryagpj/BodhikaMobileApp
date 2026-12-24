import { useEffect, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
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
import { AlertCircle, ChevronLeft, UserRound } from 'lucide-react-native';
import { examinationApi } from '@/core/api/examination-api';
import { AppButton } from '@/design-system/components/AppButton';
import { cardSurface } from '@/design-system/card-style';
import { colors, radii, spacing } from '@/design-system/tokens';
import { AcademicSelectField } from '@/features/academic/AcademicSelectField';
import { schoolSetupErrorMessage } from '@/features/school-setup/school-setup-error';
import { useAuthStore } from '@/stores/auth-store';
import type { MobileRole } from '@/types/auth';

type MarksRole = Extract<MobileRole, 'principal' | 'school-admin' | 'teacher'>;

function isMarksRole(role: MobileRole | undefined): role is MarksRole {
  return role === 'teacher' || role === 'school-admin' || role === 'principal';
}

function scoreKey(studentId: number, subjectId: number): string {
  return `${studentId}:${subjectId}`;
}

export function ExamMarksScreen() {
  const { examId: examIdParam } = useLocalSearchParams<{ examId?: string | string[] }>();
  const examIdText = Array.isArray(examIdParam) ? examIdParam[0] : examIdParam;
  const examId = Number(examIdText);
  const role = useAuthStore((state) => state.user?.role);
  const [sectionId, setSectionId] = useState('');
  const [scores, setScores] = useState<Record<string, string>>({});
  const [absences, setAbsences] = useState<Record<string, boolean>>({});
  const queryClient = useQueryClient();
  const marksQuery = useQuery({
    queryKey: ['academic', 'exam-marks', examId, sectionId],
    queryFn: () => examinationApi.marks(examId, sectionId ? Number(sectionId) : undefined),
    enabled: isMarksRole(role) && Number.isInteger(examId) && examId > 0,
  });
  const sheet = marksQuery.data;

  useEffect(() => {
    if (!sheet) return;
    const nextScores: Record<string, string> = {};
    const nextAbsences: Record<string, boolean> = {};
    for (const student of sheet.students) {
      for (const mark of student.marks) {
        const key = scoreKey(student.id, mark.subject_id);
        nextScores[key] = mark.marks_obtained === null ? '' : String(mark.marks_obtained);
        nextAbsences[key] = mark.is_absent;
      }
    }
    setScores(nextScores);
    setAbsences(nextAbsences);
  }, [sheet]);

  const saveMutation = useMutation({
    mutationFn: () => examinationApi.saveMarks(examId, {
      section_id: sectionId ? Number(sectionId) : null,
      marks: (sheet?.students ?? []).flatMap((student) =>
        (sheet?.subjects ?? []).map((subject) => {
          const key = scoreKey(student.id, subject.id);
          const value = scores[key]?.trim() ?? '';
          return {
            student_id: student.id,
            subject_id: subject.id,
            marks_obtained: absences[key] || value === '' ? null : Number(value),
            is_absent: absences[key] ?? false,
            remarks: student.marks.find((mark) => mark.subject_id === subject.id)?.remarks ?? null,
          };
        }),
      ),
    }),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['academic', 'exam-marks', examId] }),
        queryClient.invalidateQueries({ queryKey: ['academic', 'published-results'] }),
      ]);
    },
  });

  const invalidScores = (sheet?.students ?? []).some((student) =>
    (sheet?.subjects ?? []).some((subject) => {
      const value = scores[scoreKey(student.id, subject.id)]?.trim() ?? '';
      return value !== '' && (!/^\d+(\.\d{1,2})?$/.test(value) || Number(value) > subject.full_marks);
    }),
  );

  if (!isMarksRole(role) || !Number.isInteger(examId) || examId <= 0) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={[cardSurface, styles.stateCard]}>
          <Text style={styles.stateTitle}>Examination unavailable</Text>
          <Text style={styles.stateText}>This examination cannot be opened for your account.</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={['top']} style={styles.safeArea}>
      <StatusBar style="light" />
      <View style={styles.header}>
        <Pressable
          accessibilityLabel="Back to examinations"
          accessibilityRole="button"
          onPress={() => router.back()}
          style={styles.backButton}
        >
          <ChevronLeft color={colors.white} size={22} />
        </Pressable>
        <View style={styles.headerText}>
          <Text style={styles.headerEyebrow}>ACADEMIC</Text>
          <Text style={styles.headerTitle}>Marks & report</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {marksQuery.isPending ? (
          <View style={[cardSurface, styles.stateCard]}>
            <ActivityIndicator color={colors.royalBlue} />
            <Text style={styles.stateText}>Loading examination…</Text>
          </View>
        ) : marksQuery.isError ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => void marksQuery.refetch()}
            style={[cardSurface, styles.stateCard]}
          >
            <AlertCircle color={colors.error} size={22} />
            <Text style={styles.stateTitle}>Examination unavailable</Text>
            <Text style={styles.stateText}>Tap to retry. Access is limited to your school and assigned subjects.</Text>
          </Pressable>
        ) : sheet ? (
          <>
            <View style={[cardSurface, styles.examCard]}>
              <Text style={styles.examTitle}>{sheet.exam.name}</Text>
              <Text style={styles.examDetails}>
                {[sheet.exam.class?.name, sheet.exam.status, sheet.exam.start_date, sheet.exam.end_date]
                  .filter(Boolean)
                  .join(' · ')}
              </Text>
              {sheet.exam.description ? <Text style={styles.examDescription}>{sheet.exam.description}</Text> : null}
            </View>

            {sheet.sections.length > 0 ? (
              <AcademicSelectField
                label="Section"
                value={sectionId}
                placeholder="All assigned sections"
                options={[
                  { value: '', label: 'All assigned sections' },
                  ...sheet.sections.map((section) => ({
                    value: String(section.id),
                    label: section.name,
                  })),
                ]}
                onChange={setSectionId}
                disabled={marksQuery.isFetching}
              />
            ) : null}

            <View style={styles.subjectHeading}>
              <Text style={styles.sectionTitle}>Marks by student</Text>
              <Text style={styles.sectionSubtitle}>
                {sheet.can_enter ? 'Enter marks using each subject’s maximum score.' : 'Read-only review.'}
              </Text>
            </View>

            {sheet.students.length === 0 || sheet.subjects.length === 0 ? (
              <View style={[cardSurface, styles.stateCard]}>
                <Text style={styles.stateTitle}>
                  {sheet.students.length === 0 ? 'No students in this section' : 'No subjects configured'}
                </Text>
                <Text style={styles.stateText}>There are no marks to display for this selection.</Text>
              </View>
            ) : (
              sheet.students.map((student, studentIndex) => (
                <View key={student.id} style={[cardSurface, styles.studentCard]}>
                  <View style={styles.studentHeading}>
                    <View style={styles.studentIcon}>
                      <UserRound color={colors.royalBlue} size={17} />
                    </View>
                    <View style={styles.studentCopy}>
                      <Text style={styles.studentName}>{student.full_name}</Text>
                      <Text style={styles.studentDetails}>
                        {[student.roll_no ? `Roll ${student.roll_no}` : null, student.section?.name]
                          .filter(Boolean)
                          .join(' · ') || `Student ${studentIndex + 1}`}
                      </Text>
                    </View>
                  </View>
                  {sheet.subjects.map((subject) => {
                    const key = scoreKey(student.id, subject.id);
                    return (
                      <View key={subject.id} style={styles.markRow}>
                        <View style={styles.subjectCopy}>
                          <Text style={styles.subjectName}>{subject.name}</Text>
                          <Text style={styles.subjectMaximum}>Out of {subject.full_marks}</Text>
                          {!sheet.can_enter ? (
                            <Text style={styles.existingGrade}>
                              {student.marks.find((mark) => mark.subject_id === subject.id)?.grade ?? 'Not entered'}
                            </Text>
                          ) : null}
                        </View>
                        {sheet.can_enter ? (
                          <View style={styles.markActions}>
                            <Pressable
                              accessibilityRole="button"
                              accessibilityState={{ selected: absences[key] ?? false }}
                              onPress={() => setAbsences((current) => ({ ...current, [key]: !current[key] }))}
                              style={[styles.absentButton, absences[key] ? styles.absentButtonSelected : null]}
                            >
                              <Text style={[styles.absentText, absences[key] ? styles.absentTextSelected : null]}>
                                Absent
                              </Text>
                            </Pressable>
                            <TextInput
                              accessibilityLabel={`${subject.name} marks for ${student.full_name}`}
                              editable={!absences[key]}
                              keyboardType="decimal-pad"
                              maxLength={7}
                              onChangeText={(value) => setScores((current) => ({ ...current, [key]: value }))}
                              placeholder="—"
                              style={[styles.scoreInput, absences[key] ? styles.scoreInputDisabled : null]}
                              value={scores[key] ?? ''}
                            />
                          </View>
                        ) : (
                          <Text style={styles.readonlyScore}>
                            {student.marks.find((mark) => mark.subject_id === subject.id)?.is_absent
                              ? 'Absent'
                              : student.marks.find((mark) => mark.subject_id === subject.id)?.marks_obtained ?? '—'}
                          </Text>
                        )}
                      </View>
                    );
                  })}
                </View>
              ))
            )}

            {saveMutation.isError ? (
              <View accessibilityRole="alert" style={styles.errorBanner}>
                <AlertCircle color={colors.error} size={17} />
                <Text style={styles.errorText}>
                  {schoolSetupErrorMessage(saveMutation.error, 'Marks could not be saved. Check entries and try again.')}
                </Text>
              </View>
            ) : null}
            {saveMutation.isSuccess ? (
              <Text accessibilityRole="alert" style={styles.successText}>
                {saveMutation.data.saved_count} mark entries saved.
              </Text>
            ) : null}
            {sheet.can_enter ? (
              <AppButton
                label="Save marks"
                loading={saveMutation.isPending}
                disabled={saveMutation.isPending || invalidScores || sheet.students.length === 0 || sheet.subjects.length === 0}
                onPress={() => saveMutation.mutate()}
              />
            ) : null}
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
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
  stateCard: {
    minHeight: 140,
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
  examCard: {
    gap: spacing.xs,
    padding: spacing.md,
  },
  examTitle: {
    color: colors.navy,
    fontSize: 18,
    fontWeight: '700',
  },
  examDetails: {
    color: colors.textSecondary,
    fontSize: 11,
    textTransform: 'capitalize',
  },
  examDescription: {
    color: colors.textSecondary,
    fontSize: 12,
    lineHeight: 18,
  },
  subjectHeading: {
    gap: 3,
    marginTop: spacing.sm,
  },
  sectionTitle: {
    color: colors.textPrimary,
    fontSize: 17,
    fontWeight: '700',
  },
  sectionSubtitle: {
    color: colors.textSecondary,
    fontSize: 11,
  },
  studentCard: {
    padding: spacing.md,
    gap: spacing.sm,
  },
  studentHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingBottom: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  studentIcon: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.pill,
    backgroundColor: colors.blueTint,
  },
  studentCopy: {
    flex: 1,
  },
  studentName: {
    color: colors.textPrimary,
    fontSize: 13,
    fontWeight: '700',
  },
  studentDetails: {
    color: colors.textSecondary,
    fontSize: 10,
    marginTop: 2,
  },
  markRow: {
    minHeight: 54,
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
  subjectMaximum: {
    color: colors.textSecondary,
    fontSize: 10,
    marginTop: 2,
  },
  existingGrade: {
    color: colors.royalBlue,
    fontSize: 10,
    marginTop: 2,
  },
  markActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  absentButton: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 8,
    borderRadius: radii.sm,
    backgroundColor: '#F0F2F5',
  },
  absentButtonSelected: {
    backgroundColor: '#FDECEC',
  },
  absentText: {
    color: colors.textSecondary,
    fontSize: 10,
    fontWeight: '600',
  },
  absentTextSelected: {
    color: colors.error,
  },
  scoreInput: {
    width: 60,
    minHeight: 38,
    paddingHorizontal: spacing.xs,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.sm,
    backgroundColor: colors.white,
    color: colors.textPrimary,
    fontSize: 13,
    textAlign: 'center',
  },
  scoreInputDisabled: {
    backgroundColor: '#F0F2F5',
    color: colors.textSecondary,
  },
  readonlyScore: {
    minWidth: 68,
    color: colors.navy,
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'right',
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
  successText: {
    color: '#16834A',
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
  },
});
