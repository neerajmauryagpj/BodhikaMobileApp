import { router } from 'expo-router';
import {
  ArrowUpRight,
  Bell,
  BookOpen,
  CalendarDays,
  ChartNoAxesCombined,
  CheckCheck,
  ClipboardCheck,
  Ellipsis,
  FileClock,
  GraduationCap,
  IndianRupee,
  ListChecks,
  Megaphone,
  Settings,
  UserRound,
  UsersRound,
  WalletCards,
} from 'lucide-react-native';
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { PortalTabBar } from '@/features/portal/PortalTabBar';
import type { PortalSection } from '@/features/portal/portal-content';
import type { MobileRole } from '@/types/auth';
import { colors, radii, spacing } from '@/design-system/tokens';
import { authApi } from '@/core/api/auth-api';
import { secureTokenStorage } from '@/core/storage/secure-token';
import { useAuthStore } from '@/stores/auth-store';
import { useQuery } from '@tanstack/react-query';
import { dashboardApi, type DashboardSummary } from '@/core/api/dashboard-api';
import { cardSurface, iconTones } from '@/design-system/card-style';
import { AdminTabBar } from '@/features/admin/AdminTabBar';

type DashboardRole = Exclude<MobileRole, 'principal'>;

interface Metric {
  label: string;
  icon: typeof UsersRound;
}

interface Shortcut {
  label: string;
  icon: typeof UsersRound;
  section?: PortalSection;
  resource?: 'students' | 'staff';
  route?: '/school-attendance' | '/timetable' | '/exams';
}

interface DashboardContent {
  roleLabel: string;
  greeting: string;
  description: string;
  metrics: Metric[];
  sectionTitle: string;
  sectionDescription: string;
  emptyTitle: string;
  emptyDescription: string;
  shortcutsTitle: string;
  shortcuts: Shortcut[];
}

const dashboardContent: Record<DashboardRole, DashboardContent> = {
  parent: {
    roleLabel: 'Parent',
    greeting: 'Your family, in one place',
    description: 'Stay close to your child’s school day.',
    metrics: [
      { label: 'Linked children', icon: UsersRound },
      { label: 'Attendance', icon: CheckCheck },
      { label: 'Fees due', icon: WalletCards },
      { label: 'New notices', icon: Megaphone },
    ],
    sectionTitle: 'Your children',
    sectionDescription: 'Student profiles linked to your account',
    emptyTitle: 'Student profiles will appear here',
    emptyDescription:
      'Sign in with your school account to see linked children and their school updates.',
    shortcutsTitle: 'Keep up with school',
    shortcuts: [
      { label: 'Student profile', icon: UserRound, section: 'profile' },
      { label: 'Attendance', icon: ClipboardCheck, section: 'attendance' },
      { label: 'Fees', icon: WalletCards, section: 'fees' },
      { label: 'Payment history', icon: FileClock, section: 'payment-history' },
      { label: 'Timetable', icon: CalendarDays, section: 'timetable' },
      { label: 'Homework', icon: BookOpen, section: 'homework' },
      { label: 'Results', icon: ChartNoAxesCombined, section: 'results' },
      { label: 'Notice board', icon: Megaphone, section: 'notices' },
      { label: 'Notifications', icon: Bell, section: 'notifications' },
    ],
  },
  student: {
    roleLabel: 'Student',
    greeting: 'Make today count',
    description: 'Your learning day, all in one place.',
    metrics: [
      { label: 'Attendance', icon: CheckCheck },
      { label: 'Homework due', icon: ListChecks },
      { label: 'Latest results', icon: ChartNoAxesCombined },
      { label: 'New notices', icon: Megaphone },
    ],
    sectionTitle: 'Today’s timetable',
    sectionDescription: 'Your classes and schedule',
    emptyTitle: 'Your schedule will appear here',
    emptyDescription:
      'Your class timetable and upcoming lessons will load after you sign in.',
    shortcutsTitle: 'Your learning',
    shortcuts: [
      { label: 'Student profile', icon: UserRound, section: 'profile' },
      { label: 'Attendance', icon: ClipboardCheck, section: 'attendance' },
      { label: 'Fees', icon: WalletCards, section: 'fees' },
      { label: 'Payment history', icon: FileClock, section: 'payment-history' },
      { label: 'Timetable', icon: CalendarDays, section: 'timetable' },
      { label: 'Homework', icon: BookOpen, section: 'homework' },
      { label: 'Results', icon: ChartNoAxesCombined, section: 'results' },
      { label: 'Notice board', icon: Megaphone, section: 'notices' },
      { label: 'Notifications', icon: Bell, section: 'notifications' },
    ],
  },
  teacher: {
    roleLabel: 'Teacher',
    greeting: 'Ready for the school day?',
    description: 'Your classes and teaching tools.',
    metrics: [
      { label: 'My classes', icon: GraduationCap },
      { label: 'Students', icon: UsersRound },
      { label: 'Attendance', icon: ClipboardCheck },
      { label: 'Homework', icon: BookOpen },
    ],
    sectionTitle: 'My classes',
    sectionDescription: 'Classes assigned to your account',
    emptyTitle: 'Your classes will appear here',
    emptyDescription:
      'Sign in to see assigned classes, student rosters, and today’s lessons.',
    shortcutsTitle: 'Teaching tools',
    shortcuts: [
      { label: 'Students', icon: UsersRound, resource: 'students' },
      { label: 'Mark attendance', icon: ClipboardCheck, route: '/school-attendance' },
      { label: 'Homework', icon: BookOpen },
      { label: 'Enter marks', icon: ChartNoAxesCombined, route: '/exams' },
      { label: 'Timetable', icon: CalendarDays, route: '/timetable' },
    ],
  },
  'school-admin': {
    roleLabel: 'School Admin',
    greeting: 'Your school at a glance',
    description: 'A clear view of your school operations.',
    metrics: [
      { label: 'Students', icon: GraduationCap },
      { label: 'Teachers', icon: UsersRound },
      { label: 'Classes', icon: CalendarDays },
      { label: 'Fees Dues', icon: WalletCards },
    ],
    sectionTitle: 'School overview',
    sectionDescription: 'Key updates from your school',
    emptyTitle: 'School insights will appear here',
    emptyDescription:
      'School summaries and reports will load securely for your account.',
    shortcutsTitle: 'Administration',
    shortcuts: [
      { label: 'Students', icon: GraduationCap },
      { label: 'Teachers', icon: UsersRound },
      { label: 'Fee management', icon: IndianRupee },
      { label: 'Attendance reports', icon: ChartNoAxesCombined },
    ],
  },
};

