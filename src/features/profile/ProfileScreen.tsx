import { router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  GraduationCap,
  LogOut,
  Mail,
  School,
  ShieldCheck,
  UserRound,
} from 'lucide-react-native';
import { useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { authApi } from '@/core/api/auth-api';
import { dashboardApi } from '@/core/api/dashboard-api';
import { queryClient } from '@/core/query/query-client';
import { secureTokenStorage } from '@/core/storage/secure-token';
import { cardSurface } from '@/design-system/card-style';
import { colors, radii, spacing } from '@/design-system/tokens';
import { AdminTabBar } from '@/features/admin/AdminTabBar';
import { PortalTabBar } from '@/features/portal/PortalTabBar';
import { useAuthStore } from '@/stores/auth-store';
import type { MobileRole } from '@/types/auth';

const roleLabels: Record<MobileRole, string> = {
  parent: 'Parent',
  student: 'Student',
  teacher: 'Teacher',
  'school-admin': 'School Admin',
  principal: 'Principal',
};

const dashboardRoutes: Record<MobileRole, string> = {
  parent: '/dashboard-preview/parent',
  student: '/dashboard-preview/student',
  teacher: '/dashboard-preview/teacher',
  'school-admin': '/dashboard',
  principal: '/dashboard',
};

export function ProfileScreen() {
  const cachedUser = useAuthStore((state) => state.user);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const profileQuery = useQuery({
    queryKey: ['profile', cachedUser?.id],
    queryFn: authApi.me,
    enabled: Boolean(cachedUser),
    initialData: cachedUser ?? undefined,
  });
  const profile = profileQuery.data ?? cachedUser;
  const dashboardQuery = useQuery({
    queryKey: ['dashboard', profile?.id, profile?.role],
    queryFn: dashboardApi.get,
    enabled: Boolean(
      profile && ['parent', 'student', 'teacher'].includes(profile.role),
    ),
  });

  const refresh = async () => {
    await Promise.all([
      profileQuery.refetch(),
      ...(dashboardQuery.isEnabled ? [dashboardQuery.refetch()] : []),
    ]);
  };

  const signOut = async () => {
    setIsSigningOut(true);
    try {
      try {
        await authApi.logout();
      } catch {
        // The local session must still end if the token is expired or offline.
      }

      await secureTokenStorage.clear();
      useAuthStore.getState().clearUser();
      queryClient.clear();
      router.replace('/login');
    } finally {
      setIsSigningOut(false);
    }
  };

  if (!profile) {
    return (
      <SafeAreaView style={styles.signedOutSafeArea}>
        <View style={styles.signedOutContent}>
          <View style={styles.largeIcon}>
            <UserRound color={colors.royalBlue} size={28} />
          </View>
          <Text style={styles.signedOutTitle}>Your profile</Text>
          <Text style={styles.signedOutDescription}>
            Sign in to view your account details and linked school profile.
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.replace('/login')}
            style={styles.primaryButton}
          >
            <Text style={styles.primaryButtonText}>Sign in</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const role = profile.role;
  const initials = profile.name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();
  const dashboard = dashboardQuery.data;

  return (
    <SafeAreaView edges={['top']} style={styles.safeArea}>
      <StatusBar style="light" />
      <View style={styles.profileHeader}>
        <View style={styles.header}>
          <Pressable
            accessibilityLabel="Back to dashboard"
            accessibilityRole="button"
            onPress={() => router.replace(dashboardRoutes[role])}
            style={styles.backButton}
          >
            <ArrowLeft color={colors.white} size={20} />
          </Pressable>
          <Text style={styles.headerTitle}>My Profile</Text>
          <View style={styles.headerSpacer} />
        </View>

        <View style={styles.identity}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initials || 'U'}</Text>
          </View>
          <Text style={styles.name}>{profile.name}</Text>
          <View style={styles.roleBadge}>
            <Text style={styles.roleBadgeText}>{roleLabels[role]}</Text>
          </View>
        </View>
      </View>

      <ScrollView
        style={styles.body}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            onRefresh={() => void refresh()}
            refreshing={profileQuery.isRefetching || dashboardQuery.isRefetching}
            tintColor={colors.royalBlue}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        {profileQuery.isError ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => void profileQuery.refetch()}
            style={[cardSurface, styles.errorCard]}
          >
            <AlertCircle color={colors.error} size={19} />
            <Text style={styles.errorText}>
              Couldn’t refresh your account details. Tap to retry.
            </Text>
          </Pressable>
        ) : null}

        <SectionTitle title="Account details" />
        <View style={[cardSurface, styles.detailsCard]}>
          <ProfileRow
            icon={<UserRound color={colors.royalBlue} size={18} />}
            label="Full name"
            value={profile.name}
          />
          <ProfileRow
            icon={<Mail color={colors.royalBlue} size={18} />}
            label="Email address"
            value={profile.email}
          />
          <ProfileRow
            icon={<ShieldCheck color={colors.royalBlue} size={18} />}
            label="Account type"
            value={roleLabels[role]}
          />
          {profile.school_id !== null ? (
            <ProfileRow
              icon={<School color={colors.royalBlue} size={18} />}
              label="School ID"
              value={String(profile.school_id)}
              last
            />
          ) : null}
        </View>

        {role === 'parent' ? (
          <LinkedProfiles
            title="Linked students"
            description="Students connected to your parent account"
            loading={dashboardQuery.isPending}
            error={dashboardQuery.isError}
            onRetry={() => void dashboardQuery.refetch()}
            empty={!dashboard?.linked || !dashboard.children?.length}
            emptyText={
              dashboard?.linked
                ? 'There are no students linked to this account yet.'
                : 'No student profile is linked to this account.'
            }
          >
            {dashboard?.children?.map((child) => (
              <LinkedRecord
                key={child.id}
                icon={<GraduationCap color={colors.royalBlue} size={19} />}
                title={child.name}
                details={[
                  child.admission_no ? `Admission ${child.admission_no}` : null,
                  child.class,
                  child.section ? `Section ${child.section}` : null,
                ].filter(Boolean).join(' · ') || 'Student profile'}
              />
            ))}
          </LinkedProfiles>
        ) : null}

        {role === 'student' ? (
          <LinkedProfiles
            title="Student details"
            description="Your linked school profile"
            loading={dashboardQuery.isPending}
            error={dashboardQuery.isError}
            onRetry={() => void dashboardQuery.refetch()}
            empty={!dashboard?.linked || !dashboard.student}
            emptyText="Your student profile is not linked to this account."
          >
            {dashboard?.student ? (
              <LinkedRecord
                icon={<GraduationCap color={colors.royalBlue} size={19} />}
                title={dashboard.student.name}
                details={[
                  dashboard.student.admission_no
                    ? `Admission ${dashboard.student.admission_no}`
                    : null,
                  dashboard.student.class,
                  dashboard.student.section
                    ? `Section ${dashboard.student.section}`
                    : null,
                ].filter(Boolean).join(' · ') || 'Student profile'}
              />
            ) : null}
          </LinkedProfiles>
        ) : null}

        {role === 'teacher' ? (
          <LinkedProfiles
            title="Assigned classes"
            description="Teaching assignments linked to your account"
            loading={dashboardQuery.isPending}
            error={dashboardQuery.isError}
            onRetry={() => void dashboardQuery.refetch()}
            empty={!dashboard?.assigned || !dashboard.classes?.length}
            emptyText="No class assignments are linked to this account."
          >
            {dashboard?.classes?.map((assignment, index) => (
              <LinkedRecord
                key={`${assignment.class_id}-${assignment.section ?? index}`}
                icon={<BookOpen color={colors.royalBlue} size={19} />}
                title={assignment.class ?? 'Assigned class'}
                details={assignment.section ? `Section ${assignment.section}` : 'Class assignment'}
              />
            ))}
          </LinkedProfiles>
        ) : null}

        <Text style={styles.readOnlyNote}>
          Profile information is read-only in the mobile app. Contact your
          school administrator to correct account details.
        </Text>

        <Pressable
          accessibilityRole="button"
          disabled={isSigningOut}
          onPress={() => void signOut()}
          style={({ pressed }) => [
            styles.signOutButton,
            pressed ? styles.signOutPressed : null,
            isSigningOut ? styles.disabled : null,
          ]}
        >
          {isSigningOut ? (
            <ActivityIndicator color={colors.error} />
          ) : (
            <>
              <LogOut color={colors.error} size={18} />
              <Text style={styles.signOutText}>Sign out</Text>
            </>
          )}
        </Pressable>
      </ScrollView>

      {role === 'parent' || role === 'student' ? (
        <PortalTabBar role={role} section="profile" />
      ) : role === 'school-admin' || role === 'principal' ? (
        <AdminTabBar activeTab="profile" />
      ) : null}
    </SafeAreaView>
  );
}

