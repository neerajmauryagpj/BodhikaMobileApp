import { router } from 'expo-router';
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  AlertCircle,
  Award,
  BadgeCheck,
  ChevronLeft,
  ClipboardList,
  FileClock,
  Pencil,
  Plus,
  Send,
  Trash2,
} from 'lucide-react-native';
import { examinationApi, type ExamStatus, type ExamType } from '@/core/api/examination-api';
import { cardSurface, iconTones } from '@/design-system/card-style';
import { colors, radii, spacing } from '@/design-system/tokens';
import { AdminTabBar } from '@/features/admin/AdminTabBar';
import { schoolSetupErrorMessage } from '@/features/school-setup/school-setup-error';
import { useAuthStore } from '@/stores/auth-store';
import type { MobileRole } from '@/types/auth';

const examTypeLabels: Record<ExamType, string> = {
  unit_test: 'Unit test',
  mid_term: 'Mid term',
  final: 'Final',
  custom: 'Custom',
};

const statusColors: Record<ExamStatus, { background: string; foreground: string }> = {
  draft: { background: '#FFF4DF', foreground: '#A96800' },
  published: { background: '#E8F7EF', foreground: '#16834A' },
  completed: { background: '#EAF0FF', foreground: '#3559B7' },
};

type ExaminationRole = Extract<MobileRole, 'principal' | 'school-admin' | 'teacher'>;

function isExaminationRole(role: MobileRole | undefined): role is ExaminationRole {
  return role === 'teacher' || role === 'school-admin' || role === 'principal';
}