const adminActions = [
  { label: 'Students', icon: GraduationCap, route: null },
  { label: 'Teachers', icon: UsersRound, route: null },
  { label: 'Classes', icon: CalendarDays, route: null },
  { label: 'Attendance', icon: ClipboardCheck, route: '/school-attendance' },
  { label: 'Fees', icon: WalletCards, route: null },
  { label: 'Reports', icon: ChartNoAxesCombined, route: null },
  { label: 'Notices', icon: Megaphone, route: null },
  { label: 'Settings', icon: Settings, route: null },
  { label: 'More', icon: Ellipsis, route: null },
] as const;

interface DashboardScreenProps {
  role: DashboardRole;
}

function getDayGreeting(date = new Date()) {
  const hour = date.getHours();
  if (hour < 12) return 'Good Morning';
  if (hour < 17) return 'Good Afternoon';
  return 'Good Evening';
}

function getDisplayName(
  role: DashboardRole,
  userName?: string,
) {
  if (userName?.trim()) {
    return userName;
  }
  if (role === 'school-admin') return 'Admin';
  if (role === 'parent') return 'Parent';
  if (role === 'student') return 'Student';
  return 'Teacher';
}

async function signOut() {
  try {
    await authApi.logout();
  } catch {
    // Clear the local session even if the server token is already expired.
  } finally {
    await secureTokenStorage.clear();
    useAuthStore.getState().clearUser();
    router.replace('/login');
  }
}