function SectionTitle({
  title,
  description,
}: {
  title: string;
  description?: string;
}) {
  return (
    <View style={styles.sectionHeading}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {description ? <Text style={styles.sectionDescription}>{description}</Text> : null}
    </View>
  );
}

function ProfileRow({
  icon,
  label,
  value,
  last = false,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  last?: boolean;
}) {
  return (
    <View style={[styles.profileRow, last ? styles.lastRow : null]}>
      <View style={styles.rowIcon}>{icon}</View>
      <View style={styles.rowCopy}>
        <Text style={styles.rowLabel}>{label}</Text>
        <Text selectable style={styles.rowValue}>{value}</Text>
      </View>
    </View>
  );
}

function LinkedProfiles({
  title,
  description,
  loading,
  error,
  onRetry,
  empty,
  emptyText,
  children,
}: {
  title: string;
  description: string;
  loading: boolean;
  error: boolean;
  onRetry: () => void;
  empty: boolean;
  emptyText: string;
  children: React.ReactNode;
}) {
  return (
    <View>
      <SectionTitle title={title} description={description} />
      {loading ? (
        <View style={[cardSurface, styles.stateCard]}>
          <ActivityIndicator color={colors.royalBlue} />
          <Text style={styles.stateText}>Loading linked school details…</Text>
        </View>
      ) : error ? (
        <Pressable
          accessibilityRole="button"
          onPress={onRetry}
          style={[cardSurface, styles.stateCard]}
        >
          <AlertCircle color={colors.error} size={20} />
          <Text style={styles.stateTitle}>School details unavailable</Text>
          <Text style={styles.stateText}>Tap to try again.</Text>
        </Pressable>
      ) : empty ? (
        <View style={[cardSurface, styles.stateCard]}>
          <GraduationCap color={colors.royalBlue} size={21} />
          <Text style={styles.stateText}>{emptyText}</Text>
        </View>
      ) : (
        <View style={[cardSurface, styles.detailsCard]}>{children}</View>
      )}
    </View>
  );
}

