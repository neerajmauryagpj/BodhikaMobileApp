import { router } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AdminTabBar } from '@/features/admin/AdminTabBar';
import { TimetableContent } from '@/features/academic/TimetableContent';
import { colors, radii, spacing } from '@/design-system/tokens';
import { useAuthStore } from '@/stores/auth-store';
import type { MobileRole } from '@/types/auth';

type TimetableRole = Extract<MobileRole, 'principal' | 'school-admin' | 'teacher'>;

function isTimetableRole(role: MobileRole | undefined): role is TimetableRole {
  return role === 'teacher' || role === 'school-admin' || role === 'principal';
}

export function TimetableScreen() {
  const role = useAuthStore((state) => state.user?.role);

  if (!isTimetableRole(role)) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.unavailable}>
          <Text style={styles.unavailableTitle}>Timetable unavailable</Text>
          <Text style={styles.unavailableText}>
            Sign in with a school, teacher or principal account to view this schedule.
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
          onPress={() =>
            role === 'teacher'
              ? router.replace('/dashboard-preview/teacher')
              : router.replace('/dashboard-preview/school-admin')
          }
          style={styles.backButton}
        >
          <ChevronLeft color={colors.white} size={22} />
        </Pressable>
        <View style={styles.headerText}>
          <Text style={styles.headerEyebrow}>ACADEMIC</Text>
          <Text style={styles.headerTitle}>Timetable</Text>
        </View>
      </View>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <TimetableContent role={role} />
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
  unavailable: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    padding: spacing.xl,
    backgroundColor: colors.background,
  },
  unavailableTitle: {
    color: colors.textPrimary,
    fontSize: 18,
    fontWeight: '700',
  },
  unavailableText: {
    color: colors.textSecondary,
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
  },
});