export function DashboardScreen({ role }: DashboardScreenProps) {
  const content = dashboardContent[role];
  const authenticatedUser = useAuthStore((state) => state.user);
  const dashboardQuery = useQuery({
    queryKey: ['dashboard', authenticatedUser?.id, role],
    queryFn: dashboardApi.get,
    enabled: Boolean(
      authenticatedUser &&
        (authenticatedUser.role === role ||
          (authenticatedUser.role === 'principal' && role === 'school-admin')),
    ),
  });
  const summary = dashboardQuery.data;
  const isLive = Boolean(authenticatedUser && summary);
  const greeting = getDayGreeting();
  const displayName = getDisplayName(role, authenticatedUser?.name);

  if (role === 'school-admin') {
    return (
      <AdminDashboardScreen
        displayName={displayName}
        summary={summary}
        isLoading={dashboardQuery.isLoading}
        onRetry={() => void dashboardQuery.refetch()}
      />
    );
  }

  if (role === 'parent' || role === 'student') {
    return (
      <FamilyDashboardScreen
        role={role}
        content={content}
        summary={summary}
        isLoading={dashboardQuery.isLoading}
        isLive={isLive}
        onRetry={() => void dashboardQuery.refetch()}
      />
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.topBar}>
          <View style={styles.brand}>
            <Image
              accessibilityLabel="BODHIKA"
              source={require('../../../assets/brand/app_icon.png')}
              style={styles.brandIcon}
            />
            <Text style={styles.brandName}>BODHIKA</Text>
          </View>
        </View>

        <View style={styles.hero}>
          <View style={styles.heroEyebrow}>
            <View style={styles.heroDot} />
            <Text style={styles.heroEyebrowText}>{content.roleLabel} dashboard</Text>
          </View>
          <Text style={styles.heroTitle}>
            {greeting},{'\n'}{displayName}
          </Text>
          <Text style={styles.heroDescription}>{content.description}</Text>
          <View style={styles.heroFootnote}>
            <Bell color={colors.white} size={15} />
            <Text style={styles.heroFootnoteText}>
              {isLive
                ? 'Live school summary'
                : dashboardQuery.isLoading
                  ? 'Loading school summary'
                  : 'Connect the approved API to load account data'}
            </Text>
          </View>
        </View>

        <View style={styles.metricsGrid}>
          {content.metrics.map((metric, index) => (
            <MetricCard
              key={metric.label}
              metric={metric}
              value={summary?.metrics[index]?.value}
              isLive={isLive}
              toneIndex={index}
            />
          ))}
        </View>

        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionTitle}>{content.sectionTitle}</Text>
            <Text style={styles.sectionDescription}>
              {content.sectionDescription}
            </Text>
          </View>
          <View style={styles.sectionIcon}>
            {role === 'teacher' ? (
              <GraduationCap color={colors.royalBlue} size={20} />
            ) : (
              <UsersRound color={colors.royalBlue} size={19} />
            )}
          </View>
        </View>

        <View style={[cardSurface, styles.emptyPanel]}>
          <View style={styles.emptyIcon}>
            {role === 'teacher' ? (
              <GraduationCap color={colors.royalBlue} size={23} />
            ) : (
              <ChartNoAxesCombined color={colors.royalBlue} size={23} />
            )}
          </View>
          <Text style={styles.emptyTitle}>{content.emptyTitle}</Text>
          <Text style={styles.emptyDescription}>{content.emptyDescription}</Text>
        </View>

        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionTitle}>{content.shortcutsTitle}</Text>
            <Text style={styles.sectionDescription}>
              Available tools
            </Text>
          </View>
          <ArrowUpRight color={colors.textSecondary} size={18} />
        </View>

        <View style={styles.shortcutsGrid}>
          {content.shortcuts.map((shortcut) => (
            <ShortcutCard
              key={shortcut.section ?? shortcut.label}
              role={role}
              shortcut={shortcut}
            />
          ))}
        </View>

        <Pressable
          accessibilityRole="button"
          onPress={() => void signOut()}
          style={styles.signOutButton}
        >
          <Text style={styles.signOutText}>Sign out</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