function LinkedRecord({
  icon,
  title,
  details,
}: {
  icon: React.ReactNode;
  title: string;
  details: string;
}) {
  return (
    <View style={styles.profileRow}>
      <View style={[styles.rowIcon, styles.linkedIcon]}>{icon}</View>
      <View style={styles.rowCopy}>
        <Text style={styles.rowValue}>{title}</Text>
        <Text style={styles.rowLabel}>{details}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.navy,
  },
  signedOutSafeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  profileHeader: {
    backgroundColor: colors.navy,
    paddingBottom: spacing.lg,
  },
  header: {
    minHeight: 58,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    backgroundColor: colors.navy,
  },
  body: {
    flex: 1,
    backgroundColor: colors.background,
  },
  backButton: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.pill,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  headerTitle: {
    color: colors.white,
    fontSize: 17,
    fontWeight: '700',
  },
  headerSpacer: {
    width: 42,
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xxl,
    gap: spacing.md,
  },
  identity: {
    alignItems: 'center',
    paddingTop: spacing.md,
    paddingBottom: spacing.lg,
  },
  avatar: {
    width: 86,
    height: 86,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.pill,
    backgroundColor: colors.blueTint,
    borderWidth: 3,
    borderColor: colors.white,
  },
  avatarText: {
    color: colors.navy,
    fontSize: 25,
    fontWeight: '800',
  },
  name: {
    color: colors.white,
    fontSize: 22,
    fontWeight: '700',
    textAlign: 'center',
    marginTop: spacing.md,
  },
  roleBadge: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    marginTop: spacing.sm,
    borderRadius: radii.pill,
    backgroundColor: colors.orangeTint,
  },
  roleBadgeText: {
    color: colors.navy,
    fontSize: 12,
    fontWeight: '700',
  },
  sectionHeading: {
    marginTop: spacing.md,
    marginBottom: spacing.xs,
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
    marginTop: spacing.xs,
  },
  detailsCard: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  profileRow: {
    minHeight: 68,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: '#EEF2F6',
  },
  lastRow: {
    borderBottomWidth: 0,
  },
  rowIcon: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.md,
    backgroundColor: colors.blueTint,
  },
  linkedIcon: {
    backgroundColor: colors.mintTint,
  },
  rowCopy: {
    flex: 1,
    minWidth: 0,
    gap: 3,
  },
  rowLabel: {
    color: colors.textSecondary,
    fontSize: 11,
    lineHeight: 16,
  },
  rowValue: {
    color: colors.textPrimary,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '600',
  },
  errorCard: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
  },
  errorText: {
    flex: 1,
    color: colors.error,
    fontSize: 12,
    lineHeight: 18,
  },
  stateCard: {
    minHeight: 112,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    padding: spacing.lg,
  },
  stateTitle: {
    color: colors.textPrimary,
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'center',
  },
  stateText: {
    color: colors.textSecondary,
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
  },
  readOnlyNote: {
    color: colors.textSecondary,
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
    marginTop: spacing.sm,
  },
  signOutButton: {
    minHeight: 50,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: '#F1C9C6',
    backgroundColor: colors.white,
    marginTop: spacing.md,
  },
  signOutPressed: {
    backgroundColor: '#FFF4F3',
  },
  signOutText: {
    color: colors.error,
    fontSize: 14,
    fontWeight: '700',
  },
  disabled: {
    opacity: 0.6,
  },
  signedOutContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  largeIcon: {
    width: 64,
    height: 64,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.lg,
    backgroundColor: colors.blueTint,
  },
  signedOutTitle: {
    color: colors.textPrimary,
    fontSize: 22,
    fontWeight: '700',
    marginTop: spacing.lg,
  },
  signedOutDescription: {
    color: colors.textSecondary,
    fontSize: 14,
    lineHeight: 21,
    textAlign: 'center',
    marginTop: spacing.sm,
  },
  primaryButton: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
    marginTop: spacing.xl,
    borderRadius: radii.md,
    backgroundColor: colors.navy,
  },
  primaryButtonText: {
    color: colors.white,
    fontSize: 14,
    fontWeight: '700',
  },
});