export function ExaminationScreen() {
  const role = useAuthStore((state) => state.user?.role);
  const queryClient = useQueryClient();
  const [deleteError, setDeleteError] = useState('');
  const examsQuery = useQuery({
    queryKey: ['academic', 'exams'],
    queryFn: () => examinationApi.schoolExams(),
    enabled: isExaminationRole(role),
  });
  const deleteExam = useMutation({
    mutationFn: (examId: number) => examinationApi.deleteExam(examId),
    onSuccess: async () => {
      setDeleteError('');
      await queryClient.invalidateQueries({ queryKey: ['academic', 'exams'] });
    },
    onError: (error) => {
      setDeleteError(schoolSetupErrorMessage(error, 'The examination could not be deleted. Try again.'));
    },
  });

  const confirmDelete = (examId: number, examName: string) => {
    Alert.alert(
      'Delete examination?',
      `${examName} will be removed from the active examination list.`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: () => deleteExam.mutate(examId) },
      ],
    );
  };

  if (!isExaminationRole(role)) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.stateCard}>
          <Text style={styles.stateTitle}>Examinations unavailable</Text>
          <Text style={styles.stateText}>Sign in with an authorized school account to view examinations.</Text>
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
          onPress={() => router.replace(
            role === 'teacher' ? '/dashboard-preview/teacher' : '/dashboard-preview/school-admin',
          )}
          style={styles.backButton}
        >
          <ChevronLeft color={colors.white} size={22} />
        </Pressable>
        <View>
          <Text style={styles.headerEyebrow}>ACADEMIC</Text>
          <Text style={styles.headerTitle}>Examinations</Text>
        </View>
      </View>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.titleRow}>
          <View style={styles.titleCopy}>
          <Text style={styles.title}>Examination schedule</Text>
          <Text style={styles.subtitle}>Dates and status provided by your school.</Text>
          </View>
          {examsQuery.data?.capabilities.can_create ? (
            <Pressable
              accessibilityLabel="Add examination"
              accessibilityRole="button"
              onPress={() => router.push('/exam-form')}
              style={styles.addButton}
            >
              <Plus color={colors.white} size={18} />
              <Text style={styles.addButtonText}>Add</Text>
            </Pressable>
          ) : null}
        </View>

        {deleteError ? (
          <View accessibilityRole="alert" style={styles.errorBanner}>
            <AlertCircle color={colors.error} size={17} />
            <Text style={styles.errorText}>{deleteError}</Text>
          </View>
        ) : null}

        {examsQuery.data ? (
          <View style={styles.statsGrid}>
            {([
              { label: 'Total', value: examsQuery.data.stats.total, color: colors.navy, background: '#E5F1FF', icon: ClipboardList },
              { label: 'Draft', value: examsQuery.data.stats.draft, color: '#A96800', background: '#FFF4DF', icon: FileClock },
              { label: 'Published', value: examsQuery.data.stats.published, color: '#16834A', background: '#E8F7EF', icon: Send },
              { label: 'Completed', value: examsQuery.data.stats.completed, color: '#3559B7', background: '#EAF0FF', icon: BadgeCheck },
            ]).map((stat) => (
              <View
                key={stat.label}
                accessibilityLabel={`${stat.label}: ${stat.value}`}
                style={[cardSurface, styles.statCard]}
              >
                <View style={[styles.statIcon, { backgroundColor: stat.background }]}>
                  <stat.icon color={stat.color} size={13} />
                </View>
                <Text
                  adjustsFontSizeToFit
                  minimumFontScale={0.8}
                  numberOfLines={1}
                  style={[styles.statValue, { color: stat.color }]}
                >
                  {stat.value}
                </Text>
                <Text
                  adjustsFontSizeToFit
                  minimumFontScale={0.8}
                  numberOfLines={1}
                  style={styles.statLabel}
                >
                  {stat.label}
                </Text>
              </View>
            ))}
          </View>
        ) : null}

        {examsQuery.isPending ? (
          <View style={[cardSurface, styles.stateCard]}>
            <ActivityIndicator color={colors.royalBlue} />
            <Text style={styles.stateText}>Loading examinations…</Text>
          </View>
        ) : examsQuery.isError ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => void examsQuery.refetch()}
            style={[cardSurface, styles.stateCard]}
          >
            <AlertCircle color={colors.error} size={22} />
            <Text style={styles.stateTitle}>Examinations unavailable</Text>
            <Text style={styles.stateText}>Tap to try again.</Text>
          </Pressable>
        ) : examsQuery.data.data.length === 0 ? (
          <View style={[cardSurface, styles.stateCard]}>
            <Award color={colors.royalBlue} size={22} />
            <Text style={styles.stateTitle}>No examinations found</Text>
            <Text style={styles.stateText}>Examinations will appear here when available to your account.</Text>
          </View>
        ) : (
          <View style={styles.examList}>
            {examsQuery.data.data.map((exam, index) => {
              const statusTone = statusColors[exam.status];
              const tone = iconTones[index % iconTones.length];

              return (
                <View key={exam.id} style={[cardSurface, styles.examCard]}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Review ${exam.name}`}
                    onPress={() => router.push({
                      pathname: '/exam-marks/[examId]',
                      params: { examId: String(exam.id) },
                    })}
                    style={({ pressed }) => [
                      styles.examMain,
                      pressed ? styles.examCardPressed : null,
                    ]}
                  >
                    <View style={[styles.examIcon, { backgroundColor: tone.backgroundColor }]}>
                      <Award color={tone.color} size={19} />
                    </View>
                    <View style={styles.examCopy}>
                      <Text style={styles.examName}>{exam.name}</Text>
                      <Text style={styles.examDetails}>
                        {[exam.class?.name, examTypeLabels[exam.type]].filter(Boolean).join(' · ')}
                      </Text>
                      <Text style={styles.examDate}>
                        {[exam.start_date, exam.end_date].filter(Boolean).join(' – ') || 'Dates not set'}
                      </Text>
                    </View>
                    <View style={[styles.statusPill, { backgroundColor: statusTone.background }]}>
                      <Text style={[styles.statusText, { color: statusTone.foreground }]}>
                        {exam.status}
                      </Text>
                    </View>
                  </Pressable>
                  {examsQuery.data.capabilities.can_edit || examsQuery.data.capabilities.can_delete ? (
                    <View style={styles.examActions}>
                      {examsQuery.data.capabilities.can_edit ? (
                        <Pressable
                          accessibilityLabel={`Edit ${exam.name}`}
                          accessibilityRole="button"
                          onPress={() => router.push({
                            pathname: '/exam-form',
                            params: { examId: String(exam.id) },
                          })}
                          style={styles.examAction}
                        >
                          <Pencil color={colors.royalBlue} size={16} />
                          <Text style={styles.examActionText}>Edit</Text>
                        </Pressable>
                      ) : null}
                      {examsQuery.data.capabilities.can_delete ? (
                        <Pressable
                          accessibilityLabel={`Delete ${exam.name}`}
                          accessibilityRole="button"
                          disabled={deleteExam.isPending}
                          onPress={() => confirmDelete(exam.id, exam.name)}
                          style={styles.examAction}
                        >
                          <Trash2 color={colors.error} size={16} />
                          <Text style={[styles.examActionText, styles.deleteActionText]}>Delete</Text>
                        </Pressable>
                      ) : null}
                    </View>
                  ) : null}
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>
      {role === 'school-admin' ? <AdminTabBar activeTab="manage" /> : null}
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
  title: {
    color: colors.textPrimary,
    fontSize: 20,
    fontWeight: '700',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  titleCopy: {
    flex: 1,
  },
  subtitle: {
    marginTop: spacing.xs,
    color: colors.textSecondary,
    fontSize: 12,
  },
  examList: {
    gap: spacing.sm,
  },
  statsGrid: {
    width: '100%',
    alignSelf: 'stretch',
    flexDirection: 'row',
    gap: 6,
  },
  statCard: {
    flex: 1,
    flexBasis: 0,
    flexShrink: 1,
    minWidth: 0,
    minHeight: 94,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingHorizontal: 5,
    paddingVertical: spacing.sm,
  },
  statIcon: {
    width: 23,
    height: 23,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.sm,
  },
  statValue: {
    width: '100%',
    fontSize: 17,
    fontWeight: '800',
    textAlign: 'center',
  },
  statLabel: {
    width: '100%',
    color: colors.textSecondary,
    fontSize: 9,
    fontWeight: '600',
    textAlign: 'center',
  },
  examCard: {
    overflow: 'hidden',
    paddingTop: spacing.xs,
    paddingBottom: spacing.xs,
  },
  examMain: {
    minHeight: 82,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
  },
  examCardPressed: {
    backgroundColor: colors.blueTint,
  },
  addButton: {
    minHeight: 42,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    borderRadius: radii.md,
    backgroundColor: colors.navy,
  },
  addButtonText: {
    color: colors.white,
    fontSize: 12,
    fontWeight: '700',
  },
  examActions: {
    minHeight: 42,
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: spacing.lg,
    paddingHorizontal: spacing.md,
    borderTopWidth: 1,
    borderTopColor: '#EEF2F6',
  },
  examAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: spacing.xs,
  },
  examActionText: {
    color: colors.royalBlue,
    fontSize: 11,
    fontWeight: '700',
  },
  deleteActionText: {
    color: colors.error,
  },
  examIcon: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.sm,
  },
  examCopy: {
    flex: 1,
    gap: 3,
  },
  examName: {
    color: colors.textPrimary,
    fontSize: 14,
    fontWeight: '700',
  },
  examDetails: {
    color: colors.textSecondary,
    fontSize: 11,
  },
  examDate: {
    color: colors.textSecondary,
    fontSize: 10,
  },
  statusPill: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 5,
    borderRadius: radii.pill,
  },
  statusText: {
    fontSize: 9,
    fontWeight: '800',
    textTransform: 'capitalize',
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
});