function AdminDashboardScreen({
  displayName,
  summary,
  isLoading,
  onRetry,
}: {
  displayName: string;
  summary?: DashboardSummary;
  isLoading: boolean;
  onRetry: () => void;
}) {
  return (
    <SafeAreaView style={styles.adminSafeArea}>
      <StatusBar style="light" />
      <View style={styles.adminLayout}>
        <LinearGradient
          colors={[colors.navy, colors.navy, '#BFD7EC', colors.background, colors.background]}
          locations={[0, 0.18, 0.36, 0.54, 1]}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 1 }}
          pointerEvents="none"
          style={StyleSheet.absoluteFill}
        />
        <View style={styles.adminHeader}>
          <View style={styles.adminGreeting}>
            <Text style={styles.adminGreetingText}>{getDayGreeting()},</Text>
            <Text style={styles.adminNameText}>{displayName} 👋</Text>
          </View>
          <Pressable
            accessibilityLabel="Notifications"
            accessibilityRole="button"
            style={styles.adminNotificationButton}
          >
            <Bell color={colors.white} size={20} />
            <View style={styles.notificationDot} />
          </Pressable>
        </View>

        <ScrollView
          contentContainerStyle={styles.adminScrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={[cardSurface, styles.adminActionsCard]}>
            <Text style={styles.adminCardTitle}>Main Actions</Text>
            <View style={styles.adminActionsGrid}>
              {adminActions.map(({ label, icon: Icon, route }, index) => {
                const tone = iconTones[index % iconTones.length];

                return (
                  <Pressable
                    key={label}
                    accessibilityRole={route || label === 'More' ? 'button' : undefined}
                    disabled={!route && label !== 'More'}
                    onPress={() =>
                      route ? router.push(route) : router.push('/admin-modules')
                    }
                    style={styles.adminAction}
                  >
                    <View
                      style={[
                        styles.adminActionIcon,
                        { backgroundColor: tone.backgroundColor },
                      ]}
                    >
                      <Icon color={tone.color} size={22} strokeWidth={2.2} />
                    </View>
                    <Text style={styles.adminActionLabel}>{label}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={styles.adminOverviewHeading}>
            <Text style={styles.adminCardTitle}>School Overview</Text>
            {isLoading ? (
              <Text style={styles.adminLoadingText}>Updating</Text>
            ) : null}
          </View>
          <View style={[cardSurface, styles.adminOverviewCard]}>
            {dashboardContent['school-admin'].metrics.map((metric, index) => {
              const tone = iconTones[index];
              const value = summary?.metrics[index]?.value;
              const Icon = metric.icon;

              return (
                <View key={metric.label} style={styles.adminOverviewMetric}>
                  <View
                    style={[
                      styles.adminOverviewIcon,
                      { backgroundColor: tone.backgroundColor },
                    ]}
                  >
                    <Icon color={tone.color} size={18} />
                  </View>
                  <Text
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    style={styles.adminOverviewValue}
                  >
                    {value === undefined ? '—' : value}
                  </Text>
                  <Text style={styles.adminOverviewLabel}>{metric.label}</Text>
                </View>
              );
            })}
          </View>
          {!summary && !isLoading ? (
            <Pressable
              accessibilityRole="button"
              onPress={onRetry}
              style={styles.adminRetryButton}
            >
              <Text style={styles.adminRetryHint}>Retry loading overview</Text>
            </Pressable>
          ) : null}

          <Pressable
            accessibilityRole="button"
            onPress={() => void signOut()}
            style={styles.adminSignOut}
          >
            <Text style={styles.signOutText}>Sign out</Text>
          </Pressable>
        </ScrollView>

        <AdminTabBar activeTab="home" />
      </View>
    </SafeAreaView>
  );
}

function FamilyDashboardScreen({
  role,
  content,
  summary,
  isLoading,
  isLive,
  onRetry,
}: {
  role: 'parent' | 'student';
  content: DashboardContent;
  summary?: DashboardSummary;
  isLoading: boolean;
  isLive: boolean;
  onRetry: () => void;
}) {
  const authenticatedUser = useAuthStore((state) => state.user);
  const greeting = getDayGreeting();
  const displayName = getDisplayName(role, authenticatedUser?.name);
  const portalShortcuts = content.shortcuts.filter(
    (shortcut): shortcut is Shortcut & { section: PortalSection } =>
      shortcut.section !== undefined,
  );

  return (
    <SafeAreaView edges={['top']} style={styles.familySafeArea}>
      <StatusBar style="light" />
      <View style={styles.familyLayout}>
        <View style={styles.familyHeader}>
          <View style={styles.familyTopBar}>
            <View style={styles.familyBrand}>
              <Image
                accessibilityLabel="BODHIKA"
                source={require('../../../assets/brand/app_icon.png')}
                style={styles.familyBrandIcon}
              />
              <Text style={styles.familyBrandName}>BODHIKA</Text>
            </View>
            <Pressable
              accessibilityLabel="Open notifications"
              accessibilityRole="button"
              onPress={() =>
                router.push({
                  pathname: '/portal-preview',
                  params: { role, section: 'notifications' },
                })
              }
              style={styles.notificationButton}
            >
              <Bell color={colors.white} size={20} />
              <View style={styles.notificationDot} />
            </Pressable>
          </View>
          <Text style={styles.familyEyebrow}>{greeting.toUpperCase()}</Text>
          <Text style={styles.familyGreeting}>
            {displayName}
          </Text>
          <View style={styles.familyRoleBadge}>
            <Text style={styles.familyRoleBadgeText}>
              {content.roleLabel}
            </Text>
          </View>
        </View>

        <ScrollView
          contentContainerStyle={styles.familyScrollContent}
          showsVerticalScrollIndicator={false}
        >
          {isLive ? (
            <View style={styles.familyMetricsGrid}>
              {summary?.metrics.map((metric) => (
                <View key={metric.label} style={[cardSurface, styles.familyMetricCard]}>
                  <Text style={styles.familyMetricValue}>{metric.value}</Text>
                  <Text style={styles.familyMetricLabel}>{metric.label}</Text>
                </View>
              ))}
            </View>
          ) : (
            <Pressable
              accessibilityRole="button"
              onPress={onRetry}
              disabled={!isLoading}
              style={[cardSurface, styles.familyStateCard]}
            >
              <Text style={styles.familyStateTitle}>
                {isLoading ? 'Loading school summary' : 'School summary unavailable'}
              </Text>
              {!isLoading ? (
                <Text style={styles.familyStateAction}>Tap to retry</Text>
              ) : null}
            </Pressable>
          )}

          <View style={styles.familySectionHeader}>
            <View>
              <Text style={styles.familySectionTitle}>Quick access</Text>
              <Text style={styles.familySectionCaption}>
                Your school services
              </Text>
            </View>
            <View style={styles.quickAccessMark}>
              <ArrowUpRight color={colors.royalBlue} size={17} />
            </View>
          </View>

          <View style={styles.familyFeatureGrid}>
            {portalShortcuts.map((shortcut, index) => (
              <FamilyFeatureCard
                key={shortcut.section}
                index={index}
                role={role}
                shortcut={shortcut}
              />
            ))}
          </View>

          <View style={styles.familySectionHeader}>
            <View>
              <Text style={styles.familySectionTitle}>
                {content.sectionTitle}
              </Text>
              <Text style={styles.familySectionCaption}>
                {content.sectionDescription}
              </Text>
            </View>
            <CalendarDays color={colors.royalBlue} size={19} />
          </View>

          <View style={[cardSurface, styles.familyEmptyCard]}>
            <View style={styles.familyEmptyIcon}>
              {role === 'parent' ? (
                <UsersRound color={colors.royalBlue} size={22} />
              ) : (
                <CalendarDays color={colors.royalBlue} size={22} />
              )}
            </View>
            <Text style={styles.familyEmptyTitle}>{content.emptyTitle}</Text>
            <Text style={styles.familyEmptyDescription}>
              {content.emptyDescription}
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            onPress={() => void signOut()}
            style={styles.signOutButton}
          >
            <Text style={styles.signOutText}>Sign out</Text>
          </Pressable>
        </ScrollView>

        <PortalTabBar role={role} />
      </View>
    </SafeAreaView>
  );
}

function FamilyFeatureCard({
  role,
  shortcut,
  index,
}: {
  role: 'parent' | 'student';
  shortcut: Shortcut & { section: PortalSection };
  index: number;
}) {
  const Icon = shortcut.icon;
  const tone = index % iconTones.length;

  return (
    <Pressable
      accessibilityRole="button"
      onPress={() =>
        router.push({
          pathname: '/portal-preview',
          params: { role, section: shortcut.section },
        })
      }
      style={({ pressed }) => [
        cardSurface,
        styles.familyFeatureCard,
        pressed ? styles.familyFeatureCardPressed : null,
      ]}
    >
      <View
        style={[
          styles.familyFeatureIcon,
          { backgroundColor: iconTones[tone % iconTones.length].backgroundColor },
        ]}
      >
        <Icon
          color={iconTones[tone % iconTones.length].color}
          size={21}
          strokeWidth={2.2}
        />
      </View>
      <Text numberOfLines={2} style={styles.familyFeatureLabel}>
        {shortcut.label}
      </Text>
    </Pressable>
  );
}

function MetricCard({
  metric,
  value,
  isLive,
  toneIndex,
}: {
  metric: Metric;
  value?: number | string;
  isLive: boolean;
  toneIndex: number;
}) {
  const Icon = metric.icon;
  const tone = iconTones[toneIndex % iconTones.length];

  return (
    <View style={[cardSurface, styles.metricCard]}>
      <View style={styles.metricTop}>
        <Text style={styles.metricValue}>{isLive && value !== undefined ? value : '—'}</Text>
        <View style={[styles.metricIcon, { backgroundColor: tone.backgroundColor }]}>
          <Icon color={tone.color} size={17} />
        </View>
      </View>
      <Text style={styles.metricLabel}>{metric.label}</Text>
      <Text style={styles.metricCaption}>
        {isLive ? 'Live summary' : 'After API connection'}
      </Text>
    </View>
  );
}

function ShortcutCard({
  role,
  shortcut,
}: {
  role: DashboardRole;
  shortcut: Shortcut;
}) {
  const Icon = shortcut.icon;
  const content = (
    <>
      <View style={styles.shortcutIcon}>
        <Icon color={colors.royalBlue} size={19} />
      </View>
      <Text style={styles.shortcutLabel}>{shortcut.label}</Text>
      <Text style={styles.shortcutCaption}>
        {shortcut.section || shortcut.resource || shortcut.route
          ? 'Open module'
          : 'Available after sign-in'}
      </Text>
    </>
  );

  if (
    role === 'teacher' &&
    shortcut.resource
  ) {
    return (
      <Pressable
        accessibilityRole="button"
        onPress={() =>
          router.push({
            pathname: '/school-directory/[resource]',
            params: { resource: shortcut.resource },
          })
        }
        style={({ pressed }) => [
          cardSurface,
          styles.shortcutCard,
          pressed ? styles.shortcutCardPressed : null,
        ]}
      >
        {content}
      </Pressable>
    );
  }

  if (role === 'teacher' && shortcut.route) {
    return (
      <Pressable
        accessibilityRole="button"
        onPress={() => {
          if (shortcut.route) router.push(shortcut.route);
        }}
        style={({ pressed }) => [
          cardSurface,
          styles.shortcutCard,
          pressed ? styles.shortcutCardPressed : null,
        ]}
      >
        {content}
      </Pressable>
    );
  }

  if (
    (role === 'parent' || role === 'student') &&
    shortcut.section
  ) {
    return (
      <Pressable
        accessibilityRole="button"
        onPress={() =>
          router.push({
            pathname: '/portal-preview',
            params: { role, section: shortcut.section },
          })
        }
        style={({ pressed }) => [
          cardSurface,
          styles.shortcutCard,
          pressed ? styles.shortcutCardPressed : null,
        ]}
      >
        {content}
      </Pressable>
    );
  }

  return <View style={[cardSurface, styles.shortcutCard]}>{content}</View>;
}

const styles = StyleSheet.create({
  adminSafeArea: {
    flex: 1,
    backgroundColor: colors.navy,
  },
  adminLayout: {
    flex: 1,
  },
  adminHeader: {
    minHeight: 112,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xl,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    backgroundColor: 'transparent',
  },
  adminGreeting: {
    flex: 1,
  },
  adminGreetingText: {
    color: colors.white,
    fontSize: 14,
    fontWeight: '500',
    opacity: 0.9,
  },
  adminNameText: {
    color: colors.white,
    fontSize: 21,
    lineHeight: 27,
    fontWeight: '700',
    marginTop: spacing.xs,
  },
  adminNotificationButton: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.pill,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  adminScrollContent: {
    flexGrow: 1,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xl,
  },
  adminActionsCard: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.lg,
    paddingBottom: spacing.md,
  },
  adminCardTitle: {
    color: colors.textPrimary,
    fontSize: 16,
    lineHeight: 21,
    fontWeight: '700',
  },
  adminActionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: spacing.md,
    marginTop: spacing.md,
  },
  adminAction: {
    width: '31.5%',
    minHeight: 78,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xs,
  },
  adminActionIcon: {
    width: 46,
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.md,
  },
  adminActionLabel: {
    color: colors.textPrimary,
    fontSize: 11,
    lineHeight: 15,
    fontWeight: '600',
    textAlign: 'center',
    marginTop: spacing.xs,
  },
  adminOverviewHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.xl,
    marginBottom: spacing.sm,
    paddingHorizontal: spacing.xs,
  },
  adminLoadingText: {
    color: colors.textSecondary,
    fontSize: 11,
  },
  adminOverviewCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.xs,
    padding: spacing.sm,
  },
  adminOverviewMetric: {
    flex: 1,
    minWidth: 0,
    minHeight: 104,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xs,
    paddingVertical: spacing.sm,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: '#E8EEF5',
    backgroundColor: '#FBFCFE',
  },
  adminOverviewIcon: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.pill,
    marginBottom: spacing.xs,
  },
  adminOverviewValue: {
    maxWidth: '100%',
    color: colors.navy,
    fontSize: 18,
    lineHeight: 23,
    fontWeight: '800',
    textAlign: 'center',
  },
  adminOverviewLabel: {
    color: colors.textSecondary,
    fontSize: 10,
    lineHeight: 14,
    fontWeight: '600',
    textAlign: 'center',
    marginTop: 2,
  },
  adminRetryButton: {
    alignSelf: 'center',
    minHeight: 40,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
  },
  adminRetryHint: {
    color: colors.textSecondary,
    fontSize: 11,
    textAlign: 'center',
    marginTop: spacing.sm,
  },
  adminSignOut: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
    marginTop: spacing.md,
  },
  familySafeArea: {
    flex: 1,
    backgroundColor: colors.navy,
  },
  familyLayout: {
    flex: 1,
    backgroundColor: colors.background,
  },
  familyHeader: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xl,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    backgroundColor: colors.navy,
  },
  familyTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.lg,
  },
  familyBrand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  familyBrandIcon: {
    width: 34,
    height: 34,
    borderRadius: radii.sm,
  },
  familyBrandName: {
    color: colors.white,
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 1.2,
  },
  notificationButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.pill,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  notificationDot: {
    position: 'absolute',
    top: 8,
    right: 9,
    width: 7,
    height: 7,
    borderRadius: radii.pill,
    backgroundColor: colors.saffron,
  },
  familyEyebrow: {
    color: colors.white,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.1,
    opacity: 0.72,
  },
  familyGreeting: {
    color: colors.white,
    fontSize: 24,
    lineHeight: 30,
    fontWeight: '700',
    marginTop: spacing.xs,
  },
  familyRoleBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    marginTop: spacing.md,
    borderRadius: radii.pill,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  familyRoleBadgeText: {
    color: colors.white,
    fontSize: 10,
    fontWeight: '600',
  },
  familyScrollContent: {
    flexGrow: 1,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xl,
    paddingBottom: spacing.xl,
  },
  familyMetricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: spacing.sm,
    marginBottom: spacing.lg,
  },
  familyMetricCard: {
    width: '48.5%',
    minHeight: 72,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderRadius: radii.lg,
  },
  familyMetricValue: {
    color: colors.navy,
    fontSize: 20,
    lineHeight: 24,
    fontWeight: '800',
  },
  familyMetricLabel: {
    color: colors.textSecondary,
    fontSize: 11,
    marginTop: spacing.xs,
  },
  familyStateCard: {
    minHeight: 64,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
    borderRadius: radii.lg,
  },
  familyStateTitle: {
    color: colors.textPrimary,
    fontSize: 12,
    fontWeight: '700',
  },
  familyStateAction: {
    color: colors.royalBlue,
    fontSize: 11,
    marginTop: spacing.xs,
  },
  familySectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  familySectionTitle: {
    color: colors.textPrimary,
    fontSize: 17,
    fontWeight: '700',
  },
  familySectionCaption: {
    color: colors.textSecondary,
    fontSize: 12,
    marginTop: spacing.xs,
  },
  quickAccessMark: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.sm,
    backgroundColor: colors.blueTint,
  },
  familyFeatureGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: spacing.md,
    marginBottom: spacing.xxl,
  },
  familyFeatureCard: {
    width: '31.5%',
    minHeight: 94,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xs,
    paddingVertical: spacing.md,
    borderRadius: radii.lg,
  },
  familyFeatureCardPressed: {
    borderColor: colors.royalBlue,
    backgroundColor: colors.blueTint,
  },
  familyFeatureIcon: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.md,
    backgroundColor: colors.blueTint,
    marginBottom: spacing.sm,
  },
  familyFeatureLabel: {
    color: colors.textPrimary,
    fontSize: 11,
    lineHeight: 15,
    fontWeight: '600',
    textAlign: 'center',
  },
  familyEmptyCard: {
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xl,
    borderRadius: radii.lg,
  },
  familyEmptyIcon: {
    width: 46,
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.md,
    backgroundColor: colors.blueTint,
    marginBottom: spacing.md,
  },
  familyEmptyTitle: {
    color: colors.textPrimary,
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'center',
  },
  familyEmptyDescription: {
    color: colors.textSecondary,
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
    marginTop: spacing.sm,
  },
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xxxl,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.lg,
  },
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  brandIcon: {
    width: 36,
    height: 36,
    borderRadius: radii.sm,
  },
  brandName: {
    color: colors.navy,
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 1.4,
  },
  hero: {
    overflow: 'hidden',
    padding: spacing.xl,
    borderRadius: radii.lg,
    backgroundColor: colors.navy,
  },
  heroEyebrow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  heroDot: {
    width: 8,
    height: 8,
    borderRadius: radii.pill,
    backgroundColor: colors.saffron,
  },
  heroEyebrowText: {
    color: colors.white,
    fontSize: 12,
    fontWeight: '600',
    opacity: 0.85,
  },
  heroTitle: {
    color: colors.white,
    fontSize: 25,
    lineHeight: 31,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  heroDescription: {
    color: colors.white,
    fontSize: 14,
    lineHeight: 21,
    opacity: 0.82,
    marginTop: spacing.sm,
  },
  heroFootnote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingTop: spacing.lg,
    marginTop: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.18)',
  },
  heroFootnoteText: {
    flex: 1,
    color: colors.white,
    fontSize: 12,
    lineHeight: 17,
    opacity: 0.9,
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
    marginTop: spacing.lg,
    marginBottom: spacing.xxl,
  },
  metricCard: {
    width: '48%',
    minHeight: 118,
    flexGrow: 1,
    padding: spacing.md,
    borderRadius: radii.lg,
  },
  metricTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  metricValue: {
    color: colors.navy,
    fontSize: 27,
    fontWeight: '700',
  },
  metricIcon: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.sm,
    backgroundColor: colors.blueTint,
  },
  metricLabel: {
    color: colors.textPrimary,
    fontSize: 13,
    fontWeight: '600',
    marginTop: spacing.xs,
  },
  metricCaption: {
    color: colors.textSecondary,
    fontSize: 10,
    marginTop: spacing.xs,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  sectionTitle: {
    color: colors.textPrimary,
    fontSize: 17,
    fontWeight: '700',
  },
  sectionDescription: {
    color: colors.textSecondary,
    fontSize: 12,
    marginTop: spacing.xs,
  },
  sectionIcon: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.sm,
    backgroundColor: colors.blueTint,
  },
  emptyPanel: {
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xl,
    marginBottom: spacing.xxl,
    borderRadius: radii.lg,
  },
  emptyIcon: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.md,
    backgroundColor: colors.blueTint,
  },
  emptyTitle: {
    color: colors.textPrimary,
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'center',
    marginTop: spacing.md,
  },
  emptyDescription: {
    color: colors.textSecondary,
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
    marginTop: spacing.sm,
  },
  shortcutsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
    marginBottom: spacing.lg,
  },
  shortcutCard: {
    width: '48%',
    flexGrow: 1,
    minHeight: 112,
    padding: spacing.md,
    borderRadius: radii.lg,
  },
  shortcutCardPressed: {
    borderColor: colors.royalBlue,
    backgroundColor: colors.blueTint,
  },
  shortcutIcon: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.sm,
    backgroundColor: colors.blueTint,
  },
  shortcutLabel: {
    color: colors.textPrimary,
    fontSize: 13,
    fontWeight: '600',
    marginTop: spacing.sm,
  },
  shortcutCaption: {
    color: colors.textSecondary,
    fontSize: 10,
    marginTop: spacing.xs,
  },
  signOutButton: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
  },
  signOutText: {
    color: colors.error,
    fontSize: 13,
    fontWeight: '700',
  },
});
